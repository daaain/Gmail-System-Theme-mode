# Chrome Web Store listing

Text to paste into the developer dashboard
(https://chrome.google.com/webstore/devconsole). The dashboard has no
upload for these, unlike `amo/metadata.json` for addons.mozilla.org, so
keep this file in step with that one by hand.

The summary shown under the name comes from `description` in
`manifest.json` (132 characters at most).

## Store listing tab

**Description** (plain text, the store doesn't render Markdown):

```text
Gmail on the web stays bright white even after the rest of your computer has switched to dark mode. This extension makes it follow your system theme instead:

• Dark mode on: Gmail turns dark.
• Light mode on: Gmail goes back to its normal look.
• Switches as soon as your system theme changes, no reload needed.
• Bonus: Google Contacts follows your system theme too.

HOW IT WORKS

The extension inverts Gmail's colours, then inverts images in emails, profile pictures and label colours back so they keep their real colours. Emails designed with a dark background, and pictures emails use as a background, keep their original colours, and Gmail's account menu, Google apps menu and contact cards are darkened too. With a picture theme, only the message list, the open email and compose windows are darkened. Themes that are already dark are left alone, except that with Gmail's own Dark theme the open email, compose windows and side panels such as Contacts, which Gmail keeps white, are darkened too.

PRIVACY

It only runs on Gmail (mail.google.com), on Google Contacts (contacts.google.com), and on the account menu, apps menu, contact cards and Contacts side panel they show from ogs.google.com and contacts.google.com. It makes no network requests and collects no data.

CREDITS

Originally created by Bernardo Lobão (github.com/bernardolob/Gmail-System-Theme-mode), with Firefox support and theme detection added by Daniel Demmel. Open source under the MIT licence: github.com/daaain/Gmail-System-Theme-mode

This extension is not made, endorsed or supported by Google. Gmail is a trademark of Google LLC.
```

**Category:** Make Chrome Yours › Functionality & UI

**Language:** English

**Store icon:** `images/icon128.png`

**Screenshots:** the files in `screenshots/`, in order. They are 1280x800
without transparency, as the store requires, and show the real Gmail:
light mode, the same view in dark mode, and a picture theme.
`npm run screenshots` renders stand-ins from the test pages into
`web-ext-artifacts/screenshots/`.

**Homepage URL:** https://github.com/daaain/Gmail-System-Theme-mode

**Support URL:** https://github.com/daaain/Gmail-System-Theme-mode/issues

## Privacy tab

**Single purpose:**

```text
Makes Gmail (and, as a bonus, Google Contacts) follow the system's light or dark theme, by darkening them when the system is in dark mode.
```

**Host permission justification** (for the content scripts' sites):

```text
mail.google.com is where the extension darkens Gmail, and contacts.google.com is Google Contacts, which it darkens too. ogs.google.com and contacts.google.com also serve the account menu, Google apps menu, contact cards and Contacts side panel that Gmail and Contacts embed, which the extension darkens to match. It only changes how these pages look.
```

**Remote code:** No, I am not using remote code.

**Data usage:** tick none of the data types, and tick all three
certifications.

**Privacy policy URL:**
https://github.com/daaain/Gmail-System-Theme-mode/blob/main/PRIVACY.md
