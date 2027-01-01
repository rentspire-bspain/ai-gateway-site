// /api/bv-render — v329a (adds boundview-only /pricing page; includeFiles glob extended — forces rebuild)
// prior: v328a (cache bust: force function rebuild so includeFiles picks up privacy.es.html fix; no logic change)
// /api/bv-render — serves the SPA HTML with the BoundView brand applied SERVER-SIDE.
// v283: the runtime DOM scrub (modules/brand.js) repaints ~10s after load — the owner
// screenshot showed "Welcome to ai.spaincos" and "you@spaincos.com" painting on
// boundview.com before the scrub caught up. This function applies the same brand MAP
// to the HTML BEFORE the browser ever sees it: zero flash, zero delay. The runtime
// scrub stays as the safety net for dynamically-rendered nodes.
// NOTE (v290): the BoundView transform is applied ONLY when the request host is a
// boundview hostname. This same Vercel project ALSO serves ai.spaincos.com (DNS
// CNAMEs ai.spaincos.com to cname.vercel-dns.com — the "GitHub Pages serves it"
// assumption in v283 was wrong), and serving the transformed HTML there shipped
// BoundView branding to every ai.spaincos.com user (found by the v290 UX master
// benchmark, check H2). Non-boundview hosts get the RAW index.html.
const fs = require("fs");
const path = require("path");
const HOME = require("./_lib/bv-home.js");

// the brand MAP (mirrors modules/brand.js — kept in sync deliberately)
const MAP = [
  // addresses first: a link must stay a link
  [/(https?:\/\/)ai\.spaincos\.com/g, "$1boundview.com"],
  [/ai\.spaincos\.com/g, "BoundView"],
  [/ai-spaincos/g, "BoundView"],
  [/spaincos-icon\.svg/gi, "boundview-icon.svg"],
  [/Spain Companies/g, "BoundView"],
  [/spaincos\.com/g, "boundview.com"],
  [/@spaincos/g, "@boundview"],
  [/\bspaincos\b/gi, "BoundView"],
  [/ai\.BoundView\b/g, "BoundView"],
];

const BV_LD = "{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"Organization\",\"@id\":\"https://boundview.com/#org\",\"name\":\"BoundView\",\"legalName\":\"CanonIntel LLC\",\"url\":\"https://boundview.com/\",\"logo\":\"https://boundview.com/icons/boundview-icon-512.png\",\"contactPoint\":{\"@type\":\"ContactPoint\",\"contactType\":\"customer support\",\"email\":\"support@boundview.com\"}},{\"@type\":\"WebSite\",\"@id\":\"https://boundview.com/#website\",\"name\":\"BoundView\",\"url\":\"https://boundview.com/\",\"publisher\":{\"@id\":\"https://boundview.com/#org\"}},{\"@type\":\"WebApplication\",\"@id\":\"https://boundview.com/#app\",\"name\":\"BoundView\",\"url\":\"https://boundview.com/\",\"description\":\"AI research with sources, and Neurons rewards for verified activity.\",\"applicationCategory\":\"BusinessApplication\",\"operatingSystem\":\"Web\",\"browserRequirements\":\"Requires JavaScript\",\"publisher\":{\"@id\":\"https://boundview.com/#org\"}},{\"@type\":\"BreadcrumbList\",\"itemListElement\":[{\"@type\":\"ListItem\",\"position\":1,\"name\":\"BoundView\",\"item\":\"https://boundview.com/\"}]}]}";

