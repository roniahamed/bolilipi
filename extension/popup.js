const get = id => document.getElementById(id)
const mic = get('mic'), words = get('words'), language = get('language')
const statusLine = get('status'), insert = get('insert'), copy = get('copy')
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
let session, target

// Runs in the isolated world of the selected tab.
function edit(text) {
  let doc = document
  let field = doc.activeElement
  while (field) {
    if (field.shadowRoot?.activeElement) field = field.shadowRoot.activeElement
    else if (field.tagName === 'IFRAME' && field.contentDocument) {
      doc = field.contentDocument
      field = doc.activeElement
    } else break
  }
  if (!field || field.matches(':disabled,[readonly],[aria-readonly=true],[aria-disabled=true]')) return false
  const plain = field.tagName === 'TEXTAREA' ||
    (field.tagName === 'INPUT' && ['text','search','tel','url'].includes(field.type))
  if (!plain && !field.isContentEditable) return false
  if (text === null) {
    globalThis.boliField = field
    return true
  }
  if (globalThis.boliField !== field) return false
  if (plain && field.maxLength >= 0 &&
      field.value.length - (field.selectionEnd - field.selectionStart) + text.length > field.maxLength) return false
  if (doc.execCommand('insertText', false, text)) return true
  if (!plain) return false
  field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end')
  field.dispatchEvent(new InputEvent('input',{bubbles:true, composed:true, data:text, inputType:'insertText'}))
  return true
}

function refresh() {
  words.readOnly = language.disabled = Boolean(session)
  copy.disabled = get('clear').disabled = !!session || !words.value
  insert.disabled = copy.disabled || !target
  mic.disabled = !Recognition
  mic.classList.toggle('live', !!session)
  mic.setAttribute('aria-label', session ? 'Stop dictation' : 'Start dictation')
  get('title').textContent = session ? 'Listening…' : 'Start dictation'
}
async function init() {
  const saved = await chrome.storage.local.get('language')
  language.value = saved.language || 'bn-BD'
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true})
    const [probe] = await chrome.scripting.executeScript({target:{tabId:tab.id},func:edit,args:[null]})
    if (probe.result) target = {tabId:tab.id,documentIds:[probe.documentId]}
  } catch { /* Restricted tabs support copy only. */ }
  if (!target) statusLine.textContent = 'Copy mode · Focus a text field before opening to insert.'
  if (!Recognition) statusLine.textContent = 'Speech unavailable. Try Google Chrome on desktop.'
  refresh()
}
language.onchange = () => chrome.storage.local.set({language:language.value})
words.oninput = refresh
get('clear').onclick = () => {
  words.value = ''
  statusLine.textContent = 'Draft cleared.'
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
  try {
    const [response] = await chrome.scripting.executeScript({target,func:edit,args:[words.value]})
    if (response.result) return window.close()
  } catch { /* Target may have navigated. */ }
  statusLine.textContent = 'Could not insert here. Copy and paste your draft.'
}
mic.onclick = async () => {
  if (session) {
    session.stop()
    mic.disabled = true
    statusLine.textContent = 'Finishing…'
    return
  }
  mic.disabled = true
  if ((await navigator.permissions.query({name:'microphone'})).state !== 'granted') {
    refresh()
    statusLine.textContent = 'Open Mic setup below to allow microphone access.'
    if (!words.value) chrome.tabs.create({url:'setup.html'})
    return
  }
  const speech = session = new Recognition()
  speech.lang = language.value
  speech.continuous = speech.interimResults = true
  const before = words.value
  let error
  speech.onresult = event => {
    const transcript = Array.from(event.results, result => result[0].transcript.trim()).join(' ')
    words.value = before + (before && !/\s$/.test(before) && transcript ? ' ' : '') + transcript
    words.scrollTop = words.scrollHeight
  }
  speech.onerror = event => {
    error = ({
      'not-allowed':'Allow microphone access in Mic setup.',
      'audio-capture':'Check your microphone connection.',
      'network':'Check your connection or try Google Chrome.',
      'no-speech':'No speech detected. Try again.',
      'language-not-supported':'Try a different language.'
    })[event.error] || 'Speech recognition stopped. Try again.'
  }
  speech.onend = () => {
    session = null
    statusLine.textContent = error || (words.value === before ? 'No speech detected. Try again.' :
      target ? 'Review your draft before inserting.' : 'Copy your draft and paste it into your chat.')
    refresh()
  }
  statusLine.textContent = 'Tap stop when you’re done.'
  refresh()
  try { speech.start() } catch {
    error = 'Could not start. Check Mic setup.'
    speech.onend()
  }
}
init()
