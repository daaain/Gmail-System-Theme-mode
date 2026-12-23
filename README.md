# Auto Dark Mode for Gmail

Gmail on the web stays bright white even after the rest of your computer has switched to dark mode. This browser extension makes it follow your system theme instead:

- Dark mode on: Gmail turns dark.
- Light mode on: Gmail goes back to its normal look.
- It switches as soon as your system theme changes, without a reload.
- As a bonus, Google Contacts follows your system theme too.

There's nothing to set up, and it collects no data.

![Gmail darkened by the extension while the system is in dark mode](screenshots/2-dark-mode.png)

## Install

- **Firefox** (140 or newer): [Auto Dark Mode for Gmail on addons.mozilla.org](https://addons.mozilla.org/firefox/addon/auto-dark-mode-for-gmail/)
- **Chrome, Edge, Brave and other Chromium browsers**: [Auto Dark Mode for Gmail on the Chrome Web Store](https://chromewebstore.google.com/detail/auto-dark-mode-for-gmail/bkfekejodgpdmiknhoegpdfkjcpicipd)

## How it works

The extension inverts Gmail's colours, then inverts images in emails, profile pictures and label colours back so they keep their real colours. It also:

- leaves emails designed with a dark background, and pictures that emails use as a background, in their original colours;
- darkens Gmail's account menu, Google apps menu and contact cards to match;
- with a picture theme, leaves the picture and the sidebar alone and darkens only the message list, the open email and compose windows;
- leaves themes that are already dark (Gmail's own Dark theme, or a picture theme with dark panels) untouched, except for the open email, compose windows and side panels such as Contacts, which Gmail keeps white even in its Dark theme.

Known limitation: Gmail's theme picker stays light in its Dark theme.

## Privacy

The extension only runs on Gmail, Google Contacts and the menus and panels they show from other Google sites. It makes no network requests and collects no data. See [PRIVACY.md](PRIVACY.md).

## Credits

Originally created by Bernardo Lobão ([bernardolob/Gmail-System-Theme-mode](https://github.com/bernardolob/Gmail-System-Theme-mode)), with Firefox support, theme detection and store releases added in this fork by Daniel Demmel. If you'd like to thank Bernardo, you can [buy him a coffee](https://buymeacoffee.com/bernardolobao).

MIT licence, see `LICENSE`. Not affiliated with Google; Gmail is a trademark of Google LLC.

---

## For developers

### Install from source

Chrome, Edge, Brave and other Chromium browsers:

1. Download or clone this repository
2. Open "Manage extensions" in your browser and turn on "Developer mode"
3. Click "Load unpacked" and select the repository folder

Firefox:

1. Download or clone this repository
2. Open `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on…" and select `manifest.json`

Firefox removes temporary add-ons when it restarts. To keep it installed, sign it with Mozilla as an unlisted (self-distributed) add-on, which is free and doesn't publish it on addons.mozilla.org: set up the [API credentials](#addonsmozillaorg-api-credentials), run `npm install` once and then `npm run sign`. After Mozilla's automated review, usually a few minutes, the signed `.xpi` is saved in `web-ext-artifacts/`. In Firefox, open `about:addons`, click the gear icon, choose "Install Add-on From File…" and select it. Mozilla signs each version only once, so increase `version` in `manifest.json` before signing an update.

### Development

Run `npm install` once. This also downloads a copy of Chrome and Firefox for the tests.

- `npm test` loads the extension into both browsers and checks it on fake Gmail pages (`test/fixtures/`), covering plain, picture and dark themes, so no Gmail account is needed. Requests to `https://mail.google.com` are intercepted and answered with a fake page, so the content script runs exactly as it would on the real site. Use `BROWSERS=chrome npm test` or `BROWSERS=firefox npm test` to test only one browser.
- `npm run lint` checks the extension with Mozilla's add-on linter.
- `npm run start:firefox` opens Firefox with the extension loaded, for trying it on the real Gmail.
- `npm run build` creates a zip in `web-ext-artifacts/` for publishing.
- `npm run sign` gets the extension signed by Mozilla as an unlisted add-on (see [Install from source](#install-from-source)).
- `npm run icons` renders `images/icon.svg` to the PNG icons.
- `npm run screenshots` renders stand-in store screenshots from the test pages into `web-ext-artifacts/screenshots/`. The real ones are in `screenshots/`.

### addons.mozilla.org API credentials

Signing and releasing on addons.mozilla.org need API credentials from https://addons.mozilla.org/developers/addon/api/key/ (if you've lost the secret, generate new credentials there, which revokes the old ones). Set the key ("JWT issuer") in your shell, for example in `~/.zshrc`:

```sh
export WEB_EXT_API_KEY='user:12345:678'
```

On macOS, keep the secret ("JWT secret") in the keychain rather than in a file. This asks for it twice and stores it:

```sh
security add-generic-password -a "$USER" -s addons.mozilla.org-api-secret -w
```

The signing scripts read it from there only when they run. To replace it, add `-U` to the same command. On other systems, `export WEB_EXT_API_SECRET='...'` before signing instead.

### Releasing on addons.mozilla.org

1. Increase `version` in `manifest.json` and update the release notes in `amo/metadata.json`
2. `npm run sign:listed` uploads the new version together with the listing text in `amo/metadata.json` (name, summary, description, categories, links and licence). It goes live once Mozilla has reviewed it
3. `npm run amo:listing` uploads the listing icon and the screenshots listed in `amo/screenshots.json`, which `web-ext` can't do. It also updates the listing text, so after editing only `amo/metadata.json` you can run it without releasing a new version

### Releasing on the Chrome Web Store

The first version has to be uploaded by hand, as the Chrome Web Store API can only update existing items:

1. Register at https://chrome.google.com/webstore/devconsole (one-off fee, 2-step verification required)
2. `npm run build:chrome` creates `web-ext-artifacts/auto-dark-mode-for-gmail-chrome.zip`. Upload it in the developer dashboard
3. Fill in the Store listing tab with the text in `chrome/listing.md`, and upload the screenshots in `screenshots/`
4. Fill in the Privacy tab, also from `chrome/listing.md`
5. Submit for review

To release later versions from the command line:

1. Create OAuth credentials for the Chrome Web Store API, following https://github.com/fregante/chrome-webstore-upload-keys, and set them in your shell together with the extension's ID and your publisher ID (both shown in the developer dashboard):

   ```sh
   export CLIENT_ID='...'
   export CLIENT_SECRET='...'
   export REFRESH_TOKEN='...'
   export PUBLISHER_ID='...'
   export EXTENSION_ID='...'
   ```

2. Increase `version` in `manifest.json`, then run `npm run publish:chrome`. It builds the zip, uploads it and submits it for review
