// Darkens Gmail by inverting its colours while the system is in dark mode.
//
// Gmail themes need different treatment:
// - plain light themes: invert the whole page;
// - picture themes with light panels: leave the picture (and the sidebar
//   drawn on top of it) alone, and invert only the content panel holding the
//   toolbar, the message list and the open email, and the compose windows
//   floating over the picture;
// - plain dark themes: already dark, so leave them untouched, except for
//   the light panel an open email is shown on, light compose windows and
//   the light side panels around iframes such as Contacts;
// - picture themes with dark panels: already dark, so leave them untouched,
//   except for light compose windows.
//
// Gmail's account and apps menus and the contact card shown when hovering
// over a sender are iframes from other Google sites. Inverting Gmail would
// invert them too, photos included, so they are inverted back, and this
// script also runs inside them to darken them the same way.

const STYLE_ID = "dark-mode-style";
const INVERTED_CLASS = "gmail-dark-mode-inverted";
const ORIGINAL_CLASS = "gmail-dark-mode-original";
const CHECKED_ATTRIBUTE = "data-gmail-dark-mode-checked";
// The body of each message in an open email.
const EMAIL_BODY = ".a3s";
// The body of each message being written, in a compose window or a reply.
const COMPOSE_BODY = '[g_editable="true"]';
const GMAIL_ORIGIN = "https://mail.google.com";
// Sites darkened when opened on their own, and whose iframes from other
// Google sites are darkened too. Google Contacts is a bonus: it has no dark
// theme either, and the extension already runs on it for Gmail.
const HOST_ORIGINS = [GMAIL_ORIGIN, "https://contacts.google.com"];
const GOOGLE_FRAMES =
  'iframe:is([name="account"], [name="app"], [src*="//ogs.google.com/"], [src*="//contacts.google.com/"])';
const MESSAGE_TYPE = "gmail-system-theme-mode";
const isFramed = window !== window.top;

