const get = (id) => document.getElementById(id)
const mic = get('mic'),
  words = get('words'),
  language = get('language')
const statusLine = get('status'),
  insert = get('insert'),
  copy = get('copy')
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
let session, target

const direct = get('direct'),
  punctuate = get('punctuate')
let writes = Promise.resolve()

// The tab keeps the original selection. No existing chat text leaves the page.
function edit(text, restart) {
  let doc = document
  let field = doc.activeElement
  while (field) {
    if (field.shadowRoot?.activeElement) field = field.shadowRoot.activeElement
    else if (field.tagName === 'IFRAME' && field.contentDocument) {
      doc = field.contentDocument
      field = doc.activeElement
    } else break
  }
  if (
    text === null &&
    field === doc.body &&
    ['boimix.com', 'www.boimix.com'].includes(location.hostname)
  ) {
    const boxes = [
      ...doc.querySelectorAll(
        'textarea[aria-label="মেসেজ লিখুন"], input[placeholder="Type your message..."]',
      ),
    ].filter((box) => box.getClientRects().length)
    if (boxes.length === 1) {
      field = boxes[0]
      field.focus()
      field.setSelectionRange(field.value.length, field.value.length)
    }
  }
  if (!field || field.matches(':disabled,[readonly],[aria-readonly=true],[aria-disabled=true]'))
    return false
  const plain =
    field.tagName === 'TEXTAREA' ||
    (field.tagName === 'INPUT' && ['text', 'search', 'tel', 'url'].includes(field.type))
  if (!plain && !field.isContentEditable) return false
  if (text === null) {
    globalThis.boliField = new WeakMap([
      [
        field,
        { url: location.href, value: field.value, start: field.selectionStart, end: field.selectionEnd },
      ],
    ])
    return plain ? 'live' : 'rich'
  }
  const state = globalThis.boliField?.get(field)
  if (!state) return false
  if (location.href !== state.url) return false
  if (!plain) return doc.execCommand('insertText', false, text)
  if (field.value !== state.value) return false
  if (restart) {
    state.start = state.end
    state.original = ''
  }
  state.original ??= field.value.slice(state.start, state.end)
  if (field.tagName === 'INPUT') text = text.replaceAll('\n', ' ')
  if (state.start && !/\s$/.test(field.value.slice(0, state.start)) && /^[\p{L}\p{N}]/u.test(text))
    text = ' ' + text
  const overflow =
    field.maxLength >= 0 && field.value.length - state.end + state.start + text.length > field.maxLength
  if (overflow) text = state.original
  field.setRangeText(text, state.start, state.end, 'end')
  state.end = field.selectionEnd
  state.value = field.value
  field.dispatchEvent(
    new InputEvent('input', { bubbles: true, composed: true, data: text, inputType: 'insertText' }),
  )
  return !overflow && field.value === state.value
}
function write(text, restart = false) {
  writes = writes.then(async () => {
    if (!target) return
    try {
      const [response] = await chrome.scripting.executeScript({
        target: target.frame,
        func: edit,
        args: [text, restart],
      })
      if (response.result) return
    } catch {
      /* A navigation revokes the previous target. */
    }
    target = null
    statusLine.textContent = 'Typing stopped. Check the field before copying.'
    refresh()
  })
  return writes
}
function hint() {
  statusLine.textContent = !target
    ? 'Copy mode · Focus a text field before opening to insert.'
    : !direct.checked
      ? 'Review your draft before inserting.'
      : target.kind === 'rich'
        ? 'Finished phrases go straight into the editor.'
        : 'Your words appear directly in the selected field.'
}
function refresh() {
  const live = direct.checked && !!target
  words.readOnly = live || !!session
  direct.disabled = !target || !!session
  punctuate.disabled = language.disabled = !!session
  insert.hidden = live || !target
  get('label').textContent = live ? 'Live transcript' : 'Draft'
  copy.disabled = get('clear').disabled = !!session || !words.value
  insert.disabled = copy.disabled || !target
  mic.disabled = !Recognition
  mic.classList.toggle('live', !!session)
  mic.setAttribute('aria-label', session ? 'Stop dictation' : 'Start dictation')
  get('title').textContent = session ? 'Listening…' : 'Start dictation'
}
async function init() {
  const saved = await chrome.storage.local.get(['language', 'direct', 'punctuate'])
  direct.checked = saved.direct ?? true
  punctuate.checked = saved.punctuate ?? true
  language.value = saved.language || 'bn-BD'
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const [probe] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: edit,
      args: [null],
    })
    if (probe.result)
      target = { kind: probe.result, frame: { tabId: tab.id, documentIds: [probe.documentId] } }
  } catch {
    /* Restricted tabs support copy only. */
  }
  hint()
  if (!Recognition) statusLine.textContent = 'Speech unavailable. Try Google Chrome on desktop.'
  refresh()
}
language.onchange = () => chrome.storage.local.set({ language: language.value })
direct.onchange = () => {
  chrome.storage.local.set({ direct: direct.checked })
  hint()
  refresh()
}
punctuate.onchange = () => chrome.storage.local.set({ punctuate: punctuate.checked })
words.oninput = refresh
get('clear').onclick = () => {
  words.value = ''
  hint()
  refresh()
}
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(words.value)
    statusLine.textContent = 'Copied to clipboard.'
  } catch {
    words.select()
    statusLine.textContent = 'Use Ctrl+C or ⌘C to copy.'
  }
}
insert.onclick = async () => {
  insert.disabled = true
  await write(words.value)
  if (target) window.close()
}
mic.onclick = async () => {
  if (session) {
    session.stop()
    mic.disabled = true
    statusLine.textContent = 'Finishing…'
    return
  }
  mic.disabled = true
  if ((await navigator.permissions.query({ name: 'microphone' })).state !== 'granted') {
    refresh()
    statusLine.textContent = 'Open Mic setup below to allow microphone access.'
    if (!words.value) chrome.tabs.create({ url: 'setup.html' })
    return
  }
  const speech = (session = new Recognition())
  const locale = language.value
  speech.lang = locale === 'banglish' ? 'bn-BD' : locale
  const live = direct.checked && !!target
  const rich = target?.kind === 'rich'
  speech.continuous = speech.interimResults = true
  const before = live ? '' : words.value
  let error,
    sent = ''
  const update = (transcript) => {
    words.value = [before, transcript].filter(Boolean).join(' ')
    words.scrollTop = words.scrollHeight
  }
  const publish = (text) => {
    if (!live || !text || text === sent) return
    if (rich && !text.startsWith(sent)) return
    write(rich ? text.slice(sent.length) : text, !sent && destination.written)
    sent = text
  }
  const destination = target
  let results = []
  const render = (final) => {
    const parts = results.map((r) =>
      formatSpeech(r.text, locale, punctuate.checked && (r.final || final)),
    )
    const transcript = parts
      .join(' ')
      .replace(/[.।۔。]? +([,.!?؟،।])/g, '$1')
      .replace(/ *\n */g, '\n')
    update(transcript)
    if (rich && !final) publish(parts.filter((_, i) => results[i].final).join(' '))
    else publish(transcript)
  }
  speech.onresult = (event) => {
    const next = Array.from(event.results, (result) => ({
      text: result[0].transcript.trim(),
      final: result.isFinal,
    }))
    if (next.length) {
      results = next
      render(false)
    }
  }
  speech.onerror = (event) => {
    error =
      {
        'not-allowed': 'Allow microphone access in Mic setup.',
        'audio-capture': 'Check your microphone connection.',
        network: 'Check your connection or try Google Chrome.',
        'no-speech': 'No speech detected. Try again.',
        'language-not-supported': 'Try a different language.',
      }[event.error] || 'Speech recognition stopped. Try again.'
  }
  speech.onend = async () => {
    if (results.length) render(true)
    await writes
    if (sent && destination) destination.written = true
    session = null
    statusLine.textContent =
      error ||
      (words.value === before
        ? 'No speech detected. Try again.'
        : live
          ? target
            ? 'Typed into the field. Review before sending.'
            : 'Check the field before copying.'
          : target
            ? 'Review your draft before inserting.'
            : 'Copy your draft and paste it into your chat.')
    refresh()
  }
  if (live) update('')
  statusLine.textContent = live ? 'Typing directly · Tap stop when done.' : 'Tap stop when you’re done.'
  refresh()
  try {
    speech.start()
  } catch {
    error = 'Could not start. Check Mic setup.'
    speech.onend()
  }
}
init()
