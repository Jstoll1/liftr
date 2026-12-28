// Grid card: the week's starting grid as a shareable picture, on the conference championships
// art: each manager's name on a panel, picks and tiebreaker below, and a
// green, yellow or red pixel flag for full, partial or nothing in.
// Opens by tapping the four nav buttons left to right within a few seconds.
// Exports a PNG through the share sheet, or shows it for a long press.
(() => {
  const NAV = ["nav-picks-btn", "nav-scoreboard-btn", "nav-history-btn", "nav-trivia-btn"];
  let taps = [];
  document.getElementById("bottom-nav")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-btn");
    if (!btn) return;
    const now = Date.now();
    taps = taps.filter((t) => now - t.at < 5000);
    taps.push({ id: btn.id, at: now });
    const ids = taps.slice(-4).map((t) => t.id);
    if (ids.length === 4 && ids.every((id, i) => id === NAV[i])) { taps = []; openGridCard(); }
  });

  // 24x10 car, side view, nose to the right. Letters map to colors:
  // B body (manager color), D dark body, W wheel, H helmet, . empty.
  const CAR = [
    "........................",
    "..........DD............",
    "........BBHHBB..........",
    "....BBBBBBBBBBBBBBB.....",
    "DBBBBBBBBBBBBBBBBBBBBBD.",
    "DBBBBBBBBBBBBBBBBBBBBBBB",
    ".DDBBBBBBBBBBBBBBBBBBDDD",
    "..WWWW..........WWWW....",
    "..WWWW..........WWWW....",
    "...WW............WW.....",
  ];
  // 12x10 flag on a pole. P pole, F flag color, C checker (green flag only).
  const FLAG = [
    "P...........",
    "PFFFFFFFFFF.",
    "PFCFCFCFCFF.",
    "PFFCFCFCFCF.",
    "PFCFCFCFCFF.",
    "PFFCFCFCFCF.",
    "PFFFFFFFFFF.",
    "P...........",
    "P...........",
    "P...........",
  ];
  const px_ = (ctx, map, x, y, s, colors) => {
    map.forEach((row, j) => [...row].forEach((ch, i) => { const c = colors[ch]; if (c) { ctx.fillStyle = c; ctx.fillRect(x + i * s, y + j * s, s, s); } }));
  };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

  // Panel geometry on the background picture (1024x1536): five rows in two
  // columns, measured from the art. Everything drawn is relative to a
  // panel's name-bar corner.
  const PANELS = [[265, 410], [263, 614], [259, 825], [256, 1047], [251, 1276], [697, 410], [705, 614], [715, 825], [724, 1047], [737, 1277]]; // measured from the art
  // Rodeo art (week 14 on). The pool hall art before it was
  // assets/grid-bg-pool-v1.webp, with bars at the old coordinates in git.
  const BG = "assets/grid-bg-confchamp-v1.webp"; // was grid-bg-rodeo-v1.webp
  let bgImg = null;
  const loadBg = () => new Promise((res) => { if (bgImg) return res(bgImg); const im = new Image(); im.onload = () => { bgImg = im; res(im); }; im.onerror = () => res(null); im.src = BG; });
  const SMALL_FLAG = ["FFFFFFFF", "FFFFFFFF", "FFFFFFFF", "FFFFFFFF", "FFFFFFFF", "FFFFFFFF", "P.......", "P.......", "P......."];

  // The art's panels drift a few pixels off a true grid, so each one's
  // name-bar corner is found from the pixels near where it should be: the
  // first strongly colored pixel scanning in from the left, then up.
  const sat = (p) => Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]);
  const bright = (p) => sat(p) > 100 && Math.max(p[0], p[1], p[2]) > 140;
  function findPanel(ctx, ex, ey) {
    // Top-left corner of the name bar: bright here, bright to the right and
    // below, dark to the left and above. Raster scan a window around the
    // expected spot, so a panel drawn a little off still lands.
    const x0 = ex - 20, y0 = ey - 34, w = 90, hgt = 70;
    const img = ctx.getImageData(x0, y0, w, hgt).data;
    const at = (x, y) => { const k = ((y - y0) * w + (x - x0)) * 4; return img.slice(k, k + 3); };
    const ok = (x, y) => x >= x0 + 4 && y >= y0 + 4 && x < x0 + w - 6 && y < y0 + hgt - 6 && bright(at(x, y)) && bright(at(x + 5, y)) && bright(at(x, y + 5)) && bright(at(x + 5, y + 5)) && !bright(at(x - 4, y)) && !bright(at(x, y - 4));
    let x = ex, y = ey, found = false;
    for (let yy = y0 + 4; yy < y0 + hgt - 6 && !found; yy++) for (let xx = x0 + 4; xx < x0 + w - 6; xx++) if (ok(xx, yy)) { x = xx; y = yy; found = true; break; }
    const p = ctx.getImageData(x + 8, y + 18, 1, 1).data;
    return [x, y, `rgb(${p[0]},${p[1]},${p[2]})`];
  }

  window.openGridCard = (...a) => openGridCard(...a);
  // Bowl Blitz "who's in" card (Jake, Dec 28): the New Year's Eve art, one
  // panel per member in standings order (the leader in the big top panel),
  // each with their place, name, picks for the open week (a cell a game),
  // tiebreaker, lock, points and a flag: green all in, yellow started, red
  // nothing. Counts only, never a team. Everything is painted over the art's
  // own placeholders, measured on the 1199x1312 art; each cover repeats the
  // art's column just beside it, so gloss and gradients carry through.
  const BB_BG = "assets/grid-bg-bb-nye-v1.webp"; let bbImg = null;
  // Per panel: badge [cx, cy, w, h], pill [x0, x1, cy, h], cnt [right, cy],
  // box [x0, x1, y0, y1], tb [x0, cy], flag [x0, x1, y0, y1], lock and pts [cx, cy, w, h].
  const SLOTS = [
    { big: 1, badge: [185, 328, 74, 88], pill: [660, 812, 288, 38], cnt: [936, 340], box: [679, 961, 361, 392], tb: [846, 422], flag: [914, 964, 401, 444], lock: [1052, 314, 92, 28], pts: [1054, 416, 84, 52] },
    { badge: [54, 546, 40, 52], pill: [312, 410, 550, 30], cnt: [486, 598], box: [310, 490, 618, 644], tb: [415, 672], flag: [450, 488, 655, 692], lock: [548, 588, 66, 24], pts: [546, 669, 60, 40] },
    { badge: [646, 546, 40, 52], pill: [902, 1002, 550, 30], cnt: [1083, 598], box: [905, 1087, 618, 644], tb: [1014, 672], flag: [1050, 1086, 655, 692], lock: [1142, 588, 66, 24], pts: [1142, 670, 60, 40] },
    { badge: [52, 782, 40, 52], pill: [308, 402, 788, 30], cnt: [486, 835], box: [312, 490, 853, 879], tb: [418, 907], flag: [454, 488, 890, 928], lock: [542, 822, 66, 24], pts: [546, 909, 60, 40] },
    { badge: [646, 782, 40, 52], pill: [902, 1002, 788, 30], cnt: [1083, 835], box: [905, 1087, 853, 879], tb: [1014, 907], flag: [1050, 1086, 890, 928], lock: [1142, 822, 66, 24], pts: [1142, 909, 60, 40] },
    { badge: [52, 1022, 40, 52], pill: [312, 404, 1030, 30], cnt: [490, 1078], box: [310, 492, 1097, 1123], tb: [415, 1148], flag: [454, 490, 1134, 1171], lock: [550, 1065, 66, 24], pts: [546, 1152, 60, 40] },
    { badge: [646, 1024, 40, 52], pill: [894, 988, 1030, 30], cnt: [1085, 1078], box: [904, 1088, 1097, 1123], tb: [1014, 1148], flag: [1052, 1088, 1134, 1171], lock: [1150, 1065, 66, 24], pts: [1148, 1152, 60, 40] },
  ];
  async function openBowlGrid() {
    const d = typeof window.bbShareData === "function" ? await window.bbShareData().catch(() => null) : null; if (!d?.rows?.length) { alert("Bowl Blitz data did not load. Try again in a moment."); return; }
    const bg = await new Promise((res) => { if (bbImg) return res(bbImg); const im = new Image(); im.onload = () => { bbImg = im; res(im); }; im.onerror = () => res(null); im.src = BB_BG; });
    if (!bg) { alert("The card art did not load. Try again in a moment."); return; }
    const W = 1199, H = 1312, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    x.drawImage(bg, 0, 0, W, H);
    const dbg = !!window.__gridDebug;
    // Cover [x0..x1] x [y0..y1]: each row blends from the art just left of
    // the box to the art just right of it, so a pill's gloss or the night
    // sky runs straight through with no patch showing.
    const px = x.getImageData(0, 0, W, H).data, at = (X, Y) => { const o = (Math.round(Y) * W + Math.round(X)) * 4; return [px[o], px[o + 1], px[o + 2]]; };
    const cover = (x0, x1, y0, y1) => { x0 = Math.round(x0); x1 = Math.round(x1); y0 = Math.round(y0); y1 = Math.round(y1); const w = x1 - x0, h = y1 - y0; if (w < 1 || h < 1) return; const im = x.createImageData(w, h);
      for (let j = 0; j < h; j++) { const avg = (X) => [0, 1, 2].map((q) => (at(X, y0 + j)[q] + at(X, Math.max(0, y0 + j - 1))[q] + at(X, Math.min(H - 1, y0 + j + 1))[q]) / 3), Lc = avg(x0 - 2), Rc = avg(x1 + 1);
        for (let i = 0; i < w; i++) { const t = w > 1 ? i / (w - 1) : 0, o = (j * w + i) * 4; im.data[o] = Lc[0] + (Rc[0] - Lc[0]) * t; im.data[o + 1] = Lc[1] + (Rc[1] - Lc[1]) * t; im.data[o + 2] = Lc[2] + (Rc[2] - Lc[2]) * t; im.data[o + 3] = 255; } }
      x.putImageData(im, x0, y0); if (dbg) { x.strokeStyle = "#0ff"; x.lineWidth = 1; x.strokeRect(x0, y0, w, h); } };
    const shownN = (m) => (typeof NAME_SHOWN !== "undefined" && NAME_SHOWN[m]) || m;
    const GO = "#39ff88", WARN = "#ffe45e", NO = "#ff2d48";
    const font = (f, style = "900") => `${style} ${f}px "Chakra Petch", system-ui, sans-serif`;
    const fit = (t, max, f0, style) => { let f = f0; do { x.font = font(f, style); } while (x.measureText(t).width > max && --f > 11); };
    const slant = (t, cx, cy, f, fill, stroke, align = "center", max = 999) => { x.save(); x.translate(cx, cy); x.transform(1, 0, -0.17, 1, 0, 0); fit(t, max, f, "italic 900"); x.textAlign = align; x.textBaseline = "middle"; if (stroke) { x.lineJoin = "round"; x.lineWidth = Math.max(3, f / 9); x.strokeStyle = stroke; x.strokeText(t, 0, 0); } x.fillStyle = fill; x.fillText(t, 0, 0); x.restore(); };
    const gold = (y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#fff4c2"); g.addColorStop(0.55, "#ffcf4a"); g.addColorStop(1, "#d48a10"); return g; };
    d.rows.slice(0, SLOTS.length).forEach((r, i) => {
      const k = SLOTS[i], big = !!k.big, col = r.st === "go" ? GO : r.st === "warn" ? WARN : NO;
      // Place, over the art's number.
      { const [cx, cy, w, h] = k.badge, ART = ["1", "2", "3", "4", "5", "7", "8"]; if (`${r.tied ? "T" : ""}${r.place}` !== ART[i]) { if (big) { const X0 = 127, X1 = 235, Y0 = 281, Y1 = 383, cc = 20; x.beginPath(); x.moveTo(X0 + cc, Y0); x.lineTo(X1 - cc, Y0); x.lineTo(X1, Y0 + cc); x.lineTo(X1, Y1 - cc); x.lineTo(X1 - cc, Y1); x.lineTo(X0 + cc, Y1); x.lineTo(X0, Y1 - cc); x.lineTo(X0, Y0 + cc); x.closePath(); const gg = x.createLinearGradient(0, Y0, 0, Y1); gg.addColorStop(0, "#2a2418"); gg.addColorStop(1, "#0d0b08"); x.fillStyle = gg; x.fill(); x.strokeStyle = "#ffcf4a"; x.lineWidth = 4; x.stroke(); } else cover(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2); const pl = `${r.tied ? "T" : ""}${r.place}`; x.save(); x.translate(cx, cy + 2); x.transform(1, 0, -0.16, 1, 0, 0); fit(pl, w + 4, big ? 80 : 50, "italic 900"); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = big ? 8 : 6; x.strokeStyle = "#2a1500"; x.strokeText(pl, 0, 0); x.fillStyle = gold(-h / 2, h / 2); x.fillText(pl, 0, 0); x.restore(); } }
      // Name, over USER N.
      { const [x0, x1, cy, h] = k.pill; cover(x0, x1, cy - h / 2, cy + h / 2); slant(shownN(r.m).toUpperCase(), x0 + 3, cy + 1, big ? 40 : 28, "#fff", "rgba(0,0,0,.45)", "left", x1 - x0 - 8); }
      // Picks for the open week.
      { const [rx, cy] = k.cnt, w = big ? 84 : 66, h = big ? 26 : 22; cover(rx - w, rx + 4, cy - h / 2, cy + h / 2); x.font = font(big ? 26 : 21, "700"); x.textAlign = "right"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText(`${r.picked} / ${r.of}`, rx, cy + 1); }
      // A cell per game, filled in the flag's color once picked.
      { const [b0, b1, t0, t1] = k.box; cover(b0 - 3, b1 + 3, t0 - 3, t1 + 3); const n = Math.max(1, r.of), gap = big ? 6 : 4, cw = (b1 - b0 - gap * (n - 1)) / n;
        for (let j = 0; j < n; j++) { const X = b0 + j * (cw + gap); x.fillStyle = j < r.picked ? col : "rgba(150,156,200,.75)"; x.fillRect(X, t0, cw, t1 - t0); x.fillStyle = "rgba(255,255,255,.28)"; x.fillRect(X, t0, cw, 3); x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 1.5; x.strokeRect(X + 0.75, t0 + 0.75, cw - 1.5, t1 - t0 - 1.5); } }
      // No flag (Jake, Dec 28): the art's flag box is cleared first, and the
      // tiebreaker gets its room.
      { const [f0, f1, g0, g1] = k.flag; cover(f0 - 7, f1 + 7, g0 - 6, g1 + 6); }
      // Tiebreaker set or not, where the art says --:--.
      { const [x0, cy] = k.tb, x1 = k.flag[0] - 6, h = big ? 26 : 22; cover(x0 - 4, x1, cy - h / 2, cy + h / 2); x.font = font(big ? 22 : 16, "900"); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = r.tb ? GO : NO; x.textAlign = "left"; x.fillText(r.tb ? "SET" : "NOT SET", x0 + 2, cy + 1); }
      // Lock: in or not (never which game), in a week with locks.
      { const [cx, cy, w, h] = k.lock; cover(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2); slant(!r.needLock ? "N/A" : r.lock ? "SET" : "--", cx, cy + 1, big ? 26 : 20, !r.needLock ? "#cfd3e6" : r.lock ? GO : "#fff", null); }
      // Points now.
      { const [cx, cy, w, h] = k.pts; cover(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2); slant(String(r.pts), cx, cy + 1, big ? 44 : 32, "#fff", "rgba(0,0,0,.5)", "center", w - 4); }
    });
    // Where the week stands, along the bottom.
    const ready = d.rows.filter((r) => r.st === "go").length, ms = d.firstKick ? Math.max(0, d.firstKick - Date.now()) : 0, dd = Math.floor(ms / 86400000), hh = Math.floor((ms % 86400000) / 3600000), mm = Math.floor((ms % 3600000) / 60000);
    const sub = `${d.w.id} ${String(d.w.name || "").toUpperCase()} · ${ms ? `LOCKS IN ${dd ? `${dd}D ${hh}H` : hh ? `${hh}H ${mm}M` : `${mm}M`}` : "LOCKED"} · ${ready}/${Math.min(d.rows.length, SLOTS.length)} ALL IN`;
    x.font = "700 16px 'Press Start 2P', monospace"; x.textAlign = "center"; x.textBaseline = "middle"; const sw = x.measureText(sub).width + 34, PY = 1252;
    x.fillStyle = "rgba(10,6,24,.92)"; x.beginPath(); x.roundRect(W / 2 - sw / 2, PY, sw, 34, 8); x.fill(); x.strokeStyle = "#ffd21f"; x.lineWidth = 2; x.stroke(); x.fillStyle = "#ffe45e"; x.fillText(sub, W / 2, PY + 18);
    return showCard(c);
  }
  async function openGridCard() {
    try { window.noteUse?.("grid-card"); } catch {}
    // Bowl Blitz never shows the weekly pick'em card: wait for its data helper.
    if (window.BLITZ_MODE || typeof window.bbShareData === "function") { if (typeof window.bbShareData !== "function" && window.BB_SRC && !document.querySelector(`script[src="${window.BB_SRC}"]`)) { const sc = document.createElement("script"); sc.src = window.BB_SRC; document.head.appendChild(sc); }
      for (let i = 0; i < 80 && typeof window.bbShareData !== "function"; i++) await new Promise((r) => setTimeout(r, 100)); return openBowlGrid(); }
    const picks = (typeof fetchAllPicks === "function" ? await fetchAllPicks() : null) || lastGoodCloudPicks || {};
    // Trophies: one per sealed week won this season, and who took last week.
    if (typeof loadWeekSummaries === "function" && !Object.keys(weekSummaries || {}).length) { try { await loadWeekSummaries(); } catch {} }
    const sealedWeeks = Object.entries(weekSummaries || {}).filter(([, v]) => v && v.complete).map(([k, v]) => ({ week: Number(k), winners: v.winners || [] })).sort((a, b) => a.week - b.week);
    const wins = {};
    for (const w of sealedWeeks) for (const n of w.winners) wins[n] = (wins[n] || 0) + 1;
    const lastWeek = sealedWeeks.filter((w) => w.week < currentWeek).pop();
    const lastWinners = new Set(lastWeek ? lastWeek.winners : []);
    const total = GAMES.length;
    const lockAt = weekLockTime() ?? Math.min(...GAMES.map((g) => new Date(g.kickoff).getTime()));
    const ms = Math.max(0, lockAt - Date.now());
    const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000);
    const left = ms <= 0 ? "FIGHT!" : `FIGHT IN ${d ? `${d}D ${h}H` : h ? `${h}H ${m}M` : `${m}M`}`;
    const rows = MANAGERS.map((name) => {
      const st = picks[name] || { picks: {} };
      const n = GAMES.filter((g) => st.picks?.[g.id]).length;
      const tb = String(st.tiebreaker ?? "").trim();
      return { name, n, tb, wins: wins[name] || 0, last: lastWinners.has(name), state: n === total && tb ? "go" : n === 0 && !tb ? "none" : "warn" };
    }).sort((a, b) => (b.n + (b.tb ? 1 : 0)) - (a.n + (a.tb ? 1 : 0)) || a.name.localeCompare(b.name));
    const ready = rows.filter((r) => r.state === "go").length;

    const bg = await loadBg();
    const W = 1024, H = 1536;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = "#0a0014"; ctx.fillRect(0, 0, W, H); }
    // Name-bar top-left corners and widths on the $100 race-grid art
    // (1024x1536), left column then right. Every other part of a panel sits
    // at a fixed offset from its name bar (measured from panel 1).
    // Measured on the rodeo art: the red USER bars, users 1 to 5 down the
    // left, 6 to 10 down the right (each bar's top-left corner and width).
    // Conference championships art. Rodeo art was BARS [[270,267,225],...,[782,1186,228]]
    // with O { nameH 42, cntY 66, cntR 215, cellX 27, cellY 86, cellW 131, cellH 26, tbX 123, tbY 140, flagX 168, flagY 88, flagW 60, flagH 63 }.
    const BARS = [[272, 262, 225], [272, 512, 225], [278, 762, 220], [274, 1011, 222], [278, 1251, 218], [794, 262, 210], [794, 512, 210], [796, 762, 208], [792, 1011, 210], [794, 1251, 210]];
    const O = { nameH: 42, nameW: 150, cntY: 64, cntR: 221, cellX: 32, cellY: 86, cellW: 190, cellH: 26, tbX: 132, tbY: 137, flagX: 172, flagY: 122, flagW: 52, flagH: 50 };
    // The week and the ready count ride in one plate under the title.
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const sub = `${WEEK_LABEL.toUpperCase()} · ${left} · ${ready}/${rows.length} READY`;
    ctx.font = "700 15px 'Press Start 2P', monospace";
    const sw = ctx.measureText(sub).width + 30;
    // In the gap between the $100 title and the first row of panels.
    const PY = 1490; // on the empty field under the panels
    ctx.fillStyle = "rgba(14,8,34,.9)"; ctx.fillRect(512 - sw / 2, PY, sw, 32);
    ctx.strokeStyle = "#ffd21f"; ctx.lineWidth = 3; ctx.strokeRect(512 - sw / 2, PY, sw, 32);
    ctx.fillStyle = "#ffe45e"; ctx.fillText(sub, 512, PY + 17);

    const BODY = "rgb(18,20,34)";
    // Every name bar is the same crimson; read it once from panel 1 (the badges on later bars are other colors).
    const barPx = ctx.getImageData(BARS[0][0] + O.nameW - 6, BARS[0][1] + 8, 1, 1).data;
    rows.forEach((r, i) => {
      const [bx, by, bw] = BARS[i];
      // The right column's panels are narrower: every across-offset scales
      // with the panel's own bar width (measured on panel 1, 236 wide).
      // The right column's cards start their cells further left.
      const o = i < 5 ? O : { ...O, nameW: 140, cntR: 210, cellX: 24, cellW: 184, tbX: 128, flagX: 162 };
      const p = barPx;
      const color = `rgb(${p[0]},${p[1]},${p[2]})`;
      const dark = (p[0] * 0.299 + p[1] * 0.587 + p[2] * 0.114) > 170;
      const fc = r.state === "go" ? "#39ff88" : r.state === "warn" ? "#ffe45e" : "#e0102a";
      // Name over the "USER N" bar.
      ctx.fillStyle = color; ctx.fillRect(bx + 8, by + 3, o.nameW, o.nameH - 4);
      let nf = 22; do { ctx.font = `italic 900 ${nf}px "Chakra Petch", system-ui, sans-serif`; } while (ctx.measureText(shown(r.name).toUpperCase()).width > o.nameW - 14 && --nf > 12); ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillStyle = dark ? "#111" : "#fff";
      ctx.fillText(shown(r.name).toUpperCase(), bx + 18, by + o.nameH / 2 + 1);
      if (r.last) {
        const tag = lastWeek ? `WEEK ${lastWeek.week} CHAMP 🏆` : "LAST WEEK'S CHAMP 🏆";
        ctx.font = "900 11px \"Chakra Petch\", system-ui, sans-serif"; ctx.textAlign = "left";
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = "#ffe45e"; ctx.fillRect(bx + 8, by - 16, tw, 16);
        ctx.fillStyle = "#2a1e00"; ctx.fillText(tag, bx + 14, by - 8);
      }
      // Selections count.
      ctx.fillStyle = BODY; ctx.fillRect(bx + o.cntR - 62, by + o.cntY - 14, 68, 28);
      ctx.font = "700 20px \"Chakra Petch\", system-ui, sans-serif"; ctx.textAlign = "right"; ctx.fillStyle = "#fff";
      ctx.fillText(`${r.n} / ${total}`, bx + o.cntR, by + o.cntY);
      // Ten cells.
      ctx.fillStyle = BODY; ctx.fillRect(bx + o.cellX - 4, by + o.cellY - 8, o.cellW + 8, o.cellH + 12);
      const step = o.cellW / total, cw = step - 2.4;
      for (let k = 0; k < total; k++) {
        const cx = bx + o.cellX + k * step;
        ctx.fillStyle = k < r.n ? fc : "#4a5468"; ctx.fillRect(cx, by + o.cellY, cw, o.cellH);
        ctx.fillStyle = k < r.n ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.12)"; ctx.fillRect(cx, by + o.cellY, cw, 5);
      }
      // Tiebreaker in or not; the number stays private until kickoff.
      ctx.fillStyle = BODY; ctx.fillRect(bx + o.tbX - 4, by + o.tbY - 13, o.flagX - o.tbX - 2, 26);
      ctx.font = "900 26px \"Chakra Petch\", system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = r.tb ? "#39ff88" : "#e0102a";
      ctx.fillText(r.tb ? "✓" : "✗", bx + o.tbX, by + o.tbY);
      // Flag box in the state color.
      const fx = bx + o.flagX, fy = by + o.flagY;
      ctx.fillStyle = BODY; ctx.fillRect(fx - 6, fy - 6, o.flagW + 12, o.flagH + 12);
      ctx.strokeStyle = fc; ctx.lineWidth = 5; ctx.strokeRect(fx + 2, fy + 2, o.flagW - 4, o.flagH - 4);
      px_(ctx, SMALL_FLAG, fx + 10, fy + 7, 4, { F: fc, P: "#ddd" });
      if (r.state === "go") for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 8; xx++) if ((xx + yy) % 2) { ctx.fillStyle = "#052010"; ctx.fillRect(fx + 10 + xx * 4, fy + 7 + yy * 4, 4, 4); }
    });

    showCard(ctx.canvas);
  }
  // Modal with the picture and share/save.
  function showCard(c) {
    let modal = document.getElementById("gridcard-modal");
    if (!modal) {
      modal = document.createElement("div"); modal.id = "gridcard-modal"; modal.className = "gridcard-modal";
      modal.innerHTML = `<div class="gridcard-box"><img alt="Grid check card"><div class="gridcard-row"><button type="button" class="admin-btn primary" data-act="share">Share</button><a class="admin-btn" data-act="save" download="grid-check.png">Save</a><button type="button" class="admin-btn" data-act="close">Close</button></div><p class="gridcard-hint">Long-press the picture to copy it.</p></div>`;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => { if (e.target === modal || e.target.dataset.act === "close") modal.classList.add("hidden"); });
    }
    const url = c.toDataURL("image/png");
    modal.querySelector("img").src = url;
    modal.querySelector('[data-act="save"]').href = url;
    modal.classList.remove("hidden");
    modal.querySelector('[data-act="share"]').onclick = () => c.toBlob(async (blob) => {
      const file = new File([blob], "grid-check.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: window.BLITZ_MODE ? "Bowl Blitz: who's in" : `Grid check · ${typeof WEEK_LABEL !== "undefined" ? WEEK_LABEL : ""}` }); } catch {} }
      else modal.querySelector(".gridcard-hint").textContent = "Sharing is not available here. Save or long-press the picture.";
    });
    if (typeof track === "function") track("grid-card");
  }
  window.openGridCard = openGridCard;
})();

