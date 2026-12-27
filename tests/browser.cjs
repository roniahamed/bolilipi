const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bolilipi-'))
fs.cpSync('extension',dir,{recursive:true})
const manifest = require('../extension/manifest.json')
// Simulate the toolbar grant when opening the popup in a separate test tab.
manifest.host_permissions = ['http://localhost/*']
manifest.background = {service_worker:'worker.js'}
fs.writeFileSync(dir+'/manifest.json',JSON.stringify(manifest))
fs.writeFileSync(dir+'/worker.js','chrome.runtime.onInstalled.addListener(()=>{})')

async function run(){
 const ctx = await chromium.launchPersistentContext('',{
   executablePath:process.env.CHROMIUM,channel:'chromium',
   args:['--disable-extensions-except='+dir,'--load-extension='+dir,'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']
 })
 try {
 const worker = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker',{timeout:8000})
 const origin = worker.url().split('/worker.js')[0]
 const page = ctx.pages()[0]
 await page.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<input value="Hi xxx!"><textarea></textarea><div contenteditable></div><input type=password><input readonly><input maxlength=2><section></section><iframe srcdoc="<textarea></textarea>"></iframe>'}))
 await page.goto('http://localhost/')
 await page.evaluate(()=>document.querySelector('section').attachShadow({mode:'open'}).innerHTML='<textarea></textarea>')
 const popup = await ctx.newPage()
 await popup.addInitScript(()=>{
   window.close = ()=>{}
   window.webkitSpeechRecognition = window.SpeechRecognition = class {
     start(){
       this.onresult({results:[[{transcript:'আজ'}]]})
       this.onresult({results:[[{transcript:'আজ বিকেলে দেখা হবে।'}]]})
     }
     stop(){queueMicrotask(()=>this.onend())}
   }
 })
 await popup.goto(origin+'/setup.html')
 await popup.click('button')
 await popup.waitForSelector('text=Ready!')
 for(const selector of ['input:first-child','textarea','div','section textarea','iframe','[type=password]','[readonly]','[maxlength]']){
   const field = selector==='iframe'?page.frameLocator('iframe').locator('textarea'):page.locator(selector).first()
   await page.bringToFront()
   await field.focus()
   if(selector==='input:first-child')await field.evaluate(e=>e.setSelectionRange(3,6))
   await popup.goto(origin+'/popup.html')
   await popup.waitForSelector('#mic:enabled',{timeout:4000})
   if(selector==='input:first-child')await popup.screenshot({path:'docs/popup.png',clip:{x:(1280-372)/2,y:0,width:372,height:516}})
   await popup.click('#mic')
   await popup.click('#mic.live',{timeout:3000})
   const phrase = 'আজ বিকেলে দেখা হবে।'
   assert.equal(await popup.inputValue('textarea'),phrase)
   if(selector==='input:first-child')await popup.screenshot({path:'docs/draft.png',clip:{x:(1280-372)/2,y:0,width:372,height:516}})
   if(['[type=password]','[readonly]'].includes(selector))assert(await popup.isDisabled('#insert'))
   else {
     await popup.click('#insert',{timeout:3000})
     const actual = selector==='div'?await field.innerText():await field.inputValue()
     assert.equal(actual,selector==='[maxlength]'?'':selector==='input:first-child'?'Hi '+phrase+'!':phrase)
   }
   console.log('OK',selector)
 }
 }finally{await ctx.close();fs.rmSync(dir,{recursive:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
