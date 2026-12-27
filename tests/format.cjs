const assert = require('node:assert/strict')
const { formatSpeech } = require('../extension/format.js')
for (const [lang, input, expected] of [
  ['bn-BD', 'তুমি কেমন আছো', 'তুমি কেমন আছো?'],
  ['bn-BD', 'আমি ভালো আছি', 'আমি ভালো আছি।'],
  ['bn-BD', 'হ্যালো কমা আপনি কি আসবেন প্রশ্নবোধক চিহ্ন', 'হ্যালো, আপনি কি আসবেন?'],
  ['bn-BD', 'বাহ বিস্ময়বোধক চিহ্ন', 'বাহ!'],
  ['banglish', 'তুমি কেমন আছো', 'tumi kemon acho?'],
  ['banglish', 'আমি ভালো আছি', 'ami bhalo achi.'],
  ['en-US', 'hello comma how are you', 'hello, how are you?'],
  ['en-US', 'see you tomorrow', 'see you tomorrow.'],
  ['hi-IN', 'आप कैसे हैं', 'आप कैसे हैं?'],
  ['ar-SA', 'كيف حالك', 'كيف حالك؟'],
  ['es-ES', 'Cómo estás', '¿Cómo estás?'],
  ['bn-BD', 'আমি জানি না।', 'আমি জানি না।'],
  ['en-US', 'hello question mark', 'hello?'],
  ['bn-BD', 'আপনি আসবেন কি', 'আপনি আসবেন কি?'],
  ['en-US', 'first line new line second line', 'first line\nsecond line.'],
])
  assert.equal(formatSpeech(input, lang, true), expected)
assert.equal(formatSpeech('আমি ভালো', 'bn-BD', false), 'আমি ভালো')
assert.equal(formatSpeech('তুমি কি করছো', 'banglish', true), 'tumi ki korcho?')
assert.equal(formatSpeech('আমি বাসায় আছি', 'banglish', true), 'ami basay achi.')
assert.equal(formatSpeech('আপনি কোথায়', 'banglish', true), 'apni kothay?')
assert.equal(formatSpeech('مرحبا فاصلة كيف حالك', 'ar-EG', true), 'مرحبا، كيف حالك؟')
assert.equal(formatSpeech('আজ দেখা হবে দাঁড়ি', 'bn-BD', true), 'আজ দেখা হবে।')
console.log('Formatting checks passed')
