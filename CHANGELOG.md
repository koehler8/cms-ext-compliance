# Changelog

## 1.4.0

### Fixed

- **`Terms`, `Privacy` and `Cookies` have a main heading.** Their title was an
  `<h2>`, so every site's legal pages had no `<h1>`. The title is now the `<h1>`,
  and section titles and "Your Cookie Settings" are `<h2>`. They look the same as
  before: section titles keep their size.
- The cookie banner's title is an `<h2>` rather than an `<h3>`. The banner stands
  on its own at the end of every page, so it no longer reads as part of whatever
  section comes last.
- **The "Last modified" and "Last revised" line is as easy to read as the text
  below it.** It was the card's text colour at 55%, which on a white card came to
  4.39:1, under the 4.5:1 that WCAG AA asks for. It now takes the card's text
  colour in full, so it passes on any theme whose legal text does. To give it a
  colour of its own, set `--legal-card-meta-color`, as before.
- **The links in `Legal` stay in the visitor's language.** They always pointed to
  `/terms`, `/privacy` and `/cookies`, so a visitor on a German page landed on the
  main language's version. On `/de/…` they now point to `/de/terms` and so on.
- **They no longer redirect on sites that set `site.trailingSlash`.** The links end
  in a slash there, like the site's canonical addresses.
- The links lost `rel="nofollow"`. It told search engines to disregard links to the
  site's own pages, and nothing needed it.

### Upgrading

- A site that styles these headings by element (`.legal-card h3`) needs those
  selectors raised one level too.
- HTML a site wrote itself is untouched. If it has headings of its own, raise
  them one level: `<h2>` at the top of `body`, `<h3>` inside a section.
- A site that worked around the missing `<h1>` must drop its workaround in the
  same change as this update.

## 1.3.0

### Fixed

- **The default `Terms` and `Privacy` are true of an ordinary website.** A site
  that wrote no text of its own showed the terms of a crypto wallet: tokens, NFTs,
  staking, private keys, arbitration in the Cayman Islands, and a privacy policy
  that listed an Ethereum wallet address and KYC documents. The new default covers
  a plain content website, names no operator and no law the site has not given, and
  sends no dispute to arbitration. **Every site without its own text shows new
  legal wording after this update**; read it before you deploy.
- **`Privacy` and `Cookies` say what the site really does with analytics.**
  `Privacy` told every visitor they would see a banner and that Google Analytics
  loads only if they accept. By default there is no banner and analytics runs
  from the first visit. Both now take their wording from the site's own settings:
  `googleId`, `VITE_SHOW_COOKIE_BANNER` and `analytics.consentMode`. A site with
  the banner on and `"opt-in"` keeps the earlier promise word for word; every
  other combination has its own text, and a site with no `googleId` says that
  Google Analytics does not load.
- **The status on `Cookies` shows whether analytics is running.** It read
  "None yet" while analytics was already on. It now reads "Analytics: On
  (default)", "Off (default)", "On" or "Off". The heading is "Your Cookie
  Settings". The buttons keep their names, since some sites' own text refers
  to them.

### Added

- `content.legal.operator`, `content.legal.governingLaw` and
  `content.legal.courts` fill in the default text.
- `content.terms.additions` and `content.privacy.additions` add sections to the
  default text without replacing it.

### Changed

- The default headings of `Terms` and `Privacy` use `content.legal.company` when
  it is set, so a tagline in `site.title` stays out of them.
- The date shown when a site sets no `lastUpdated` is December 2026 on all three
  pages. Text a site wrote itself is untouched: if it describes a banner or
  consent, check it against that site's settings.
- `npm test` runs both components against the framework in every combination.

## 1.2.2

### Changed

- The extension's manifest names no contact address any more, only the GitHub
  page. The address ended up in the built scripts of every site that uses the
  extension. Nothing a visitor sees changes.

## 1.2.1

### Changed

- **The consent box at the top of `Cookies` reads plainly and only mentions
  the banner when the site shows one.** Its first sentence talked about a
  consent banner on every site, including the many that have
  `VITE_SHOW_COOKIE_BANNER` off. It now says, with the banner on, that a small
  notice asks once and the choice can be changed here; with it off, only that
  analytics can be accepted or declined here. The status line reads
  "Your choice: Accepted / Declined / None yet", and each state has one short
  sentence. Buttons, analytics events, class names and layout are unchanged,
  and no site needs new content.

## 1.2.0

### Added

- **A section of `Terms`, `Privacy` or `Cookies` can be linked to directly.**
  Give a section an `id` in content (`content.terms.sections[3].id:
  "refunds"`) and it renders as the section's `id` attribute, so
  `/terms/#refunds` opens at that section. A section with no `id` gets no
  address: one is never derived from the title, because a link built on a
  heading would break the day the heading was reworded. An `id` that is not a
  string, is blank or contains whitespace is ignored. Existing sites render
  exactly as before.
- **A link to a section opens at that section on first load too.** Vertex CMS
  rebuilds a page's components in the browser as it loads, which loses the
  place the browser took from the address, so `/terms/#refunds` opened at the
  top of the page. Each document now goes to the section the address names,
  once it is mounted, when that section is one of its own.
- **`--legal-section-scroll-margin`** (default `1.5rem`): the space left above
  a section opened by its address, on top of the page offset Vertex CMS
  already applies for its sticky header. Set it on a site whose header is
  taller than that offset.

## 1.1.0

### Fixed

- **`Legal` no longer hardcodes `site.title` into the copyright line.** The
  entity name was read straight from `site.title` with no way to override it,
  so a site whose title is descriptive rather than a name rendered its whole
  tagline inside the notice — e.g. `© 2026 Acme — the best widgets anywhere -
  All rights reserved.` The only workaround was shortening `site.title`, which
  also feeds `<title>`, the logo alt text, and the JSON-LD organization.

  Two new content keys, both resolved page-first then shared:
  `content.legal.company` sets the entity name (still falling back to
  `site.title`, so existing sites are unchanged), and `content.legal.copyright`
  replaces the generated line outright for notices that don't fit the template.

## 1.0.0

First stable release, cut alongside `@koehler8/cms` 1.0.0.

- Verified against the cms 1.0.0 surface: every deep import
  (`utils/cookieConsent`, `utils/analytics`, `utils/loadConfig`) and all
  seven named consent APIs this extension uses are part of cms's documented
  stable exports, and the extension manifest passes the JSON-Schema
  validation the cms Vite plugin now enforces at build time (the cms test
  suite validates this package's manifest directly).
- Works with cms's new `site.analytics.consentMode` knob unchanged: the
  banner's accept flow still calls `scheduleAnalyticsLoad`, which respects
  the configured mode.
- Peer range widened to `^1.0.0-beta.1 || ^1.0.0` so the extension installs
  cleanly against both the beta line and stable 1.x.
- Publishing is now guarded: the workflow refuses to publish when the git
  tag doesn't match `package.json`, and builds on the pinned Node version
  (`.nvmrc`, 20.19.0 — Amplify parity).

## 1.0.0-beta.4 and earlier

Pre-1.0 development. Notable: beta.3 switched publishing from GitHub
Packages to the public npm registry; beta.2 fixed JSON import assertions
for Node ESM SSR compatibility.