// The BoundView design: theme stylesheet, fonts, home page sections and the icon rail. Only this host gets them.
function applyDesign(h) {
  const must = (s, from, to) => (s.includes(from) ? s.replace(from, () => to) : s);
  h = must(h, '<html lang="en" data-theme="light">', '<html lang="en" data-theme="light" class="bvx">');
  h = h.replace(/<link rel="preload" as="font"[^>]*PPLX[^>]*>\n?/g, "");
  h = must(h, "</head>", '<link rel="preload" as="font" type="font/woff2" href="/fonts/bricolage-grotesque-latin.woff2" crossorigin>\n'
    + '<link rel="preload" as="font" type="font/woff2" href="/fonts/onest-latin.woff2" crossorigin>\n'
    + '<link rel="stylesheet" href="/modules/bv-theme.css">\n<script defer src="/modules/bv-theme.js"></script>\n</head>');
  h = must(h, '<meta name="theme-color" content="#14646B">', '<meta name="theme-color" content="#FBFBFE">');
  h = h.replace(/(href|src)="(\/boundview-icon\.svg|\/icons\/boundview-(?:favicon-48|apple-touch-icon)\.(?:png|webp))(?:\?v=\d+)?"/g, '$1="$2?v=2"');
  h = must(h, '<aside class="sidebar" id="sidebar"', '<aside class="sidebar collapsed" id="sidebar"');
  h = must(h, '<path d="M12 20V10M18 20V4M6 20v-4"/></svg>\n      New Thread\n', '<path d="M12 5v14M5 12h14"/></svg>\n      New\n');
  h = must(h, '<div class="side-nav">', '<div class="side-nav">\n      ' + HOME.history);
  h = must(h, "</aside>", '</aside>\n<script src="/modules/bv-rail.js"></script>');
  h = must(h, '<h1 class="landing-title">', HOME.name + '\n        <h1 class="landing-title">');
  h = must(h, '<div class="composer-pills" id="landingPills">', '<div class="composer-pills" id="landingPills">\n        ' + HOME.search);
  h = must(h, '<div class="search-suggestions" id="suggestions">', HOME.connect + HOME.tries + HOME.more + '\n        <div class="search-suggestions" id="suggestions">');
  h = must(h, '<p class="landing-footer">', HOME.show + '\n        <p class="landing-footer">');
  h = must(h, '<a href="/help.html">Help</a>\n        </p>', '<a href="/help.html">Help</a> · <a href="mailto:support@boundview.com">support@boundview.com</a>\n        </p>');
  h = must(h, 'title="Attach a text file (txt, md, csv, json)"', 'title="Attach a file: PDF, Word, Excel, PowerPoint, text or image"');
  return h;
}

