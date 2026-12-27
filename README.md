# BoliLipi
কথা বলুন, চ্যাটে সরাসরি লেখা উঠবে। পাঠানোর আগে দেখে নিন।

![BoliLipi showing a Bangla draft](docs/store.png)

[Download the Chrome extension](https://github.com/roniahamed/bolilipi/releases/latest/download/BoliLipi.zip) · [Privacy](docs/privacy.md) · [Report a problem](https://github.com/roniahamed/bolilipi/issues)

## Install on desktop Chrome

1. Unzip **BoliLipi.zip** into a permanent folder. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Select the folder containing manifest.json (from source, choose `extension/`).
2. Pin BoliLipi. Open **Mic setup**, check the microphone and allow access. Return to your website.
3. Focus your chat or select text to replace. On boimix.com, a single visible chat composer can also be detected when the page body has focus. Click BoliLipi or press **Alt+Shift+B** (Option+Shift+B on Mac). Reassign conflicts at `chrome://extensions/shortcuts`.
4. Choose your language and tap the mic. Keep the popup open as you speak. Stop to finish. Standard inputs update live. Rich editors receive completed phrases. Review in the site and send yourself.
5. Turn off **Live typing** before recording to use draft mode instead. Copy or insert before closing the popup.

## Languages and punctuation

Choose Bangla, Banglish, English, Hindi, Arabic, Urdu, Spanish, French, German, Portuguese, Italian, Japanese, Chinese, Korean, Turkish, Nepali, Tamil, Marathi or Indonesian. Banglish converts recognized Bengali script to approximate Latin spelling locally. It does not automatically switch recognition languages.

Auto punctuation uses speech segment endings and common question patterns in Bangla, Hindi, Arabic, English, Urdu, Spanish, French and German. It can guess incorrectly. Turn it off to skip inferred marks. Spoken commands and punctuation returned by Chrome still work.

| Say | Result |
| --- | --- |
| তুমি কেমন আছো | তুমি কেমন আছো? |
| তুমি কেমন আছো (Banglish) | tumi kemon acho? |
| হ্যালো কমা আপনি কি আসবেন প্রশ্নবোধক চিহ্ন | হ্যালো, আপনি কি আসবেন? |
| hello comma how are you | hello, how are you? |
| आप कैसे हैं | आप कैसे हैं? |
| كيف حالك | كيف حالك؟ |

Try **দাঁড়ি**, **বিস্ময়বোধক চিহ্ন**, **নতুন লাইন**, **full stop**, **exclamation mark**, **colon**, **semicolon** or **new line**. Single-line fields use a space for line breaks. Live text can be read by the site before you send it.

Chrome may use an online speech service. Availability and accuracy vary by language and browser. Standard text fields, text areas and editable HTML are supported. Password and read-only inputs are excluded. Use Copy for restricted pages, embedded third-party frames and custom editors. Check the destination before sending.

## Development

Manifest V3. No build step or runtime dependencies. The activeTab and scripting permissions check and edit the focused field only on invocation. Storage remembers language and typing settings.

Run `node tests/format.cjs` for formatting checks. With Playwright and its Chromium installed, run `node tests/browser.cjs` from the repository root. Set CHROMIUM to override the executable. Tests use a temporary extension copy with local fixtures, intercepted BoiMix routes, fake microphone and simulated speech results. For a live check, dictate a sentence in each language using desktop Chrome and verify caret placement, undo and copy on your target site.

Package with `(cd extension && zip -X ../BoliLipi.zip *)`.