// My picks: tap Picks in the bottom bar three times in a row (within a
// second and a half) for a clean picture of your own picks this week:
// each game in kickoff order, your side and terms, what it pays, your lock
// and your tiebreaker. Only your own card; nobody else's picks.
(() => {
  let taps = [];
  document.getElementById("nav-picks-btn")?.addEventListener("click", () => {
    const now = Date.now();
    taps = taps.filter((t) => now - t < 1500); taps.push(now);
    if (taps.length >= 3) { taps = []; openMyPicks(); }
  });
  const loadImg = (src) => new Promise((res) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; setTimeout(() => res(null), 4000); });
  async function openMyPicks() {
    const me = typeof currentManager === "string" ? currentManager : null;
    if (!me) return;
    try { window.noteUse?.("my-picks-card"); } catch {}
    const st = getManagerState(me) || { picks: {} };
    const games = (typeof gamesByKickoff === "function" ? gamesByKickoff() : GAMES.slice());
    const W = 1080, PAD = 56, ROW = 132, TOP = 250, FOOT = 170, H = TOP + games.length * ROW + FOOT;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const lr = typeof lockRule === "function" ? lockRule() : null;
    // Logos: drawn when ESPN allows it on a canvas, a colored initial if not.
    const ids = [...new Set(games.flatMap((g) => { const p = st.picks?.[g.id]; return p?.team ? [p.team === g.home ? g.homeId : g.awayId] : []; }))];
    const logos = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await loadImg(logoUrl(id))])));
    // Background and header.
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#160428"); bg.addColorStop(1, "#07020f");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ff2079"; ctx.fillRect(0, 0, W, 8);
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    ctx.font = "26px 'Press Start 2P', monospace"; ctx.fillStyle = "#05d9e8";
    ctx.fillText(`${WEEK_LABEL.toUpperCase()} PICKS`, PAD, 104);
    ctx.font = "800 64px \"Chakra Petch\", system-ui, sans-serif"; ctx.fillStyle = "#fff";
    ctx.fillText(shown(me).toUpperCase(), PAD, 184);
    const n = games.filter((g) => st.picks?.[g.id]?.team).length;
    ctx.textAlign = "right"; ctx.font = "700 30px \"Chakra Petch\", system-ui, sans-serif"; ctx.fillStyle = n === games.length ? "#39ff88" : "#ffe45e";
    ctx.fillText(`${n}/${games.length} IN`, W - PAD, 184);
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(PAD, TOP - 26, W - PAD * 2, 2);
    // One row per game.
    games.forEach((g, i) => {
      const y = TOP + i * ROW, p = st.picks?.[g.id];
      if (i % 2) { ctx.fillStyle = "rgba(255,255,255,.035)"; ctx.fillRect(PAD - 16, y - 8, W - PAD * 2 + 32, ROW - 12); }
      const ko = new Date(g.kickoff);
      ctx.textAlign = "left"; ctx.font = "16px 'Press Start 2P', monospace"; ctx.fillStyle = "#9a8bb8";
      ctx.fillText(`G${g.id} · ${ko.toLocaleDateString([], { weekday: "short" }).toUpperCase()} ${ko.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`, PAD, y + 26);
      ctx.font = "500 26px system-ui, sans-serif"; ctx.fillStyle = "#b4a7cd";
      ctx.fillText(`${g.awayShort} @ ${g.homeShort}`, PAD, y + 66);
      const rx = W - PAD;
      if (!p?.team) {
        ctx.textAlign = "right"; ctx.font = "800 36px \"Chakra Petch\", system-ui, sans-serif"; ctx.fillStyle = "#ff4f6d";
        ctx.fillText("NO PICK", rx, y + 62);
        return;
      }
      const home = p.team === g.home, id = home ? g.homeId : g.awayId, short = home ? g.homeShort : g.awayShort;
      const terms = p.mode === "SU" ? "TO WIN" : `${p.team === g.favorite ? "-" : "+"}${g.spread}`;
      const pts = pointValue(g, p.team, p.mode === "SU" ? "SU" : "ATS") + (p.lock && p.mode === "ATS" && lr ? lr.hit : 0);
      // Right block: logo, side and terms, then what it pays under it.
      ctx.textAlign = "right"; ctx.font = "800 40px \"Chakra Petch\", system-ui, sans-serif"; ctx.fillStyle = "#fff";
      const main = `${short} ${terms}`; ctx.fillText(main, rx, y + 58);
      const mw = ctx.measureText(main).width;
      const lx = rx - mw - 64;
      if (logos[id]) ctx.drawImage(logos[id], lx, y + 16, 52, 52);
      else { ctx.fillStyle = "#c13cff"; ctx.beginPath(); ctx.arc(lx + 26, y + 42, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "800 24px \"Chakra Petch\", system-ui, sans-serif"; ctx.fillText(short[0], lx + 26, y + 51); ctx.textAlign = "right"; }
      ctx.font = "700 22px system-ui, sans-serif"; ctx.fillStyle = "#05d9e8";
      ctx.fillText(`${p.mode === "SU" ? "STRAIGHT UP" : "SPREAD"} · ${pts} PT${pts === 1 ? "" : "S"}`, rx, y + 96);
      if (p.lock && p.mode === "ATS" && lr) { const lw = ctx.measureText(`${p.mode === "SU" ? "STRAIGHT UP" : "SPREAD"} · ${pts} PT${pts === 1 ? "" : "S"}`).width; ctx.fillStyle = "#ffe45e"; ctx.fillText("🔒 LOCK  ", rx - lw, y + 96); }
    });
    // Footer: the tiebreaker and when it was made.
    const fy = TOP + games.length * ROW + 10;
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(PAD, fy, W - PAD * 2, 2);
    const tbg = typeof tiebreakerGameOf === "function" ? tiebreakerGameOf() : null;
    ctx.textAlign = "left"; ctx.font = "16px 'Press Start 2P', monospace"; ctx.fillStyle = "#9a8bb8";
    ctx.fillText(`TIEBREAKER${tbg ? ` · ${tbg.awayShort} @ ${tbg.homeShort} TOTAL` : ""}`, PAD, fy + 56);
    const tb = String(st.tiebreaker ?? "").trim();
    ctx.textAlign = "right"; ctx.font = "800 40px \"Chakra Petch\", system-ui, sans-serif"; ctx.fillStyle = tb ? "#fff" : "#ff4f6d";
    ctx.fillText(tb || "NOT SET", W - PAD, fy + 62);
    ctx.textAlign = "center"; ctx.font = "14px 'Press Start 2P', monospace"; ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.fillText(`BROCHIEFS · ${new Date().toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).toUpperCase()}`, W / 2, H - 40);
    showExport(c, `my-picks-${String(WEEK_LABEL).toLowerCase().replace(/\s+/g, "-")}.png`, `My picks · ${WEEK_LABEL}`);
    if (typeof track === "function") track("my-picks-card");
  }
  // The same picture pop up as the grid check: share, save, or long-press.
  function showExport(c, file, text) {
    let modal = document.getElementById("mypicks-modal");
    if (!modal) {
      modal = document.createElement("div"); modal.id = "mypicks-modal"; modal.className = "gridcard-modal";
      modal.innerHTML = `<div class="gridcard-box"><img alt="My picks"><div class="gridcard-row"><button type="button" class="admin-btn primary" data-act="share">Share</button><a class="admin-btn" data-act="save">Save</a><button type="button" class="admin-btn" data-act="close" aria-label="Close">Close</button></div><p class="gridcard-hint">Or press and hold the picture to save it.</p></div>`;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => { if (e.target === modal || e.target.dataset.act === "close") modal.classList.add("hidden"); });
    }
    let url = ""; try { url = c.toDataURL("image/png"); } catch {}
    modal.querySelector("img").src = url;
    const save = modal.querySelector('[data-act="save"]'); save.href = url; save.download = file;
    modal.classList.remove("hidden");
    modal.querySelector('[data-act="share"]').onclick = () => c.toBlob(async (blob) => {
      const f = new File([blob], file, { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text }); } catch {} }
      else modal.querySelector(".gridcard-hint").textContent = "Sharing is not available here. Save or press and hold the picture.";
    });
  }
  window.openMyPicks = openMyPicks;
})();