// Only Gmail gets a dark page background. The iframes' pages are
// transparent around the menu or card, where its shadow is drawn: painting
// them would show up as a light box once Gmail inverts the iframe back.
const STYLES = `
  .${INVERTED_CLASS} {
    filter: invert(.94) hue-rotate(180deg);
  }

  ${isFramed ? "" : `html.${INVERTED_CLASS} { background: #121212 !important; }`}

  /* Invert these back to their original colours: media, the account menu,
     apps menu and contact card iframes (darkened from inside instead), the
     circle around the profile picture, the apps on the right side of the
     window (Keep, Calendar, ... etc.) and label chips. */
  .${INVERTED_CLASS} :is(
    img, video, picture, canvas,
    ${GOOGLE_FRAMES},
    .gb_P, .gb_T,
    div.aT5-aOt-I-JX-Jw,
    img.HiaYvf-SmKAyb,
    div.qj.aEe,
    div.at
  ) {
    filter: invert(1) hue-rotate(180deg);
  }

  /* Parts of emails that are already dark keep their original colours, and
     so do the images in them, which must not be inverted back again. */
  .${INVERTED_CLASS} .${ORIGINAL_CLASS} {
    filter: invert(1) hue-rotate(180deg);
  }

  .${INVERTED_CLASS} .${ORIGINAL_CLASS} :is(img, video, picture, canvas) {
    filter: none !important;
  }

  .${INVERTED_CLASS} ::selection {
    background: rgb(0, 0, 0) !important;
    color: rgb(255, 255, 255) !important;
  }
`;

const darkSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

// Inside an iframe, prefers-color-scheme follows the iframe's color-scheme,
// which Gmail sets to light on the account menu whatever the system theme.
// So Gmail tells its iframes the system theme instead (see listenForFrames).
let systemIsDark = darkSchemeQuery.matches;

// Gmail keeps previous views in the DOM, hidden, so pick the visible one.
function visibleMainArea() {
  return [...document.querySelectorAll('[role="main"]')].find(
    (element) => element.getClientRects().length > 0,
  );
}

// Returns null for colours not computed as rgb(), e.g. oklch(): too rare in
// Gmail to be worth converting.
function luminance(cssColour) {
  if (!cssColour.startsWith("rgb")) return null;
  const [r, g, b] = cssColour.match(/[\d.]+/g).map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

// Gmail picks light text for dark themes and dark text for light ones, so
// the text colour tells us whether the theme is already dark. Backgrounds
// would not: on picture themes they are translucent.
function hasLightText(root, sampleSize = 30) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const luminances = [];
  while (luminances.length < sampleSize && walker.nextNode()) {
    const { textContent, parentElement } = walker.currentNode;
    if (!textContent.trim()) continue;
    // Gmail keeps hidden views in the page; only text on screen counts.
    if (!parentElement.checkVisibility({ visibilityProperty: true })) continue;
    const value = luminance(getComputedStyle(parentElement).color);
    if (value !== null) luminances.push(value);
  }
  if (luminances.length === 0) {
    luminances.push(luminance(getComputedStyle(root).color) ?? 0);
  }
  return median(luminances) > 0.5;
}

// Picture themes are drawn as a background image on an element near the
// top of the page that covers the whole window (in Gmail: body > div > div
// > div.wl). Its wrapper is 0px tall, so the search can't skip small
// elements, only stop at a shallow depth.
function hasThemePicture(maxDepth = 5) {
  const minArea = window.innerWidth * window.innerHeight * 0.5;
  let level = [document.documentElement];
  for (let depth = 0; depth <= maxDepth && level.length > 0; depth++) {
    for (const element of level) {
      const { width, height } = element.getBoundingClientRect();
      if (width * height >= minArea && getComputedStyle(element).backgroundImage.includes("url(")) {
        return true;
      }
    }
    level = level.flatMap((element) => [...element.children]);
  }
  return false;
}

// The main area holds the message list or the open email. Its outermost
// ancestor in the same column is the panel that also holds the toolbar.
function contentPanel(mainArea, tolerancePx = 24) {
  const column = mainArea.getBoundingClientRect();
  let panel = mainArea;
  for (let element = mainArea.parentElement; element && element !== document.body; element = element.parentElement) {
    const box = element.getBoundingClientRect();
    const sameColumn =
      Math.abs(box.left - column.left) <= tolerancePx &&
      Math.abs(box.right - column.right) <= tolerancePx;
    if (!sameColumn) break;
    panel = element;
  }
  return panel;
}

// Compose windows float over the picture, outside the content panel. A
// reply written inside the open email is already in the panel.
function composeWindowsOutside(panel) {
  return [...document.querySelectorAll(COMPOSE_BODY)]
    .map((body) => body.closest('[role="dialog"]'))
    .filter((composeWindow) => composeWindow && !panel?.contains(composeWindow));
}

// Dark themes keep compose windows light. Returns the whole windows, not only
// their light panels, so their light headers are darkened too.
function lightComposeWindowsOutside(panel) {
  return composeWindowsOutside(panel).filter((composeWindow) => lightPanel(composeWindow));
}

// Null for translucent backgrounds, which show what is behind them.
function backgroundLuminance(element) {
  const colour = getComputedStyle(element).backgroundColor;
  const alpha = Number(colour.match(/[\d.]+/g)?.[3] ?? 1);
  return alpha > 0.5 ? luminance(colour) : null;
}

function hasDarkBackground(element) {
  return (backgroundLuminance(element) ?? 1) < 0.35;
}

function hasLightBackground(element) {
  return (backgroundLuminance(element) ?? 0) > 0.65;
}

// Without a picture, the page background tells whether the theme is dark.
// Text would not: Gmail's Dark theme shows an open email on a light panel,
// with dark text. The pages of the menu and card iframes are transparent,
// so for them go by the text colour.
function isDarkPlainTheme(mainArea) {
  const pageLuminance = backgroundLuminance(document.body);
  if (pageLuminance === null) return hasLightText(mainArea ?? document.body);
  return pageLuminance < 0.35;
}

// Dark themes still show an open email, and compose windows, on a light
// panel: the outermost element with a light background covering most of
// the container. Hidden and wrapper elements can be 0px, so only stop at a
// shallow depth.
function lightPanel(container, maxDepth = 5) {
  const { width, height } = container.getBoundingClientRect();
  const minArea = width * height * 0.5;
  let level = [container];
  for (let depth = 0; depth <= maxDepth && level.length > 0; depth++) {
    for (const element of level) {
      const box = element.getBoundingClientRect();
      if (box.width * box.height >= minArea && hasLightBackground(element)) return element;
    }
    level = level.flatMap((element) => [...element.children]);
  }
  return null;
}

// Side panels such as Contacts are iframes from other Google sites with a
// transparent page, so the light background behind them is Gmail's. Inverting
// it inverts the iframe back too (see STYLES), which then darkens itself, as
// it does when the whole page is inverted. Never the part holding the main
// area, though: that would invert the whole of Gmail.
function lightFrameContainers(mainArea) {
  return [...document.querySelectorAll(GOOGLE_FRAMES)]
    .filter((frame) => frame.getClientRects().length > 0)
    .map((frame) => {
      let element = frame.parentElement;
      while (element && element !== document.body && !hasLightBackground(element)) {
        element = element.parentElement;
      }
      return element === document.body ? null : element;
    })
    .filter((container) => container && !(mainArea && container.contains(mainArea)));
}

// Returns the elements to invert, none to leave Gmail as it is.
function elementsToInvert() {
  if (!systemIsDark) return new Set();
  const mainArea = visibleMainArea();
  if (!hasThemePicture()) {
    if (!isDarkPlainTheme(mainArea)) return new Set([document.documentElement]);
    const panel = mainArea ? lightPanel(mainArea) : null;
    return new Set([panel, ...lightComposeWindowsOutside(panel), ...lightFrameContainers(mainArea)].filter(Boolean));
  }
  if (hasLightText(mainArea ?? document.body)) return new Set(lightComposeWindowsOutside(null));
  const panel = mainArea ? contentPanel(mainArea) : null;
  return new Set([panel, ...composeWindowsOutside(panel)].filter(Boolean));
}

function hasBackgroundPicture(element) {
  return getComputedStyle(element).backgroundImage.includes("url(");
}

// Marks the outermost parts of an email that keep their original colours:
// dark parts, e.g. a newsletter designed with a dark background, so they
// are not inverted to light, and pictures used as a background, e.g. to put
// a heading over a photo, which would otherwise look like a negative.
function markOriginalParts(element) {
  if (hasDarkBackground(element) || hasBackgroundPicture(element)) {
    element.classList.add(ORIGINAL_CLASS);
    return;
  }
  for (const child of element.children) markOriginalParts(child);
}

// Checks each email body once, and again only if its content changes, as
// this runs whenever Gmail changes the page.
function keepDarkEmailsOriginal() {
  for (const body of document.querySelectorAll(EMAIL_BODY)) {
    const size = String(body.getElementsByTagName("*").length);
    if (body.getAttribute(CHECKED_ATTRIBUTE) === size) continue;
    body.setAttribute(CHECKED_ATTRIBUTE, size);
    markOriginalParts(body);
  }
}

function addStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STYLES;
  document.head.appendChild(style);
}

function sync() {
  const targets = elementsToInvert();
  for (const element of document.querySelectorAll(`.${INVERTED_CLASS}`)) {
    if (!targets.has(element)) element.classList.remove(INVERTED_CLASS);
  }
  if (targets.size === 0) {
    document.getElementById(STYLE_ID)?.remove();
    return;
  }
  addStyles();
  // Only touch the class when needed: every write triggers our observer.
  for (const target of targets) {
    if (!target.classList.contains(INVERTED_CLASS)) target.classList.add(INVERTED_CLASS);
  }
  keepDarkEmailsOriginal();
}

// At most once per frame, and before the frame is painted, so a newly
// opened view never flashes light.
let resyncQueued = false;
function queueResync() {
  if (resyncQueued) return;
  resyncQueued = true;
  requestAnimationFrame(() => {
    resyncQueued = false;
    sync();
  });
}

// Older Firefox has no ancestorOrigins, but the frame's referrer is its
// parent.
const parentOrigin = isFramed
  ? (location.ancestorOrigins?.[0] ?? (document.referrer && new URL(document.referrer).origin))
  : null;

// The menus and cards also exist on other Google sites, so only darken them
// inside Gmail or Google Contacts.
function isHostOrFramedByHost() {
  if (location.origin === GMAIL_ORIGIN) return true;
  return HOST_ORIGINS.includes(isFramed ? parentOrigin : location.origin);
}

function themeMessage() {
  return { type: MESSAGE_TYPE, systemIsDark };
}

// In Gmail or Google Contacts: answer iframes asking for the system theme,
// and tell them when it changes.
function listenForFrames() {
  window.addEventListener("message", (event) => {
    if (event.data?.type === MESSAGE_TYPE && event.data.ask) {
      event.source?.postMessage(themeMessage(), event.origin);
    }
  });
  darkSchemeQuery.addEventListener("change", () => {
    for (const frame of document.querySelectorAll(GOOGLE_FRAMES)) {
      frame.contentWindow?.postMessage(themeMessage(), "*");
    }
  });
}

// In an iframe: ask the page for the system theme and follow what it says.
function followParentTheme() {
  window.addEventListener("message", (event) => {
    if (event.origin !== parentOrigin || event.data?.type !== MESSAGE_TYPE) return;
    if (typeof event.data.systemIsDark !== "boolean") return;
    systemIsDark = event.data.systemIsDark;
    sync();
  });
  window.parent.postMessage({ type: MESSAGE_TYPE, ask: true }, parentOrigin);
}

if (isHostOrFramedByHost()) {
  if (isFramed) {
    followParentTheme();
  } else {
    // Before listenForFrames, so iframes are told the new theme.
    darkSchemeQuery.addEventListener("change", (event) => {
      systemIsDark = event.matches;
      sync();
    });
    listenForFrames();
  }
  sync();

  // Gmail is a single-page app: views, themes and even our stylesheet and
  // class can change at any time, so re-check whenever the page changes.
  new MutationObserver(queueResync).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style"],
  });
}