function transformHtml(html) {
  // never touch <script> blocks: the CSP carries sha256 hashes of inline scripts —
  // rewriting script content would break the CSP and kill the page.
  const parts = html.split(/(<script[\s\S]*?<\/script>)/g);
  const scrub = (s) => {
    // v299: email addresses are USER DATA, never brand copy — never rewrite them
    // (the signed-in account's email must not become a fabricated boundview address).
    const emails = [];
    s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => {
      emails.push(m);
      return `\u0000E${emails.length - 1}\u0000`;
    });
    s = MAP.reduce((acc, [re, to]) => acc.replace(re, to), s);
    s = s.replace(/\u0000E(\d+)\u0000/g, (_, n) => emails[+n]);
    // exception: the login PLACEHOLDER is brand copy, not a real address — rewrite it
    // at the attribute level (the segment is the whole HTML chunk, not the value).
    s = s.replace(/placeholder="you@spaincos\.com"/g, 'placeholder="you@boundview.com"');
    return s;
  };
  return parts
    .map((seg, i) => (i % 2 === 1 ? seg : scrub(seg)))
    .join("")
    // PWA manifest brand fix (v297 follow-up): boundview.com linked the SHARED
    // /manifest.webmanifest — installing the PWA there would show "ai.spaincos"
    // in the OS app list (brand leak found by the desktop lane). Route the link
    // to the dedicated boundview-manifest.webmanifest (name/icons already live).
    .replace(
      /<link\s+rel="manifest"\s+href="\/manifest\.webmanifest"\s*\/?>/,
      '<link rel="manifest" href="/boundview-manifest.webmanifest">'
    )
    // crawler-visible structured data (data block, not executed — CSP-safe); brand.js skips its copy when present
    .replace("</head>", '<script type="application/ld+json" data-bv="1">' + BV_LD + "</script></head>")
    // v352 (U-ONB-01, batch 33): brand-specific landing value proposition — the shared
    // hero subtitle becomes the BoundView value prop (matches the tagline + description),
    // so the ≤5s first impression states what the product is.
    .replace('<title>BoundView — Where knowledge begins</title>', '<title>BoundView — Answers in the open.</title>')
    .replace('<h1 class="landing-title">Where knowledge <em>begins</em></h1>', '<h1 class="landing-title">Answers in the <em>open.</em></h1>')
    .replace('<p class="landing-subtitle">Ask anything. Powered by open-weight models.</p>',
      '<p class="landing-subtitle">Written by open-weight models. Sources you can check.</p>')
    // the shared page's second line would crowd the tagline and sub-line
    .replace(/\n\s*<p class="landing-subtitle" style="[^"]*">Live cited answers[^<]*<\/p>/, '')
    .replace(/content="Answers with sources\."/g, 'content="Answers in the open. Written by open-weight models. Sources you can check."')
    .replace(/(<meta (?:property="og:image"|name="twitter:image") content="[^"]*)\/icons\/social-card\.png"/g, '$1/icons/boundview-og-image.png"')
    // v351 (U-SEO-02/04, batch 29): crawler-visible STATIC head tags — meta description
    // (118 chars, within the 70–160 window) and the canonical URL, both present in the
    // pre-JS response so non-executing crawlers see them. brand.js skips its runtime
    // duplicates: the canonical link would double up, so it is inserted only here.
    .replace("</title>", "</title>\n" +
      '<meta name="description" content="BoundView: answers in the open. Written by open-weight models, with sources you can check.">\n' +
      '<link rel="canonical" href="https://boundview.com/">');
}

