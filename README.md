# Gmail-System-Theme-mode

A fork of [bernardolob/Gmail-System-Theme-mode](https://github.com/bernardolob/Gmail-System-Theme-mode) by Bernardo Lobão, published on addons.mozilla.org as "Auto Dark Mode for Gmail".

Description:
This is a browser extension for Chrome (and other Chromium browsers) and Firefox that makes Gmail turn dark mode or light mode depending on your browser system theme.
i.e. When your browser is on dark mode, your Gmail page turns to dark mode. Otherwise, if your browser is on light mode, the dark mode is disabled and your Gmail page returns to default theme mode. As a bonus, Google Contacts follows your theme too.

Setup Instructions (Chrome, Edge, Brave and other Chromium browsers):

1 - Download the extension from the GitHub page and unzip the file

2 - Open "Manage extensions" on your browser

3 - Turn on "Developer Mode"

4 - Click on "Load Unpacked"

5 - Select the extension folder

6 - Make sure the extension toggle is On

7 - Open Gmail and see if it worked

Setup Instructions (Firefox 140 or newer):

Install "Auto Dark Mode for Gmail" from addons.mozilla.org: https://addons.mozilla.org/firefox/addon/auto-dark-mode-for-gmail/

To load it from source instead:

1 - Download the extension from the GitHub page and unzip the file

2 - Open `about:debugging#/runtime/this-firefox`

3 - Click on "Load Temporary Add-on…" and select the `manifest.json` file in the extension folder

4 - Open Gmail and see if it worked

Firefox removes temporary add-ons when it restarts. To keep it installed, the extension needs to be signed by Mozilla. Signing it as an unlisted (self-distributed) add-on is free and doesn't publish it on addons.mozilla.org:

1 - Create API credentials at https://addons.mozilla.org/developers/addon/api/key/ (if you've lost the secret, generate new credentials there, which revokes the old ones). Set the key ("JWT issuer") in your shell, for example in `~/.zshrc`:

```sh
export WEB_EXT_API_KEY='user:12345:678'
```

On macOS, keep the secret ("JWT secret") in the keychain rather than in a file. This asks for it twice and stores it:

```sh
security add-generic-password -a "$USER" -s addons.mozilla.org-api-secret -w
```

The signing scripts read it from there only when they run. To replace it, add `-U` to the same command. On other systems, `export WEB_EXT_API_SECRET='...'` before signing instead.

2 - Run `npm install` once, then `npm run sign` (this runs `web-ext sign --channel unlisted`). After Mozilla's automated review, usually a few minutes, the signed `.xpi` is saved in `web-ext-artifacts/`

3 - In Firefox, open `about:addons`, click the gear icon, choose "Install Add-on From File…" and select the `.xpi`

To update, increase `version` in `manifest.json` (Mozilla signs each version only once), sign again and install the new `.xpi`.

Development:

Run `npm install` once. This also downloads a copy of Chrome and Firefox for the tests.

- `npm test` loads the extension into both browsers and checks it on fake Gmail pages (`test/fixtures/`), covering plain, picture and dark themes, so no Gmail account is needed. Requests to `https://mail.google.com` are intercepted and answered with a fake page, so the content script runs exactly as it would on the real site. Use `BROWSERS=chrome npm test` or `BROWSERS=firefox npm test` to test only one browser.
- `npm run lint` checks the extension with Mozilla's add-on linter.
- `npm run start:firefox` opens Firefox with the extension loaded, for trying it on the real Gmail.
- `npm run build` creates a zip in `web-ext-artifacts/` for publishing.
- `npm run sign` gets the extension signed by Mozilla as an unlisted add-on (see the Firefox setup instructions above).
- `npm run icons` renders `images/icon.svg` to the PNG icons.

Releasing on addons.mozilla.org:

1 - Increase `version` in `manifest.json` and update the release notes in `amo/metadata.json`

2 - `npm run sign:listed` uploads the new version together with the listing text in `amo/metadata.json` (name, summary, description, categories, links and licence). It goes live once Mozilla has reviewed it

3 - `npm run amo:listing` uploads the listing icon and the screenshots listed in `amo/screenshots.json`, which `web-ext` can't do. It also updates the listing text, so after editing only `amo/metadata.json` you can run it without releasing a new version

Both need the API credentials described in the Firefox setup instructions above.

Releasing on the Chrome Web Store:

The first version has to be uploaded by hand, as the Chrome Web Store API can only update existing items:

1 - Register at https://chrome.google.com/webstore/devconsole (one-off fee, 2-step verification required)

2 - `npm run build:chrome` creates `web-ext-artifacts/auto-dark-mode-for-gmail-chrome.zip`. Upload it in the developer dashboard

3 - Fill in the Store listing tab with the text in `chrome/listing.md`, and upload the screenshots in `screenshots/`

4 - Fill in the Privacy tab, also from `chrome/listing.md`

5 - Submit for review

To release later versions from the command line:

1 - Create OAuth credentials for the Chrome Web Store API, following https://github.com/fregante/chrome-webstore-upload-keys, and set them in your shell together with the extension's ID and your publisher ID (both shown in the developer dashboard):

```sh
export CLIENT_ID='...'
export CLIENT_SECRET='...'
export REFRESH_TOKEN='...'
export PUBLISHER_ID='...'
export EXTENSION_ID='...'
```

2 - Increase `version` in `manifest.json`, then run `npm run publish:chrome`. It builds the zip, uploads it and submits it for review


Disclaimers:
- This extension works by inverting colors. Images in emails, profile images and label colors are inverted back, so they keep their original colors.
- With a picture theme, the picture and the sidebar are left alone and only the message list, the open email and compose windows are darkened.
- Themes that are already dark (Gmail's own Dark theme, or a picture theme with dark panels) are left untouched, except that the open email, compose windows and side panels such as Contacts, which Gmail's Dark theme keeps white, are darkened.

License: MIT, see `LICENSE`. Not affiliated with Google; Gmail is a trademark of Google LLC.

Please buy me a coffee: https://buymeacoffee.com/bernardolobao
