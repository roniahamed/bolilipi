const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'bolilipi-'))
fs.cpSync('extension', dir, { recursive: true })
const manifest = require('../extension/manifest.json')
// Simulate the toolbar grant when opening the popup in a separate test tab.
manifest.host_permissions = ['http://localhost/*', 'https://boimix.com/*']
manifest.background = { service_worker: 'worker.js' }
fs.writeFileSync(dir + '/manifest.json', JSON.stringify(manifest))
fs.writeFileSync(dir + '/worker.js', 'chrome.runtime.onInstalled.addListener(()=>{})')

async function run() {
  const ctx = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROMIUM,
    channel: 'chromium',
    args: [
      '--disable-extensions-except=' + dir,
      '--load-extension=' + dir,
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  })
  try {
    const worker =
      ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 8000 }))
    const origin = worker.url().split('/worker.js')[0]
    const page = ctx.pages()[0]
    await page.route('http://localhost/**', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<input value="Hi xxx!"><textarea></textarea><div contenteditable></div><input type=password><input readonly><input maxlength=2><section></section><iframe srcdoc="<textarea></textarea>"></iframe>',
      }),
    )
    await page.goto('http://localhost/')
    await page.evaluate(
      () =>
        (document.querySelector('section').attachShadow({ mode: 'open' }).innerHTML =
          '<textarea></textarea>'),
    )
    const popup = await ctx.newPage()
    await popup.addInitScript(() => {
      window.close = () => {}
      window.webkitSpeechRecognition = window.SpeechRecognition = class {
        start() {
          window.rec = this
          this.onresult({ results: [[{ transcript: 'আজ' }]] })
        }
        finish() {
          this.onresult({
            results: [Object.assign([{ transcript: 'আজ বিকেলে দেখা হবে' }], { isFinal: true })],
          })
        }
        stop() {
          queueMicrotask(() => this.onend())
        }
      }
    })
    await popup.goto(origin + '/setup.html')
    await popup.click('button')
    await popup.waitForSelector('text=Ready!')
    for (const selector of [
      'input:first-child',
      'textarea',
      'div',
      'section textarea',
      'iframe',
      '[type=password]',
      '[readonly]',
      '[maxlength]',
    ]) {
      const field =
        selector === 'iframe'
          ? page.frameLocator('iframe').locator('textarea')
          : page.locator(selector).first()
      await page.bringToFront()
      await field.focus()
      if (selector === 'input:first-child') await field.evaluate((e) => e.setSelectionRange(3, 6))
      await popup.goto(origin + '/popup.html')
      await popup.waitForSelector('#mic:enabled', { timeout: 4000 })
      if (selector === 'input:first-child')
        await popup.screenshot({
          path: 'docs/popup.png',
          clip: { x: (1280 - 372) / 2, y: 0, width: 372, height: 550 },
        })
      await popup.click('#mic')
      if (!['div', '[type=password]', '[readonly]', '[maxlength]'].includes(selector)) {
        await field.evaluate(
          (e) =>
            new Promise((resolve, reject) => {
              const timeout = setTimeout(() => reject(Error(e.value)), 1500)
              function check() {
                if (e.value.includes('আজ')) {
                  clearTimeout(timeout)
                  resolve()
                } else e.oninput = check
              }
              check()
            }),
        )
      }
      await popup.evaluate(() => rec.finish())
      await popup.click('#mic.live', { timeout: 3000 })
      await popup.waitForSelector('#mic:not(.live)', { timeout: 3000 })
      const phrase = 'আজ বিকেলে দেখা হবে।'
      assert.equal(await popup.inputValue('textarea'), phrase)
      if (selector === 'input:first-child')
        await popup.screenshot({
          path: 'docs/draft.png',
          clip: { x: (1280 - 372) / 2, y: 0, width: 372, height: 550 },
        })
      assert(await popup.isHidden('#insert'))
      const actual = selector === 'div' ? await field.innerText() : await field.inputValue()
      assert.equal(
        actual,
        selector.startsWith('[') ? '' : selector === 'input:first-child' ? 'Hi ' + phrase + '!' : phrase,
      )
      console.log('OK', selector)
    }
    // Match BoiMix's two composers locally. Never contact the production site.
    for (const html of [
      '<textarea aria-label="মেসেজ লিখুন"></textarea>',
      '<input placeholder="Type your message...">',
    ]) {
      await page.route('https://boimix.com/**', (r) =>
        r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<form>' + html + '</form>' }),
      )
      await page.goto('https://boimix.com/test')
      await page.evaluate(() => {
        window.events = []
        document.oninput = (e) => events.push(e.target.value)
        document.onkeydown = () => events.push('key')
        document.onsubmit = (e) => {
          e.preventDefault()
          events.push('submit')
        }
      })
      await page.bringToFront()
      await popup.goto(origin + '/popup.html')
      await popup.waitForSelector('#mic:enabled', { timeout: 3000 })
      await popup.selectOption('#language', 'banglish')
      for (let i = 0; i < 2; i++) {
        await popup.click('#mic')
        await popup.evaluate(() => rec.onresult({ results: [[{ transcript: 'তুমি কেমন আছো' }]] }))
        await popup.click('#mic.live')
        await popup.waitForSelector('#mic:not(.live)', { timeout: 3000 })
      }
      assert.deepEqual(await page.evaluate(() => events), [
        'aj',
        'tumi kemon acho',
        'tumi kemon acho?',
        'tumi kemon acho? aj',
        'tumi kemon acho? tumi kemon acho',
        'tumi kemon acho? tumi kemon acho?',
      ])
      console.log('OK BoiMix', html)
      await page.evaluate(() => history.pushState({}, '', '/another-chat'))
      await popup.click('#mic')
      await popup.evaluate(() => rec.finish())
      await popup.click('#mic.live')
      await popup.waitForSelector('#mic:not(.live)', { timeout: 3000 })
      assert.equal(
        await page.locator('form :is(input,textarea)').inputValue(),
        'tumi kemon acho? tumi kemon acho?',
      )
      assert(await popup.isDisabled('#direct'))
      await page.bringToFront()
      await popup.goto(origin + '/popup.html')
      await popup.waitForSelector('#mic:enabled')
      await popup.uncheck('#direct')
      await popup.uncheck('#punctuate')
      await popup.click('#mic')
      await popup.click('#mic.live')
      await popup.waitForSelector('#mic:not(.live)')
      assert.equal(await popup.inputValue('#words'), 'aj')
      assert.equal(
        await page.locator('form :is(input,textarea)').inputValue(),
        'tumi kemon acho? tumi kemon acho?',
      )
      await popup.click('#insert')
      assert.equal(
        await page.locator('form :is(input,textarea)').inputValue(),
        'tumi kemon acho? tumi kemon acho? aj',
      )
      await popup.check('#direct')
      await popup.check('#punctuate')
    }
  } finally {
    await ctx.close()
    fs.rmSync(dir, { recursive: true })
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
