# BoliLipi
বাংলা বা ইংরেজিতে বলুন, লেখা দেখে নিন, তারপর চ্যাট বা ফর্মে বসান।

![BoliLipi showing a Bangla draft](docs/store.png)

[Download the Chrome extension](https://github.com/roniahamed/bolilipi/releases/latest/download/BoliLipi.zip) · [Privacy](docs/privacy.md) · [Report a problem](https://github.com/roniahamed/bolilipi/issues)

## Install on desktop Chrome

1. Unzip **BoliLipi.zip** into a permanent folder. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Select the folder containing manifest.json (from source, choose `extension/`).
2. Pin BoliLipi. Open **Mic setup**, check the microphone and allow access. Return to your website.
3. Place the cursor or select text. Click BoliLipi or press **Alt+Shift+B** (Option+Shift+B on Mac). Reassign conflicts at `chrome://extensions/shortcuts`.
4. Choose Bangla (Bangladesh or India) or English (US, UK or India). Press the mic, speak, then stop. Edit and choose **Insert text** or **Copy** before closing. The popup forgets drafts when closed. BoliLipi never presses Send.

Chrome may use an online speech service. Availability and accuracy vary by language and browser. Standard text fields, text areas and editable HTML are supported. Password and read-only inputs are excluded. Use Copy for restricted pages, embedded third-party frames and custom editors. Check the destination before sending.

## Development

Manifest V3. No build step or runtime dependencies. The activeTab and scripting permissions check and edit the focused field only on invocation. Storage remembers the selected language.

With Playwright and its Chromium installed, run `node tests/browser.cjs` from the repository root. Set CHROMIUM to override the executable. Tests use a temporary extension copy with localhost permission, fake microphone and simulated speech results. For a live check, dictate a sentence in each language using desktop Chrome and verify caret placement, undo and copy on your target site.

Package with `(cd extension && zip -X ../BoliLipi.zip *)`.
