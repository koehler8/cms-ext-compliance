# Compliance Extension

First-party bundle that keeps the legal surfaces (cookies, terms of service, and privacy policy) out of the core component registry. Sites can mount these documents wherever needed without copying the SFCs or duplicating schema logic.

## Quick Start
- Add the components to a page with the object syntax so the loader can resolve the extension:  
  ```json
  "components": [
    "Header",
    { "name": "Terms", "source": "compliance" },
    { "name": "Cookies", "source": "compliance" },
    { "name": "Privacy", "source": "compliance" },
    "Footer"
  ]
  ```
- Each component reads its content block from the matching config key (`terms`, `cookies`, `privacy`). Define those fields under `pages.<page>.content` or `shared.content` in your site JSON.

## Component Catalog

| Component | Location | Config Key | Allowed Pages | Notes |
|-----------|----------|------------|---------------|-------|
| `Terms` | `extensions/compliance/components/Terms.vue` | `terms` | `terms` | Renders rich-text body copy for the Terms of Service route. Supports HTML/markdown mixed content plus optional metadata (headings, updated date) defined inside the config block. |
| `Cookies` | `extensions/compliance/components/Cookies.vue` | `cookies` | `cookies` | Cookie policy surface with sections, ordered lists, and callouts. Reads the `cookieConsent` helpers so buttons stay in sync with `CookieConsent.vue`. |
| `Privacy` | `extensions/compliance/components/Privacy.vue` | `privacy` | `privacy` | Privacy policy layout with title, intro, and repeating section groups. Mirrored across locales by defining per-locale overrides for `privacy`. |
| `Legal` | `extensions/compliance/components/Legal.vue` | `legal` | any | Footer bar with the copyright notice and links to `/terms`, `/privacy`, `/cookies`. See [Legal bar](#legal-bar). |
| `CookieConsent` | `extensions/compliance/components/CookieConsent.vue` | `cookieConsent` | any | Consent banner, wired to the framework's `cookieConsent` helpers. |

> **Tip:** The manifest already maps each component to the config key above, so you only need to supply `configKey` in page configs when you want the component to pull data from an alternate field.

## Content Expectations
- Store legal copy under the matching config key:  
  ```json
  {
    "pages": {
      "privacy": {
        "components": ["Header", { "name": "Privacy", "source": "compliance" }, "Footer"]
      }
    },
    "shared": {
      "content": {
        "privacy": {
          "title": "Privacy Policy",
          "subtitle": "Updated January 2025",
          "sections": [
            { "heading": "Data We Collect", "body": "<p>...</p>" }
          ]
        }
      }
    }
  }
  ```
- Sections accept HTML strings and simple arrays (`bullets`, `listItems`) so CMS tooling can render rich copy without new Vue components.
- A section can carry an `id`, which makes it linkable:
  ```json
  { "id": "refunds", "title": "Refunds and cancellations", "paragraphs": ["..."] }
  ```
  renders `<section id="refunds">`, so `/terms/#refunds` opens there. No `id` in content means no `id` on the page; one is never derived from the title. Keep ids unique within a page and treat them as permanent, since other pages link to them. `--legal-section-scroll-margin` (default `1.5rem`) sets the space left above a section opened this way.
- `Terms`, `Privacy` and `Cookies` title their page with its `<h1>`, and their section titles are `<h2>`, so don't put another `<h1>` on the page. HTML you write is shown as written: start its headings at `<h2>` in the top-level `body`, and at `<h3>` in a section's `body` or `html`.
- Route metadata (`pages.privacy.meta.title`, etc.) still lives beside the page definition just like any core component page.

## Legal bar

`Legal` renders `© <year> <company> - All rights reserved.` plus the three policy
links. The company name defaults to `site.title`, which is right for sites whose
title is a name and wrong for sites whose title is descriptive — a title like
`"Acme — the best widgets anywhere"` produced a copyright line carrying the whole
tagline. Rather than distort `site.title` (which also feeds `<title>`, the logo
alt text, and the JSON-LD organization), set the entity name here:

```json
{
  "shared": {
    "content": {
      "legal": {
        "company": "Acme Industries, LLC"
      }
    }
  }
}
```

| Key | Effect |
|---|---|
| `content.legal.company` | Entity name in the copyright line. Falls back to `site.title`. |
| `content.legal.copyright` | Replaces the whole generated line. Use when the notice doesn't fit the template. |

Both resolve page-first then shared, so a single page can carry a different
notice from the rest of the site.

The three links stay in the language of the page they are on (`/de/terms` on a
German page). They end in a slash when the site sets `site.trailingSlash`, so on
those sites a click does not go through a redirect.

## Default Terms and Privacy

A site that writes no `terms` or `privacy` text shows a short default
(`components/defaultPolicies.js`). It is written for a plain content website: no
accounts, sales, or anything else a site would have to do for it to be true. It is
a starting point, not legal advice.

What only the site knows goes under `content.legal`, page first and then shared:

```json
{
  "content.legal.operator": "Acme Industries, LLC",
  "content.legal.governingLaw": "the State of California",
  "content.legal.courts": "Orange County, California"
}
```

| Key | Effect |
|---|---|
| `content.legal.operator` | Who runs the site. Left out, the text says "the operator of the website" and names nobody. |
| `content.legal.governingLaw` | The law that governs the Terms. Left out, no law is named. |
| `content.legal.courts` | Where disputes are decided. Used only with `governingLaw`. |

The contact address is `site.supportEmail`.

To add to the default without replacing it, use `additions`, in the same shape as
`sections`. They are numbered along with the rest:

```json
{ "content.terms.additions[0].title": "Our kiosks", "content.terms.additions[0].paragraphs[0]": "..." }
```

A site with accounts, payments, sign-ups it runs itself, or digital assets needs
its own text: `intro`, `body` or `sections` replaces the default whole, and
`additions` are then ignored.

## What the policies say about analytics

`Privacy` and `Cookies` describe what the site does, read from the same settings
Vertex CMS acts on (`components/analyticsPolicy.js`). Nothing to configure here.

| `googleId` | `VITE_SHOW_COOKIE_BANNER` | `analytics.consentMode` | The policies say |
|---|---|---|---|
| set | off | `"opt-out"` (default) | On by default, no prompt; turn it off on `/cookies/` |
| set | off | `"opt-in"` | Off until turned on at `/cookies/`; no prompt |
| set | on | `"opt-out"` (default) | On by default; a banner asks, and it stays on unless declined |
| set | on | `"opt-in"` | A banner asks, and nothing loads unless accepted |
| not set | either | either | Google Analytics does not load |

This covers the built-in `Privacy` text and the settings box at the top of
`Cookies`. When a site supplies its own `privacy` or `cookies` text, that text is
shown as written, so keep what it says about analytics in step with these settings.

## Localization
- Follow the normal locale override pattern described in `docs/configuration.md`. For example, `sites/<token>/config/<token>-es.json` can override just the `privacy` block for `/es/privacy` while inheriting the base English copy for any undefined fields.
- Because legal copy often changes per market, keep locale files scoped to the page-level `content` to avoid accidental overwrites across sites.

## Related References
- Manifest schema and validation rules: `docs/extensions.md`
- Site configuration fundamentals: `docs/configuration.md`
- Routing behaviour for `/privacy`, `/terms`, `/cookies`: `docs/architecture.md`

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

[MIT](./LICENSE)
