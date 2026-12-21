# SSTG TECH — Smart Services Tech Group

Official website for **SSTG TECH**, Coimbatore, Tamil Nadu, India.
Tagline: *Your Vision. Our Technology.*

Static multi-page site — plain HTML, CSS and one small JavaScript file. No build step, no framework, no backend, no analytics.

## Pages

| File | Page |
|---|---|
| `index.html` | Home — hero, services, why choose us, about teaser, CTA |
| `about.html` | About |
| `services.html` | Services — Website Development, Android App Development, Technical Support |
| `contact.html` | Contact — direct contact cards + WhatsApp quote form |
| `join-our-team.html` | Join Our Team — teams, role terms, WhatsApp application form |
| `client-privacy-policy.html` | Client Privacy Policy |
| `team-privacy-policy.html` | Team Privacy Policy |
| `404.html` | Not-found page |

## Structure

```
sstg-tech/
├── *.html                  pages listed above
├── robots.txt
├── README.md
├── tools/
│   └── set-domain.js       applies your domain (canonical, og:url, sitemap, robots)
└── assets/
    ├── css/style.css       design tokens, layout, components
    ├── js/main.js          mobile nav + WhatsApp form builders
    └── img/
        ├── Logo.png            original logo (source file, 1254×1254)
        ├── logo-mark.png       transparent mark — header, hero, footer
        ├── logo-full.png       transparent full lockup — social / sharing
        ├── favicon-32.png       browser favicon
        ├── favicon-192.png      browser / Android icon
        ├── apple-touch-icon.png iOS home-screen icon (180×180)
        └── og-image.png        social share image (1200×630)
```

## Preview locally

Open `index.html` directly in a browser, or serve the folder:

```powershell
# from the sstg-tech folder
python -m http.server 8080
# then open http://localhost:8080
```

## How the forms work

Both forms (Contact quote form and Join Our Team application) are **WhatsApp message builders**:

- Nothing is sent to a server.
- On submit, the browser opens `wa.me/918220732684` with a prefilled message.
- The visitor decides whether to send it in WhatsApp.

This matches what the Client Privacy Policy says about the quote form (and the Join page + Team Privacy Policy).

## Contact details used

- Phone / WhatsApp: **+91 82207 32684** (`tel:+918220732684`, `wa.me/918220732684`)
- Email: **smartservicestechgroupsstg@gmail.com**
- Location: Coimbatore, Tamil Nadu, India

## Logo

The real logo (`assets/img/Logo.png`) is integrated:

- `logo-mark.png` — the isometric S mark with the two circuit nodes, background removed to transparency. Used in the header, the Home hero (and 404 hero) and the footer.
- The header/footer wordmark next to the mark is live text (`SSTG` + cyan `TECH`), so it stays crisp at any size and is readable to screen readers.
- Favicons and the Open Graph share image are generated from the same logo.

If the logo changes, replace `Logo.png` and regenerate the derived PNGs (or ask to re-run the crop).

## Privacy policies — intentional edits

Policy text is reproduced verbatim from the source documents, with two requested changes only:

1. Email changed from `sstgtech33@gmail.com` → `smartservicestechgroupsstg@gmail.com` (Client §13, Team §12).
2. Client §2 wording: "the form on our **home page**" → "the form on our **contact page**", because the quote form lives on the Contact page.

"Last updated: 17 December 2026" is kept as-is.

## Domain setup (when you have a domain)

You do not need to edit any HTML by hand. From the `sstg-tech` folder run:

```powershell
node tools/set-domain.js https://yourdomain.com
```

That one command updates everything domain-related:

| What | Where |
|---|---|
| `<link rel="canonical">` | every page, pointing at that page's own URL |
| `og:url` | every page |
| `og:image` + `og:image:alt` | absolute URL (`https://yourdomain.com/assets/img/og-image.png`) |
| `twitter:image` | every page |
| JSON-LD `url`, `image`, `logo` | Home page |
| `sitemap.xml` | created/updated — 7 indexable pages (404 is excluded) |
| `robots.txt` | adds `Sitemap: https://yourdomain.com/sitemap.xml` |

Options:

- `node tools/set-domain.js yourdomain.com` — `https://` is added automatically; `www.` is kept if you type it, so decide which one is your main address.
- `--cname` — also writes a `CNAME` file (hostname only) for GitHub Pages custom domains.
- `--dry-run` — shows which files would change without writing them.
- `https://user.github.io/sstg-tech` (a path) works for GitHub Pages project sites.

Safe to re-run: managed tags are replaced, never duplicated. Buying a different domain later? Run it again with the new domain and every URL moves over.

Only `404.html` is left out on purpose — it is `noindex` and should not be in the sitemap.

Without a domain, the site still works fine locally and on any temporary host; the only things missing are the canonical/absolute-URL tags above and the sitemap.

## Before going live

- [x] Real logo integrated (mark, favicons, social image).
- [x] Hosted on **Cloudflare** (Workers) from GitHub `SSTG-SSTG/SSTG-TECH` — live at `https://sstg-tech.smartservicestechgroupsstg.workers.dev`.
- [x] Domain applied for the current address: `node tools/set-domain.js https://sstg-tech.smartservicestechgroupsstg.workers.dev` → `sitemap.xml` created, `robots.txt` updated, canonical / `og:url` / absolute `og:image` / `twitter:image` / JSON-LD set on all 7 pages.
- [ ] Custom domain (later, optional): buy one, connect it in Cloudflare, then re-run `node tools/set-domain.js https://yourdomain.com` and push.
- [ ] Submit `https://sstg-tech.smartservicestechgroupsstg.workers.dev/sitemap.xml` in Google Search Console (optional; do it again for a custom domain later).

## Accessibility & SEO notes

- Skip link, semantic landmarks, visible focus ring, `aria-current` on the active nav item, `aria-expanded` on the mobile menu, Esc-to-close, click-outside-to-close.
- `prefers-reduced-motion` respected.
- axe-core (WCAG 2.1 AA) run on all 8 pages at desktop + mobile: **0 violations**.
- Per-page title/description, Open Graph tags, `LocalBusiness` JSON-LD on the Home page.
- Domain-dependent tags (canonical, `og:url`, absolute `og:image`, `sitemap.xml`, robots sitemap line) are added by `tools/set-domain.js` once a domain is chosen.
- Fonts load from Google Fonts (Sora + Manrope), as disclosed in the Client Privacy Policy.
