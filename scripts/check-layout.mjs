// Layout check: run before pushing any UI change (node scripts/check-layout.mjs).
// Serves the repo, loads the key screens at iPhone width (Retro and Pro, and
// Live) with synthetic data (scripts/layout/fixtures.mjs), and fails on what a
// person spots at a glance and a "does it render" test does not:
//   1. cut off text: a score, name or stat line clipped by an ellipsis or a
//      line clamp (an allowlist below names where a cut is intended)
//   2. rows that should match but do not (a list's rows, the matchup's cells)
//   3. dead space: a cell more than 45% empty from top to bottom
//   4. overlapping text inside a card or cell
//   5. anything wider than the screen (sideways scroll)
// Each failure prints the screen, the check, the element and its text.
// Exit 1 on any failure. Needs Playwright (pre-installed in Claude sessions).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { createRequire } from "node:module";
import * as F from "./layout/fixtures.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const require = createRequire(import.meta.url);
let chromium, devices; try { ({ chromium, devices } = require("playwright")); } catch { console.log("check-layout: Playwright not found, skipped"); process.exit(0); }
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const server = createServer(async (req, res) => {
  try { let p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, ""); if (p.endsWith("/")) p += "index.html"; const body = await readFile(join(ROOT, p)); res.writeHead(200, { "Content-Type": MIME[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;

// Cuts that are intended (a team's full name has its own sheet, a long bowl
// title is not data). Add here only with a reason.
const ALLOW_CUT = [
  ".fxf-tm",          // a fantasy team's name on the final: the team sheet has it in full
  ".bbm-t", ".bbm-k", // a bowl's sponsor title and kickoff on a pick card's header
  ".gv-n",            // a grouped visit's one line preview on Live (the visit opens in full)
  ".vi-s",            // a collapsed visit's two line summary on Live (open shows it all)
];

// The page side of the checks: runs in the browser, returns failures.
function audit(spec) {
  const out = [], seen = new Set();
  const txt = (el) => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
  const label = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`;
  const shown = (el) => { const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none"; };
  const scope = document.querySelector(spec.root) || document.body;
  // 1. Cut off text.
  for (const el of scope.querySelectorAll("*")) {
    if (!shown(el) || spec.allow.some((s) => el.closest(s))) continue;
    const c = getComputedStyle(el), clamp = c.webkitLineClamp && c.webkitLineClamp !== "none";
    const cutX = c.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth; // strict: 1px over already shows an ellipsis ("Oreg…" at 51/50, Dec 30)
    const cutY = clamp && el.scrollHeight > el.clientHeight + 2;
    if ((cutX || cutY) && txt(el)) { const k = `cut|${label(el)}|${txt(el)}`; if (!seen.has(k)) { seen.add(k); out.push({ check: "cut off text", el: label(el), text: txt(el) }); } }
  }
  const span = (cell) => { const cr = cell.getBoundingClientRect(); let top = Infinity, bot = -Infinity; const w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); const pr = n.parentElement.closest("[class]")?.getBoundingClientRect() || n.parentElement.getBoundingClientRect(); for (const r of rg.getClientRects()) { const t0 = Math.max(r.top, pr.top), b0 = Math.min(r.bottom, pr.bottom); if (r.height && b0 > t0) { top = Math.min(top, t0); bot = Math.max(bot, b0); } } } for (const im of cell.querySelectorAll("img, svg, canvas")) { const r = im.getBoundingClientRect(); if (r.height > 4) { top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); } } return Number.isFinite(top) ? bot - top : 0; };
  // 2. Rows that should match.
  for (const sel of spec.uniform || []) {
    for (const list of scope.querySelectorAll(sel.list)) {
      // Rows whose content needs the same height must be the same height;
      // a row may grow only for content it really has (a second stat line).
      const rs = [...list.querySelectorAll(sel.row)].filter(shown), by = new Map();
      for (const r of rs) { const k = Math.round(Math.max(...[...r.children].map(span)) / 6); (by.get(k) || by.set(k, []).get(k)).push(Math.round(r.getBoundingClientRect().height)); }
      for (const hs of by.values()) if (hs.length > 1 && Math.max(...hs) - Math.min(...hs) > 2) out.push({ check: "uneven rows", el: `${sel.list} ${sel.row}`, text: `heights ${[...new Set(hs)].join(", ")}px` });
    }
  }
  // 3. Dead space: the share of a cell's height with no text in it. In a
  // list whose rows must match, a short cell may be as tall as the tallest
  // row's content needs plus its padding, and no taller (over 14px fails:
  // the fantasy final's 74px rows held 56px of content, 18px of slack).
  for (const sel of spec.uniform || []) for (const list of scope.querySelectorAll(sel.list)) {
    const rows = [...list.querySelectorAll(sel.row)].filter(shown); if (!rows.length) continue;
    // Each row against its own content (Dec 27: one tall QB row stretched
    // every row to its height, and the check only looked at the tallest).
    for (const r of rows) { const need = Math.max(...[...r.children].map(span)), h = r.getBoundingClientRect().height;
      if (spec.debug) out.push({ check: "debug", el: sel.list, text: `h ${Math.round(h)} need ${Math.round(need)}` });
      if (h - need > 14) { out.push({ check: "dead space", el: `${sel.list} ${sel.row}`, text: `a row ${Math.round(h)}px for ${Math.round(need)}px of content` }); break; } }
  }
  // Taps land: a control's center must be the control, not something over it
  // or a parent that swallows taps (Dec 30: the leaderboard's sort headers
  // sat in a row set to ignore taps, so none of them sorted).
  for (const sel of spec.taps || []) for (const el of document.querySelectorAll(sel)) {
    if (!shown(el)) continue; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!(top === el || el.contains(top))) { out.push({ check: "tap does not reach it", el: label(el), text: `${txt(el)} (covered by ${top ? label(top) : "nothing"})` }); break; }
  }
  // Headers stay on one line (Dec 29: the PTS sort arrow wrapped under its
  // label and pushed it up into the clip).
  for (const sel of spec.oneLine || []) for (const el of scope.querySelectorAll(sel)) {
    if (!shown(el)) continue;
    // Count the text's lines: rects of its text whose tops sit a line apart.
    const fs = parseFloat(getComputedStyle(el).fontSize) || 12, tops = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1) tops.push(r.top + r.height / 2); }
    const lines = tops.sort((x, y) => x - y).reduce((a, t) => (a.length && t - a[a.length - 1] < fs * 0.8 ? a : [...a, t]), []);
    if (lines.length > 1) { out.push({ check: "wrapped onto two lines", el: label(el), text: txt(el) }); break; }
  }
  // Alignment: inside each box, elements that must share an edge (Dec 29:
  // the points pill sat 10px in from the score's right edge on lock games).
  for (const al of spec.align || []) for (const box of scope.querySelectorAll(al.in)) {
    const a = box.querySelector(al.a), b = box.querySelector(al.b); if (!a || !b || !shown(a) || !shown(b)) continue;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), d = Math.abs(ra[al.edge] - rb[al.edge]);
    if (d > (al.tol ?? 2)) { out.push({ check: "not aligned", el: `${al.in}: ${al.a} vs ${al.b}`, text: `${al.edge} edges ${Math.round(d)}px apart` }); break; }
  }
  // Spill: a logo, pill or text inside a cell that runs past the cell's edge
  // or over a neighbor in it (Dec 29: All Picks on a 10-game week, logos
  // over pills; a test with 5 games and no logos had passed it).
  for (const sel of spec.fit || []) for (const cell of scope.querySelectorAll(sel)) {
    if (!shown(cell)) continue; const cr = cell.getBoundingClientRect(), kids = [...cell.querySelectorAll("img, span, em, b, i, strong")].filter((k) => shown(k) && !k.querySelector("img, span, em, b, i, strong"));
    const bad = kids.find((k) => { const r = k.getBoundingClientRect(); return r.left < cr.left - 2 || r.right > cr.right + 2 || (sel.includes("rank-hd") && (r.top < cr.top - 2 || r.bottom > cr.bottom + 2)); });
    if (bad) { out.push({ check: "spills out of its cell", el: `${sel} ${label(bad)}`, text: txt(cell) || (bad.tagName === "IMG" ? "logo" : "") }); break; }
    const ov = kids.find((a, i) => kids.slice(i + 1).some((b2) => { if (a.contains(b2) || b2.contains(a)) return false; const r1 = a.getBoundingClientRect(), r2 = b2.getBoundingClientRect(), w = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left), h = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top); return w > 3 && h > 3 && !/absolute/.test(getComputedStyle(a).position) && !/absolute/.test(getComputedStyle(b2).position); }));
    if (ov) { out.push({ check: "overlap in a cell", el: `${sel} ${label(ov)}`, text: txt(cell) || "logo" }); break; }
  }
  for (const sel of spec.cells || []) {
    for (const cell of scope.querySelectorAll(sel)) {
      if (!shown(cell) || (spec.uniform || []).some((u) => cell.closest(u.list))) continue;
      const cr = cell.getBoundingClientRect(); let top = Infinity, bot = -Infinity;
      const w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (r.height) { top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); } } }
      // Logos and icons are content too.
      for (const im of cell.querySelectorAll("img, svg, canvas")) { const r = im.getBoundingClientRect(); if (r.height > 4) { top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); } }
      if (!Number.isFinite(top)) continue;
      const empty = 1 - (bot - top) / cr.height;
      if (cr.height > 40 && empty > 0.45) out.push({ check: "dead space", el: label(cell), text: `${Math.round(empty * 100)}% empty (${Math.round(cr.height)}px tall): ${txt(cell)}` });
    }
  }
  // 4. Overlapping text inside a card or cell.
  for (const sel of spec.cells || []) {
    for (const cell of scope.querySelectorAll(sel)) {
      const boxes = []; const w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); const pr = n.parentElement.getBoundingClientRect(); for (const r0 of rg.getClientRects()) { const r = { left: Math.max(r0.left, pr.left), right: Math.min(r0.right, pr.right), top: Math.max(r0.top, pr.top), bottom: Math.min(r0.bottom, pr.bottom) }; if (r.right - r.left > 2 && r.bottom - r.top > 2) boxes.push([r, n.textContent.trim()]); } }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, ta] = boxes[i], [b, tb] = boxes[j]; if (ta === tb) continue; /* a shine or glow layer repeats its text on purpose */ const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 3 && oy > 3) { out.push({ check: "overlapping text", el: label(cell), text: `"${ta.slice(0, 20)}" over "${tb.slice(0, 20)}"` }); i = boxes.length; break; } }
    }
  }
  // 5. Sideways scroll.
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push({ check: "wider than the screen", el: "page", text: `${document.documentElement.scrollWidth}px on a ${innerWidth}px screen` });
  return out;
}

async function mockApp(page) {
  // Playwright tries the newest route first: the catch all goes in first.
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.route(/wikimedia|googleapis|gstatic/, (r) => r.fulfill({ status: 204, body: "" }));
  // Team logos drawn in real logo shapes (wide, tall, square), so a layout
  // is judged with logos in it, not empty boxes or text fallbacks.
  const SH = [[120, 60], [60, 120], [100, 100], [140, 50], [90, 110]]; let lgN = 0;
  await page.route(/espncdn\.com/, (r) => { const [w, h] = SH[lgN++ % SH.length]; r.fulfill({ contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="6" fill="#b22"/></svg>` }); });
  // A bowl logo, wide on purpose (real ones run 3:1): the scorebug's slot must hold it.
  await page.route(/upload\.wikimedia\.org\/layout-bowl/, (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" rx="6" fill="#c8102e"/></svg>' }));
  await page.route(/site\.api\.espn\.com.*nfl\/scoreboard|nfl-scoreboard/, (r) => r.fulfill({ json: F.NFL_BOARD }));
  await page.route(/workers\.dev/, (r) => {
    const u = r.request().url();
    if (/nfl-scoreboard/.test(u)) return r.fulfill({ json: F.NFL_BOARD });
    if (/\/fantasy\b/.test(u)) return r.fulfill({ json: F.FANTASY });
    if (/bb\/config/.test(u)) return r.fulfill({ json: F.CONFIG });
    if (/bb\/games/.test(u)) return r.fulfill({ json: { games: F.GAMES } });
    if (/bb\/standings/.test(u)) return r.fulfill({ json: F.STANDINGS });
    if (/bb\/allpicks/.test(u)) return r.fulfill({ json: F.ALLPICKS });
    if (/bb\/picks\/me/.test(u)) return r.fulfill({ json: F.MY_ENTRY });
    if (/\/presence\?/.test(u)) return r.fulfill({ json: F.presence() });
    if (/\/bowl-logo\?/.test(u)) return r.fulfill({ json: { url: "https://upload.wikimedia.org/layout-bowl.svg", title: "Bowl" } });
    return r.fulfill({ json: {} });
  });
}
// The app jumps to Scores in its first seconds when a game is live: tap,
// and tap again until the screen asked for stays.
const nav = async (page, name, must) => { for (let i = 0; i < 4; i++) { await page.evaluate((n) => [...document.querySelectorAll(".bottom-nav button, nav button")].find((b) => new RegExp(n, "i").test(b.innerText))?.click(), name); await page.waitForTimeout(1800); if (!must || await page.$(must)) return; } };

const SCREENS = [
  { name: "Fantasy final", app: true, go: async (p) => { await nav(p, "Fantasy", ".fxf-mu .fx-mc"); }, root: ".po.fxf", must: ".fxf-mu .fx-mc",
    uniform: [{ list: ".fxf-mu .fx-mir", row: ".fx-mr" }], cells: [".fxf-mu .fx-mc", ".fxf-side"] },
  { name: "Bowl Blitz scores", app: true, go: async (p) => { await nav(p, "Scores", "#bbx .scorebug"); }, root: "#bbx", must: "#bbx .scorebug",
    uniform: [{ list: "#bbx .rankings-list", row: ".ranking-row:not(.rank-hd):not(.bb-out)" }], cells: ["#bbx .scorebug", "#bbx .ranking-row:not(.rank-hd)"],
    align: [{ in: "#bbx .scorebug", a: ".bug-head .stake", b: ".bug-row:last-child .bug-score", edge: "right" }, { in: "#bbx .scorebug", a: ".bug-row:first-child .bug-score", b: ".bug-row:last-child .bug-score", edge: "right" }],
    fit: ["#bbx .scorebug .bug-head"], oneLine: ["#bbx .rank-hd .lb-sort", "#bbx .rank-hd .rank-wp b", "#bbx .lb-head .section-heading", "#bbx .bbtb-g", "#bbx .bbtb-r"], taps: ["#bbx [data-bbsort]", "#bbx [data-bbwhatif]", "#bbx [data-bbswin]"] },
  { name: "Bowl Blitz picks", app: true, go: async (p) => { await nav(p, "Picks", "#bbx .game-card"); }, root: "#bbx", must: "#bbx .game-card",
    cells: ["#bbx .game-card .hz-tm", "#bbx .tiebreaker-card"] },
  // What If on a W1 tie at the top (Curt and Nissan at 14) that the final W1 tiebreaker settles.
  { name: "Bowl Blitz What If", app: true, go: async (p) => { await nav(p, "Scores", "#bbx [data-bbwhatif]"); await p.click("#bbx [data-bbwhatif]"); await p.waitForTimeout(800); }, root: "#bbx-sh", must: "#bbx-sh .bbw-st",
    uniform: [{ list: "#bbx-sh .bbw-st", row: "li" }], cells: ["#bbx-sh .bbw-st li", "#bbx-sh .bbw-ob button"] },
  { name: "Bowl Blitz What If overall", app: true, go: async (p) => { await nav(p, "Scores", "#bbx [data-bbwhatif]"); await p.click("#bbx [data-bbwhatif]"); await p.waitForTimeout(600); await p.click('#bbx-sh [data-wirace="ALL"]'); await p.waitForTimeout(600); }, root: "#bbx-sh", must: "#bbx-sh .bbw-st",
    uniform: [{ list: "#bbx-sh .bbw-st", row: "li" }], cells: ["#bbx-sh .bbw-st li"] },
  // All Picks on a full week (10 games, CFP tags, a lock), logos drawn.
  { name: "Bowl Blitz all picks", app: true, go: async (p) => { await nav(p, "Scores", "#bbx .all-picks-toggle"); await p.evaluate(() => [...document.querySelectorAll("#bbx .all-picks-toggle")].find((b) => /ALL PICKS/i.test(b.textContent))?.click()); await p.waitForTimeout(800); }, root: "#bbx .bb-apw", must: "#bbx .bb-apt td.pick-cell",
    fit: ["#bbx .bb-apt td.pick-cell", "#bbx .bb-apt th"], taps: ["#bbx [data-bbapsort]", "#bbx .bb-apt td.pick-cell", "#bbx .bb-apt td.ap-tbc"] },
  // The Pot's breakdown: every number column under its header.
  { name: "Bowl Blitz pot", app: true, go: async (p) => { await nav(p, "Scores", "#payouts-toggle"); await p.evaluate(() => { const t = document.getElementById("payouts-toggle"); if (t && t.getAttribute("aria-expanded") !== "true") t.click(); }); await p.waitForTimeout(800); }, root: "#bbx .pot-bb", must: "#bbx .bbp-t .pot-row",
    align: [3, 4, 5, 6, 7].map((n) => ({ in: "#bbx .bbp-t", a: `.pot-row.head > :nth-child(${n})`, b: `.pot-row:not(.head) > :nth-child(${n})`, edge: "right" })), taps: ["#bbx [data-bbpsort]", "#bbx .bbp-t .pot-name"] },
  // The pick sheet: a week that has kicked off (W1 here), picks of every kind.
  { name: "Bowl Blitz pick sheet", app: true, go: async (p) => { await nav(p, "Picks", "#bbx [data-bbwin]"); await p.click('#bbx [data-bbwin="W1"]'); await p.waitForTimeout(800); }, root: "#bbx .ps", must: "#bbx .ps-r",
    fit: ["#bbx .ps-r"], oneLine: ["#bbx .ps-pk b", "#bbx .ps-st", "#bbx .ps-h span", "#bbx .ps-by"], uniform: [{ list: "#bbx .ps", row: ".ps-r" }], align: [{ in: "#bbx .ps", a: ".ps-r:first-of-type .ps-pts", b: ".ps-r:last-of-type .ps-pts", edge: "right" }, { in: "#bbx .ps", a: ".ps-r:first-of-type .ps-pts", b: ".ps-r:last-of-type .ps-pts", edge: "left" }, { in: "#bbx .ps", a: ".ps-r:first-of-type .ps-vs", b: ".ps-r:last-of-type .ps-vs", edge: "left" }, { in: "#bbx .ps", a: ".ps-r:first-of-type .ps-st", b: ".ps-r:last-of-type .ps-st", edge: "right" }] },
  { name: "Live visits", app: false, url: "/live/", go: async (p) => { await p.waitForTimeout(3000); }, root: ".feed", must: ".feed .sess",
    cells: [".sess .sh", ".di-r"] },
];

const fails = [];
const browser = await chromium.launch();
for (const sc of SCREENS) {
  for (const theme of sc.app ? ["retro", "pro"] : ["live"]) {
    // No service worker: it fetches logos itself, past the routes, so half came back broken.
    const ctx = await browser.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1, serviceWorkers: "block" });
    await ctx.addInitScript(({ theme, app }) => {
      try { if (app) { localStorage.setItem("brochiefs_me_v1", "Dewitt"); localStorage.setItem("bb_rules_seen", "1"); localStorage.setItem("brochiefs_theme_v1", theme === "pro" ? "pro" : "retro"); } else { sessionStorage.setItem("brochiefs_live_key", "x"); } } catch {}
    }, { theme, app: sc.app });
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", (e) => errs.push(e.message));
    await mockApp(page);
    await page.goto(BASE + (sc.url || "/"), { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    if (sc.app) await page.evaluate((t) => document.documentElement.classList.toggle("pro", t === "pro"), theme);
    await sc.go(page);
    try { await page.waitForSelector(sc.must || sc.root, { timeout: 8000 }); } catch {}
    // Animations finished, not disabled, so the check sees what a phone sees.
    await page.waitForTimeout(800);
    // Fonts first: measured before the pixel font arrived, text was narrower
    // than on a phone and cut names passed (Dec 30, the pick sheet).
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 300))));
    const got = await page.evaluate(audit, { root: sc.root, allow: ALLOW_CUT, uniform: sc.uniform, cells: sc.cells, fit: sc.fit, align: sc.align, oneLine: sc.oneLine, taps: sc.taps, debug: !!process.env.LAYOUT_DEBUG });
    if (!(await page.$(sc.must || sc.root))) { got.push({ check: "screen did not render", el: sc.must || sc.root, text: "the check needs its content on screen" }); if (process.env.LAYOUT_SHOTS) await page.screenshot({ path: `${process.env.LAYOUT_SHOTS}/${sc.name.replace(/\W+/g, "-")}-${theme}.png` }); }
    // LAYOUT_ALL=dir saves every screen, for the written critique.
    if (process.env.LAYOUT_ALL) await page.screenshot({ path: `${process.env.LAYOUT_ALL}/${sc.name.replace(/\W+/g, "-")}-${theme}.png`, fullPage: true });
    for (const e of errs) got.push({ check: "page error", el: "", text: e.slice(0, 80) });
    for (const f of got) fails.push({ screen: `${sc.name}${theme !== "live" ? ` (${theme})` : ""}`, ...f });
    await ctx.close();
  }
}
await browser.close(); server.close();
if (!fails.length) { console.log(`Layout check OK (${SCREENS.length} screens at 390px)`); process.exit(0); }
for (const f of fails) console.log(`✗ ${f.screen} · ${f.check} · ${f.el}${f.text ? ` · ${f.text}` : ""}`);
console.log(`\n${fails.length} layout problem${fails.length === 1 ? "" : "s"}. Fix them, or add an intended cut to ALLOW_CUT with a reason.`);
process.exit(1);
