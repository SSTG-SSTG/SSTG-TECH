#!/usr/bin/env node
/* ==========================================================================
   SSTG TECH — domain setup
   --------------------------------------------------------------------------
   Applies your final domain everywhere it is needed:

     - <link rel="canonical"> on every page
     - og:url, absolute og:image + og:image:alt, twitter:image
     - JSON-LD url / image / logo (Home page)
     - sitemap.xml (7 indexable pages)
     - robots.txt with the Sitemap: line
     - optional CNAME file (for GitHub Pages custom domains)

   Usage:
     node tools/set-domain.js https://sstgtech.in
     node tools/set-domain.js www.sstgtech.in --cname
     node tools/set-domain.js https://user.github.io/sstg-tech
     node tools/set-domain.js https://sstgtech.in --dry-run

   Safe to re-run: managed tags are replaced, never duplicated. Running it
   again with a new domain moves every URL to the new domain.
   ========================================================================== */

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

/* index.html -> "/", others -> clean URLs (no ".html").
   Cloudflare Workers static assets (html_handling "auto-trailing-slash", the default)
   redirects /about.html -> 307 -> /about, so the clean URL is the canonical one.
   Clean URLs also work on GitHub Pages, Netlify and Cloudflare Pages. */
const PAGES = [
  { file: "index.html", loc: "/", priority: "1.0" },
  { file: "about.html", loc: "/about", priority: "0.7" },
  { file: "services.html", loc: "/services", priority: "0.8" },
  { file: "contact.html", loc: "/contact", priority: "0.8" },
  { file: "join-our-team.html", loc: "/join-our-team", priority: "0.6" },
  { file: "client-privacy-policy.html", loc: "/client-privacy-policy", priority: "0.3" },
  { file: "team-privacy-policy.html", loc: "/team-privacy-policy", priority: "0.3" },
];

const OG_IMAGE = "/assets/img/og-image.png";
const LOGO = "/assets/img/logo-mark.png";
const OG_ALT = "SSTG TECH — Your Vision. Our Technology.";

/* --------------------------------------------------------------------------
   CLI
   -------------------------------------------------------------------------- */

function usage(message) {
  if (message) console.error("Error: " + message + "\n");
  console.error(
    [
      "Usage: node tools/set-domain.js <domain> [--cname] [--dry-run]",
      "",
      "Examples:",
      "  node tools/set-domain.js https://sstgtech.in",
      "  node tools/set-domain.js www.sstgtech.in --cname",
      "  node tools/set-domain.js https://user.github.io/sstg-tech",
      "  node tools/set-domain.js https://sstgtech.in --dry-run",
      "",
      "Options:",
      "  --cname    also write a CNAME file (hostname only) — GitHub Pages custom domain",
      "  --dry-run  show what would change, write nothing",
    ].join("\n")
  );
  process.exit(1);
}

function normalizeBase(input) {
  let value = String(input || "").trim();
  if (!value) usage("domain is required");
  if (!/^https?:\/\//i.test(value)) value = "https://" + value;

  let url;
  try {
    url = new URL(value);
  } catch (err) {
    usage('"' + input + '" is not a valid domain or URL');
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    usage("only http:// and https:// are supported");
  }
  if (!url.hostname || !url.hostname.includes(".")) {
    usage('"' + input + '" does not look like a domain');
  }
  if (url.search || url.hash) {
    usage("do not include ?query or #hash in the domain");
  }
  const basePath = url.pathname.replace(/\/+$/, ""); // "" or "/project"
  return {
    origin: url.origin,
    host: url.host,
    basePath: basePath,
    base: url.origin + basePath,
  };
}

/* --------------------------------------------------------------------------
   HTML helpers
   -------------------------------------------------------------------------- */

function stripManaged(html) {
  const patterns = [
    /^[ \t]*<link rel="canonical"[^>]*>\r?\n?/gm,
    /^[ \t]*<meta property="og:url"[^>]*>\r?\n?/gm,
    /^[ \t]*<meta property="og:image"[^>]*>\r?\n?/gm,
    /^[ \t]*<meta property="og:image:alt"[^>]*>\r?\n?/gm,
    /^[ \t]*<meta name="twitter:image"[^>]*>\r?\n?/gm,
  ];
  return patterns.reduce((acc, re) => acc.replace(re, ""), html);
}

function escapeAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function updatePageHtml(html, pageUrl, imageUrl) {
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  let next = stripManaged(html);

  const block = [
    '<link rel="canonical" href="' + escapeAttr(pageUrl.url) + '">',
    '<meta property="og:url" content="' + escapeAttr(pageUrl.url) + '">',
    '<meta property="og:image" content="' + escapeAttr(imageUrl) + '">',
    '<meta property="og:image:alt" content="' + escapeAttr(OG_ALT) + '">',
    '<meta name="twitter:image" content="' + escapeAttr(imageUrl) + '">',
  ].join(eol);

  // Prefer placing the block just before the first favicon link; else before </head>
  const iconRe = /^[ \t]*<link rel="icon"/m;
  if (iconRe.test(next)) {
    next = next.replace(iconRe, block + eol + "$&");
  } else if (next.includes("</head>")) {
    next = next.replace("</head>", block + eol + "</head>");
  } else {
    throw new Error("could not find </head> in " + pageUrl.file);
  }
  return next;
}

function updateJsonLd(html, urls) {
  const re = /(<script type="application\/ld\+json">\s*)([\s\S]*?)(\s*<\/script>)/;
  return html.replace(re, function (match, open, body, close) {
    try {
      const data = JSON.parse(body);
      data.url = urls.home;
      data.image = urls.ogImage;
      data.logo = urls.logo;
      const eol = html.includes("\r\n") ? "\r\n" : "\n";
      return (
        '<script type="application/ld+json">' +
        eol +
        JSON.stringify(data, null, 2).split("\n").join(eol) +
        eol +
        "</script>"
      );
    } catch (err) {
      return match;
    }
  });
}

/* --------------------------------------------------------------------------
   sitemap.xml / robots.txt
   -------------------------------------------------------------------------- */

function escapeXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function buildSitemap(urlsForPages, lastmod) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];
  for (const p of urlsForPages) {
    lines.push("  <url>");
    lines.push("    <loc>" + escapeXml(p.url) + "</loc>");
    lines.push("    <lastmod>" + lastmod + "</lastmod>");
    lines.push("    <priority>" + p.priority + "</priority>");
    lines.push("  </url>");
  }
  lines.push("</urlset>");
  return lines.join("\n") + "\n";
}

