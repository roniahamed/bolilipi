// Spoken commands apply before transliteration so Banglish uses the same controls as Bangla.
const marks = {
  ';': 'সেমিকোলন|semicolon|semi colon|فاصلة منقوطة',
  ',': 'কমা|comma|कॉमा|فاصلة',
  '?': 'প্রশ্নবোধক চিহ্ন|প্রশ্নবোধক চিন্হ|প্রশ্ন চিহ্ন|কোয়েশ্চেন মার্ক|কোয়েশ্চন মার্ক|কোশ্চেন মার্ক|question mark|प्रश्न चिह्न|प्रश्नवाचक चिन्ह|علامة استفهام',
  '!': 'বিস্ময়বোধক চিহ্ন|বিস্ময় চিহ্ন|exclamation (?:point|mark)|विस्मयादिबोधक चिह्न|علامة تعجب',
  '.': 'দাঁড়ি|দাড়ি|পূর্ণচ্ছেদ|ফুল স্টপ|full stop|पूर्ण विराम|نقطة',
  ':': 'কোলন|colon',
  '\n': 'নতুন লাইন|নিউ লাইন|new line|नई लाइन|سطر جديد',
}
const questions = {
  bn: 'কি|কী|কে|কার|কাকে|কখন|কোথায়|কোথা|কেন|কেমন|কিভাবে|কীভাবে|কত|কোন|কোনটি|পারবেন|পারবে|আছো|আছেন|করছো|করছেন',
  hi: 'क्या|कौन|कहाँ|कहां|कब|कैसे|क्यों|कितना|कैसी|कैसा',
  ar: 'هل|أين|اين|متى|كيف|لماذا|ماذا|ما|كم|من',
  en: 'what|when|where|who|whose|which|why|how|is|are|am|was|were|do|does|did|can|could|will|would|should|have|has',
  es: 'qué|cómo|cuándo|dónde|quién|por qué',
  fr: 'qui|que|quoi|comment|pourquoi|où|quand|est-ce',
  de: 'wer|was|wie|wann|wo|warum',
  ur: 'کیا|کیسے|کب|کہاں|کیوں',
}
const common = {
  আমি: 'ami',
  তুমি: 'tumi',
  আপনি: 'apni',
  ভালো: 'bhalo',
  ভাল: 'bhalo',
  আছি: 'achi',
  আছো: 'acho',
  আছ: 'acho',
  আছেন: 'achen',
  কেমন: 'kemon',
  কি: 'ki',
  কী: 'ki',
  কোথায়: 'kothay',
  কেন: 'keno',
  কখন: 'kokhon',
  হবে: 'hobe',
  করে: 'kore',
  কথা: 'kotha',
  বলছি: 'bolchi',
  আমার: 'amar',
  তোমার: 'tomar',
  আপনার: 'apnar',
  জন্য: 'jonno',
  এখন: 'ekhon',
  আজ: 'aj',
  আছে: 'ache',
  দেখা: 'dekha',
  বিকেলে: 'bikele',
  আসবে: 'ashbe',
  আসবেন: 'ashben',
  যাব: 'jabo',
  না: 'na',
  হ্যাঁ: 'hya',
  ঠিক: 'thik',
  ধন্যবাদ: 'dhonnobad',
  বইমিক্স: 'BoiMix',
  করছি: 'korchi',
  করছো: 'korcho',
  করছেন: 'korchen',
  বাসায়: 'basay',
  কিভাবে: 'kibhabe',
  কীভাবে: 'kibhabe',
  আজকে: 'ajke',
  কালকে: 'kalke',
  বাংলাদেশ: 'Bangladesh',
  বাংলা: 'bangla',
  ইংরেজি: 'English',
  হ্যালো: 'hello',
  ভাই: 'bhai',
  সুন্দর: 'shundor',
  অনেক: 'onek',
  মেসেজ: 'message',
  চ্যাট: 'chat',
  অর্ডার: 'order',
  তোমাকে: 'tomake',
  আমাকে: 'amake',
  ভালোবাসি: 'bhalobashi',
  ভালবাসি: 'bhalobashi',
}
const consonants = 'k kh g gh ng ch ch j jh n t th d dh n t th d dh n p f b bh m j r l sh sh s h'.split(
  ' ',
)
const letters = Object.fromEntries(
  Array.from('কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ').map((c, i) => [c, consonants[i]]),
)
const signs = {
  'া': 'a',
  'ি': 'i',
  'ী': 'i',
  'ু': 'u',
  'ূ': 'u',
  'ৃ': 'ri',
  'ে': 'e',
  'ৈ': 'oi',
  'ো': 'o',
  'ৌ': 'ou',
  '্': '',
}
const vowels = {
  অ: 'o',
  আ: 'a',
  ই: 'i',
  ঈ: 'i',
  উ: 'u',
  ঊ: 'u',
  ঋ: 'ri',
  এ: 'e',
  ঐ: 'oi',
  ও: 'o',
  ঔ: 'ou',
  'ং': 'ng',
  'ঃ': 'h',
  ৎ: 't',
}
function roman(word) {
  if (common[word]) return common[word]
  const chars = Array.from(word.replaceAll('য়', 'য়').replaceAll('ড়', 'ড়').replaceAll('ঢ়', 'ঢ়'))
  return chars
    .map((c, i) => {
      if (c === 'য়') return 'y'
      if (c === 'ড়' || c === 'ঢ়') return 'r'
      if (letters[c]) return letters[c] + (letters[chars[i + 1]] ? 'o' : '')
      if (/[০-৯]/.test(c)) return c.charCodeAt(0) - 0x9e6
      return signs[c] ?? vowels[c] ?? ''
    })
    .join('')
}
function formatSpeech(raw, locale, final) {
  const lang = locale === 'banglish' ? 'bn' : locale.split('-')[0]
  const arabic = ['ar', 'ur', 'fa'].includes(lang)
  const cjk = ['zh', 'ja'].includes(lang)
  const period =
    locale === 'banglish'
      ? '.'
      : ['bn', 'hi', 'ne', 'mr'].includes(lang)
        ? '।'
        : cjk
          ? '。'
          : lang === 'ur'
            ? '۔'
            : '.'
  const question = arabic ? '؟' : cjk ? '？' : '?'
  let text = raw.normalize().trim()
  for (const [mark, names] of Object.entries(marks)) {
    const symbol = mark === '.' ? period : mark === '?' ? question : mark === ',' && arabic ? '،' : mark
    text = text.replace(
      new RegExp('(^|\\s+)(?:' + names.normalize() + ')(?=\\s|$|[.!?।])', 'giu'),
      symbol,
    )
  }
  text = text
    .replace(/ *\n */g, '\n')
    .replace(/ +([،,.;:!?؟।])/g, '$1')
    .replace(/([?!؟।])\./g, '$1')
  const last = text
    .split(/[।.!?؟,،\n]/)
    .pop()
    .trim()
  if (final && last && !/[।.!?؟،,;:。？！۔]$/.test(text)) {
    const start = ['bn', 'hi', 'ur'].includes(lang) ? '(^|\\s)' : '^'
    const ask =
      questions[lang] &&
      new RegExp(start + '(?:' + questions[lang].normalize() + ')(?=\\s|$)', 'iu').test(last)
    if (ask && lang === 'es' && !text.includes('¿')) text = '¿' + text
    text += ask ? question : period
  }
  if (locale === 'banglish') text = text.replace(/[\u0980-\u09ff]+/g, roman).replaceAll('।', '.')
  return text
}
if (typeof module !== 'undefined') module.exports = { formatSpeech }