module.exports = async (req, res) => {
  // v291: security headers on every response (the vercel.json headers block does not
  // apply to function-routed paths — the function owns its response headers).
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
  };
  if (req.method === "OPTIONS") {
    res.writeHead(204, { ...headers, Allow: "GET, OPTIONS" });
    res.end();
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { ...headers, Allow: "GET, OPTIONS" });
    res.end(JSON.stringify({ ok: false, error: "method_not_allowed" }));
    return;
  }
  try {
    const host = String(req.headers.host || "").toLowerCase();
    const isBoundViewHost = /(^|\.)boundview\.com$/.test(host);
    // v322: legal/docs pages are served HOST-AWARE. The old static routes gave
    // boundview.com the raw ai.spaincos terms to every non-JS client (crawler brand
    // leak — the brand-split guard was JavaScript-only). boundview hosts get the
    // dedicated .boundview.html pages; every other host gets the raw page.
    const qpage = String((req.url || "").split("?")[1] || "").match(/page=([a-z-]+)/);
    if (qpage) {
      const page = qpage[1];
      // v328 (RESUME-20261123-1630-BND): Spanish pages routed through this function so
      // the boundview host NEVER serves ai.spaincos-branded bytes. Pinned v326 policy
      // (ES on boundview -> English boundview page) is preserved, but enforced with a
      // SERVER-SIDE 307 instead of the JavaScript-only brand-split guard (which left
      // AI titles/canonicals in the pre-JS response on boundview.com/es/*).
      if (page.startsWith("es-")) {
        const rest = page.slice(3);
        const allowedEs = { terms: 1, privacy: 1, docs: 1, help: 1, status: 1, verify: 1, offline: 1 };
        if (!allowedEs[rest]) { res.writeHead(404, headers); res.end("not found"); return; }
        if (isBoundViewHost) {
          res.writeHead(307, { ...headers, Location: "/" + rest, "Content-Type": "text/plain; charset=utf-8" });
          res.end(req.method === "HEAD" ? undefined : "redirect");
          return;
        }
        const baseEs = `${rest}.es.html`;
        const candsEs = [path.join(__dirname, baseEs), path.join(__dirname, "../" + baseEs), path.join(process.cwd(), baseEs), path.join(process.cwd(), "../" + baseEs)];
        const fEs = candsEs.find((c) => { try { return fs.existsSync(c); } catch { return false; } });
        if (!fEs) { res.writeHead(404, headers); res.end("page not bundled"); return; }
        const htmlEs = fs.readFileSync(fEs, "utf8");
        res.writeHead(200, { ...headers, "Content-Type": "text/html; charset=utf-8" });
        res.end(req.method === "HEAD" ? undefined : htmlEs);
        return;
      }
      // v355b: /docs/api (the public API reference) served HOST-AWARE like the other
      // pages — the vercel.json rewrite bypassed this middleware and handed boundview.com
      // the ai.spaincos variant to every non-JS client (warden catch: spain-mentions=6).
      if (page === "docs-api") {
        const baseApi = isBoundViewHost ? "api-docs.boundview.html" : "api-docs.html";
        const candsApi = [path.join(__dirname, baseApi), path.join(__dirname, "../" + baseApi), path.join(process.cwd(), baseApi), path.join(process.cwd(), "../" + baseApi)];
        const fApi = candsApi.find((c) => { try { return fs.existsSync(c); } catch (e) { return false; } });
        if (!fApi) { res.writeHead(404, headers); res.end("page not bundled"); return; }
        const htmlApi = fs.readFileSync(fApi, "utf8");
        res.writeHead(200, { ...headers, "Content-Type": "text/html; charset=utf-8" });
        res.end(req.method === "HEAD" ? undefined : htmlApi);
        return;
      }
      // v406: /verify routed host-aware here (break-suite found 14 spaincos mentions in the
      // raw pre-JS HTML on boundview.com/verify — the JS-only guard never runs for crawlers).
      const allowed = { terms: 1, privacy: 1, docs: 1, help: 1, status: 1, refund: 1, features: 1, compare: 1, changelog: 1, trust: 1, support: 1, quickstart: 1, "billing-guide": 1, verify: 1 };
      if (page === "pricing" && !isBoundViewHost) { res.writeHead(404, headers); res.end("not found"); return; }
      if (page === "pricing") allowed.pricing = 1;
      if (!allowed[page]) { res.writeHead(404, headers); res.end("not found"); return; }
      const base = isBoundViewHost ? `${page}.boundview.html` : `${page}.html`;
      const cands = [path.join(__dirname, base), path.join(__dirname, "../" + base), path.join(process.cwd(), base), path.join(process.cwd(), "../" + base)];
      const f = cands.find((c) => { try { return fs.existsSync(c); } catch { return false; } });
      if (!f) { res.writeHead(404, headers); res.end("page not bundled"); return; }
      const html = fs.readFileSync(f, "utf8");
      res.writeHead(200, { ...headers, "Content-Type": "text/html; charset=utf-8" });
      res.end(req.method === "HEAD" ? undefined : html);
      return;
    }
    // index.html is bundled into the function (vercel.json includeFiles); the exact
    // bundle layout varies by runtime — check the known candidate paths.
    const candidates = [
      path.join(__dirname, "index.html"),
      path.join(__dirname, "../index.html"),
      path.join(process.cwd(), "index.html"),
      path.join(process.cwd(), "../index.html"),
    ];
    let file = candidates.find((c) => { try { return fs.existsSync(c); } catch { return false; } });
    const html = fs.readFileSync(file, "utf8");
    // v290: transform ONLY for boundview hosts — every other host (ai.spaincos.com
    // included, which this same project serves) gets the RAW html. The transform is
    // the BoundView brand kit; applying it to ai.spaincos.com is a brand leak.
    // v351 (U-SEO-06 hardening): non-BoundView hosts get a STATIC crawler-visible
    // noindex in the pre-JS response — the runtime brand.js noindex stays as the
    // safety net, but crawlers that never execute JS now see it too.
    // v357 SERVER-SIDE FAVICON: browsers pin the tab favicon from the FIRST response and
    // cache it aggressively — the runtime swap in brand.js never reaches the tab. The BV
    // host must get the BoundView favicon kit in the served HTML itself (owner incident
    // 2026-11-26: the Spaincos ribbon showed in the boundview.com tab).
    const faviconFix = (h) => h
      .replace(/href="\/favicon\.webp\?v=[0-9]+"/g, 'href="/icons/boundview-favicon-48.webp"')
      .replace(/href="\/favicon\.png"/g, 'href="/icons/boundview-favicon-48.png"')
      .replace(/href="\/icons\/apple-touch-icon\.webp"/g, 'href="/icons/boundview-apple-touch-icon.webp"')
      .replace(/href="\/icons\/apple-touch-icon\.png"/g, 'href="/icons/boundview-apple-touch-icon.png"');
    // v358 (AG-01): non-BoundView hosts get a STATIC auth interstitial before the
    // workspace shell — a crawler-visible auth wall, not just a noindex meta. JS-capable
    // visitors set the ws cookie and land on the sign-in card; JS-less crawlers see
    // only the gate. boundview.com is the public surface and is never gated.
    const cookie = String(req.headers.cookie || "");
    const wsOk = /(?:^|;\s*)ws=1/.test(cookie) || /[?&]ws=1/.test(String(req.url || ""));
    let out;
    if (isBoundViewHost) {
      // v359 (U-SEO-08): crawler-visible prerendered marketing copy on the landing —
      // the SPA shell paints via JS; non-JS clients (and plain crawlers) still get the
      // value prop and the static page set from the raw HTML.
      const seoBlock = `<noscript><div id="seo-prerender"><h2>BoundView — AI research with sources, powered by open-weight models</h2>
<p>Every answer carries its citations. Live answers serve every U.S. state and beyond — no single-market lens. Daily verified activity earns Neurons — earn-only credits that power bonus AI usage (never purchasable, never cash-out).</p>
<ul>
<li><a href="/pricing">Pricing — Core $8/mo, Max $50/mo, Team $20/seat</a></li>
<li><a href="/features">Features — answers with sources, open-weight routing, Neurons, research tooling</a></li>
<li><a href="/compare">Compare BoundView vs ChatGPT, Claude and Perplexity</a></li>
<li><a href="/docs.boundview.html">Documentation</a> · <a href="/help.boundview.html">Help center</a> · <a href="/status">Status</a></li>
<li><a href="/refund">Refund, reversal and dispute policy</a> · <a href="/terms.boundview.html">Terms</a> · <a href="/privacy.boundview.html">Privacy</a></li>
</ul>
<p>Enable JavaScript for the interactive workspace.</p></div></noscript>`;
      out = applyDesign(faviconFix(transformHtml(html))).replace("</body>", seoBlock + "\n</body>");
    } else if (!wsOk) {
      const cands = [
        path.join(__dirname, "auth-interstitial.html"),
        path.join(__dirname, "../auth-interstitial.html"),
        path.join(process.cwd(), "auth-interstitial.html"),
        path.join(process.cwd(), "../auth-interstitial.html"),
      ];
      const fInt = cands.find((c) => { try { return fs.existsSync(c); } catch { return false; } });
      if (fInt) {
        res.writeHead(200, { ...headers, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
        res.end(req.method === "HEAD" ? undefined : fs.readFileSync(fInt, "utf8"));
        return;
      }
      out = html.replace("</title>", '</title>\n<meta name="robots" content="noindex, nofollow">');
    } else {
      out = html.replace("</title>", '</title>\n<meta name="robots" content="noindex, nofollow">');
    }
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : out);
  } catch (e) {
    // never break the site over branding — fall back to a redirect to the raw asset
    res.writeHead(302, { Location: "/index.html" });
    res.end();
  }
};