function buildRobots(sitemapUrl) {
  return ["User-agent: *", "Allow: /", "", "Sitemap: " + sitemapUrl].join("\n") + "\n";
}

/* --------------------------------------------------------------------------
   Main
   -------------------------------------------------------------------------- */

function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith("--")));
  const positional = args.filter((a) => !a.startsWith("--"));

  const known = new Set(["--cname", "--dry-run"]);
  for (const f of flags) if (!known.has(f)) usage("unknown option " + f);
  if (positional.length !== 1) usage("pass exactly one domain");

  const dryRun = flags.has("--dry-run");
  const writeCname = flags.has("--cname");

  const { origin, host, basePath, base } = normalizeBase(positional[0]);
  const today = new Date().toISOString().slice(0, 10);

  if (basePath !== "" && !/^https?:\/\/([a-z0-9-]+\.)?github\.io$/i.test(origin)) {
    console.warn(
      "Note: a path prefix (" + basePath + ") was given. That only fits project sites such as GitHub Pages; " +
        "for a normal domain use just the domain."
    );
  }

  const urls = {
    home: base + "/",
    ogImage: base + OG_IMAGE,
    logo: base + LOGO,
    sitemap: base + "/sitemap.xml",
  };

  const pageUrls = PAGES.map((p) => ({
    ...p,
    url: base + p.loc,
    priority: p.priority,
  }));

  const planned = [];

  /* --- HTML pages --- */
  for (const page of pageUrls) {
    const file = path.join(ROOT, page.file);
    const before = fs.readFileSync(file, "utf8");
    let after = updatePageHtml(before, page, urls.ogImage);
    if (page.file === "index.html") after = updateJsonLd(after, urls);
    if (after !== before) planned.push({ file: page.file, content: after });
  }

  /* --- sitemap.xml --- */
  const sitemap = buildSitemap(pageUrls, today);
  const sitemapPath = path.join(ROOT, "sitemap.xml");
  const sitemapBefore = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : null;
  if (sitemap !== sitemapBefore) planned.push({ file: "sitemap.xml", content: sitemap });

  /* --- robots.txt --- */
  const robots = buildRobots(urls.sitemap);
  const robotsPath = path.join(ROOT, "robots.txt");
  const robotsBefore = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, "utf8") : null;
  if (robots !== robotsBefore) planned.push({ file: "robots.txt", content: robots });

  /* --- optional CNAME --- */
  if (writeCname) {
    if (basePath !== "") usage("--cname only works with a plain hostname (no path)");
    const cname = host + "\n";
    const cnamePath = path.join(ROOT, "CNAME");
    const cnameBefore = fs.existsSync(cnamePath) ? fs.readFileSync(cnamePath, "utf8") : null;
    if (cname !== cnameBefore) planned.push({ file: "CNAME", content: cname });
  }

  /* --- report / write --- */
  console.log("Base URL : " + base);
  console.log("Sitemap  : " + urls.sitemap + "  (" + pageUrls.length + " pages, lastmod " + today + ")");
  console.log("");

  if (!planned.length) {
    console.log("Already up to date — nothing to change.");
    return;
  }

  for (const item of planned) {
    const target = path.join(ROOT, item.file);
    console.log((dryRun ? "would update  " : "updated       ") + item.file);
    if (!dryRun) fs.writeFileSync(target, item.content, "utf8");
  }

  console.log("");
  if (dryRun) {
    console.log("Dry run — no files were written. Run again without --dry-run to apply.");
  } else {
    console.log("Done. Next: upload the whole folder to your host, then submit " + urls.sitemap + " in Google Search Console.");
  }
}

try {
  main();
} catch (err) {
  console.error("Failed: " + err.message);
  process.exit(1);
}
