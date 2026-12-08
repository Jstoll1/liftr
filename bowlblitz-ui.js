// Bowl Blitz, the postseason pick'em: the player screens (preview only for
// now). One full-screen sheet with three tabs: PICKS (by window), TICKET and
// STANDINGS. Rules and data live in the Worker (/bb/*, worker/src/bowlblitz.js).
(() => {
  if (window.LEAGUE?.sport === "nfl") return;
  // Card extras that the season card has no rule for (kept here so this
  // build's file carries them).
  const st = document.createElement("style");
  st.textContent = `#bbx .game-card { margin-bottom: 12px; }
#bbx .game-meta-right em[class^="bbx-x"] { font-style: normal; font-family: 'Press Start 2P', monospace; font-size: 7px; padding: 4px 6px; border-radius: 6px; color: var(--neon-cyan); border: 1px solid rgba(var(--neon-cyan-rgb), .4); }
#bbx .game-meta-right em.bbx-x2 { color: var(--neon-purple); border-color: var(--card-border-feature); }
#bbx .game-meta-right em.bbx-x3 { color: var(--arcade-gold); border-color: var(--arcade-gold); }
#bbx .bbx-auto { margin: 8px 0 0; font-size: 11.5px; color: var(--text-dim); text-align: center; }
#bbx .bbx-tbd .bbx-none { margin: 10px 0 2px; text-align: center; }
#bbx .hz-mid > :not(.hz-at) { display: none; }`;
  document.head.appendChild(st);
  const W = typeof WORKER_URL !== "undefined" ? WORKER_URL : "";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const me = () => (typeof loadMe === "function" ? loadMe() : null);
  const tm = (name, id) => (typeof teamInline === "function" && id ? teamInline(name, id) : esc(name));
  const MULT = { BOWL: 1, R1: 1, QF: 2, SF: 2, NC: 3 };
  const mult = (g) => g.multiplier || MULT[g.round] || 1;
  const fmt = (iso) => new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
  let S = { tab: "picks", win: null, cfg: null, games: [], entry: {}, draft: {}, ticket: null, tb: null, st: null, msg: "" };

  async function load() {
    const m = me();
    const [c, g, e] = await Promise.all([
      fetch(`${W}/bb/config?t=${Date.now()}`).then((r) => r.json()).catch(() => null),
      fetch(`${W}/bb/games?t=${Date.now()}`).then((r) => r.json()).catch(() => null),
      m ? fetch(`${W}/bb/picks/me?manager=${encodeURIComponent(m)}&t=${Date.now()}`).then((r) => r.json()).catch(() => null) : null,
    ]);
    S.cfg = c?.config || null; S.games = g?.games || []; S.entry = e?.entry || {};
    S.draft = { ...(S.entry.picks || {}) }; S.ticket = S.entry.ticket ? { ...S.entry.ticket } : {}; S.tb = S.entry.tiebreaker ?? null;
    const now = Date.now(), wins = S.cfg?.windows || [];
    S.win = S.win || ([...wins].reverse().find((w) => now >= Date.parse(w.opensAt)) || wins[0])?.id;
  }
  const started = (g) => Date.now() >= Date.parse(g.kickoff);

  // The banner: the next window's deadline, arcade style.
  function banner() {
    const now = Date.now(), open = S.games.filter((g) => !started(g) && g.status !== "VOID").sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
    if (!open) return "";
    const ms = Date.parse(open.kickoff) - now, d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), mi = Math.floor((ms % 36e5) / 6e4);
    const left = (S.games.filter((g) => g.windowId === open.windowId && !started(g) && !S.draft[g.id])).length;
    return `<div class="bbx-ban"><b>INSERT COIN</b><span>${esc(open.windowId)} next kickoff in ${d ? `${d}d ${h}h` : `${h}h ${mi}m`}${left ? ` · ${left} to pick` : " · all picked"}</span></div>`;
  }

  // The season's own pick card (matchupCardsHtml): logos, ranks, records,
  // the line and WIN buttons; points shown at the round's multiplier.
  const shortOf = (t) => (t || "").replace(/ State$/, " St").replace(/^North /, "N ").replace(/^South /, "S ");
  function gameCard(g) {
    const m = mult(g), p = S.draft[g.id], done = started(g) || g.status === "VOID";
    const kick = fmt(g.kickoff).replace(" ET", "");
    const meta = (right) => `<div class="game-meta"><span class="game-meta-left"><span>${esc(g.name)} &middot; ${esc(kick)}${g.network ? ` &middot; ${esc(g.network)}` : ""}</span>${p?.at && !done ? `<span class="game-stamp">Saved ${esc(savedLabel(p.at))}</span>` : ""}</span><span class="game-meta-right"><em class="bbx-x${m}">×${m}</em>${right}</span></div>`;
    if (!g.home || !g.away) return `<div class="game-card bbx-tbd" data-bbid="${esc(g.id)}">${meta("")}<p class="bbx-none">Teams TBD</p></div>`;
    const ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread;
    const sg = { id: g.id, away: g.away, home: g.home, awayShort: shortOf(g.awayShort || g.away), homeShort: shortOf(g.homeShort || g.home), awayId: g.awayId, homeId: g.homeId, favorite: g.favorite, spread: ln ?? "?" };
    let body = typeof matchupCardsHtml === "function" ? matchupCardsHtml(sg, p ? { team: p.team, mode: p.mode } : null) : "";
    // Points at the multiplier, and the buttons dead once it has kicked off.
    if (m > 1) body = body.replace(/<span class="pk-pts">(\d+)<i>PT<\/i><\/span>/g, (x, n) => `<span class="pk-pts">${Number(n) * m}<i>PT</i></span>`).replace(/, (\d) points"/g, (x, n) => `, ${Number(n) * m} points"`).replace(/, 2 points"/g, `, ${2 * m} points"`);
    if (done) body = body.replace(/<button class="pick-mini-btn/g, '<button disabled class="pick-mini-btn');
    const lockUsed = Object.entries(S.draft).some(([id, x]) => x?.lock && id !== g.id && S.games.find((y) => y.id === id)?.windowId === g.windowId);
    const lk = p?.mode === "ATS" && !done ? (p.lock ? `<button type="button" class="lotw-btn hdr on" data-bblock="${esc(g.id)}" title="Your lock: tap to take it off">🔒 LOCKED</button>` : lockUsed ? "" : `<button type="button" class="lotw-btn hdr" data-bblock="${esc(g.id)}" title="Lock: +${5 * m} if it hits, −${3 * m} if it misses">🔒 LOCK IT</button>`) : p?.lock ? `<span class="lotw-btn hdr on done">🔒 LOCK</span>` : "";
    const auto = done && !p ? `<p class="bbx-auto">AUTO · ${esc(g.favorite)} to win</p>` : "";
    return `<div class="game-card${done ? " game-locked" : ""}${p ? " game-submitted" : ""}${p?.lock ? " lotw" : ""}" data-bbid="${esc(g.id)}">${meta(lk)}${body}${auto}</div>`;
  }
  const savedLabel = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" }).toUpperCase();

  function picksTab() {
    const wins = S.cfg?.windows || [], now = Date.now();
    const chips = wins.map((w) => `<button type="button" class="bbx-w${w.id === S.win ? " on" : ""}" data-bbwin="${esc(w.id)}"${now < Date.parse(w.opensAt) ? " disabled" : ""}><b>${esc(w.id)}</b><small>${esc(w.name)}</small></button>`).join("");
    const gs = S.games.filter((g) => g.windowId === S.win).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    const nc = S.win === "W4" ? S.games.find((g) => g.id === S.cfg?.tiebreakerGameId) : null;
    const tb = nc ? `<label class="bbx-tb">TIEBREAKER · total points in the title game<input type="number" inputmode="numeric" min="0" max="200" value="${S.tb ?? ""}" data-bbtb="1"${started(nc) ? " disabled" : ""}></label>` : "";
    return `<div class="bbx-ws">${chips}</div>${gs.map(gameCard).join("") || `<p class="bbx-none">No games in this window yet.</p>`}${tb}`;
  }

  function ticketTab() {
    const tt = S.cfg?.titleTicket || {}, A = tt.halves?.A || [], B = tt.halves?.B || [], t = S.ticket || {}, shut = Date.now() >= Date.parse(tt.locksAt);
    if (!A.length || !B.length) return `<p class="bbx-none">The bracket posts once the playoff field is set. Pick both finalists and the champion before ${fmt(tt.locksAt)}.</p>`;
    const half = (k, list, sel) => `<div class="bbx-half"><div class="bbx-k">HALF ${k}</div>${list.map((x) => `<button type="button" class="bbx-tm${sel === x ? " on" : ""}" data-bbhalf="${k}" data-t="${esc(x)}"${shut ? " disabled" : ""}>${esc(x)}${t.champion === x ? " ★" : ""}</button>`).join("")}</div>`;
    const fin = [t.finalistA, t.finalistB].filter(Boolean);
    return `<p class="bbx-tt">+${tt.finalistPts} for each finalist who makes the title game, +${tt.championPts} if your champion wins it. Locks ${fmt(tt.locksAt)}.</p>
      <div class="bbx-halves">${half("A", A, t.finalistA)}${half("B", B, t.finalistB)}</div>
      ${fin.length === 2 ? `<div class="bbx-k">CHAMPION</div><div class="bbx-champ">${fin.map((x) => `<button type="button" class="bbx-tm${t.champion === x ? " on" : ""}" data-bbchamp="${esc(x)}"${shut ? " disabled" : ""}>★ ${esc(x)}</button>`).join("")}</div>` : ""}
      <button type="button" class="bbx-save" data-bbsave="ticket"${shut ? " disabled" : ""}>SAVE TICKET</button>`;
  }

  function standingsTab() {
    const s = S.st;
    if (!s) return `<p class="bbx-none">Loading…</p>`;
    const pay = s.payouts || {};
    return `<ol class="bbx-st">${s.rows.map((r, i) => `<li class="${r.manager === me() ? "me" : ""}"><i>${i + 1}</i><b>${esc(r.manager)}${pay[r.manager] ? ` <u>$${pay[r.manager]}</u>` : ""}</b><span>${r.overall}<small>${r.ticket ? `incl. ticket ${r.ticket}` : ""}</small></span><em class="${r.alive?.first ? "" : r.alive?.top3 ? "t3" : "out"}">${r.alive?.first ? "ALIVE" : r.alive?.top3 ? "TOP 3" : "OUT"}<small>max +${r.maxRemaining}</small></em></li>`).join("")}</ol>
      <p class="bbx-none">Prizes: $1,200 / $500 / $300. Ties: closest title game total, then most playoff picks right.</p>`;
  }

  function paint() {
    const el = document.getElementById("bbx"); if (!el) return;
    const body = S.tab === "picks" ? picksTab() : S.tab === "ticket" ? ticketTab() : standingsTab();
    el.querySelector(".bbx-body").innerHTML = `${banner()}${S.msg ? `<p class="bbx-msg">${esc(S.msg)}</p>` : ""}${body}`;
    el.querySelectorAll("[data-bbtab]").forEach((b) => b.classList.toggle("on", b.dataset.bbtab === S.tab));
  }

  async function open() {
    document.getElementById("bbx")?.remove();
    const el = document.createElement("div");
    el.id = "bbx"; el.className = "bbx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Bowl Blitz");
    el.innerHTML = `<div class="bbx-top"><span class="bbx-h">🏈 BOWL BLITZ</span><button type="button" class="bbx-x" data-bbx="1" aria-label="Close">✕</button></div>
      <div class="bbx-tabs"><button type="button" data-bbtab="picks">PICKS</button><button type="button" data-bbtab="ticket">TICKET</button><button type="button" data-bbtab="standings">STANDINGS</button></div><div class="bbx-body"><p class="bbx-none">Loading…</p></div>`;
    document.body.appendChild(el);
    try { window.noteUse?.("bowl-blitz-open"); } catch {}
    await load(); paint();
  }

  // Tap = saved, as all season: each change goes to the Worker at once.
  async function save(changes, extra = {}) {
    const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
    try {
      const r = await fetch(`${W}/bb/picks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: m, token: tok, picks: changes, ...extra }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Couldn't save");
      if (j.entry?.picks) { S.entry = j.entry; S.draft = { ...j.entry.picks }; }
      else for (const [id, p] of Object.entries(changes)) { if (p) S.draft[id] = { ...p, at: Date.now() }; }
      S.msg = "";
    } catch (err) { S.msg = String(err.message || "Couldn't save"); S.draft = { ...(S.entry.picks || {}) }; }
    paint();
  }
  document.addEventListener("click", async (e) => {
    const t = e.target;
    if (t.closest("[data-bbplay]")) return open();
    if (!t.closest("#bbx")) return;
    if (t.closest("[data-bbx]")) return document.getElementById("bbx")?.remove();
    const tab = t.closest("[data-bbtab]");
    if (tab) { S.tab = tab.dataset.bbtab; S.msg = ""; if (S.tab === "standings") { paint(); S.st = await fetch(`${W}/bb/standings?t=${Date.now()}`).then((r) => r.json()).catch(() => null); } return paint(); }
    const w = t.closest("[data-bbwin]"); if (w) { S.win = w.dataset.bbwin; return paint(); }
    const o = t.closest("#bbx .game-card[data-bbid] .pick-mini-btn") || t.closest("[data-bbg]");
    if (o && o.matches(".pick-mini-btn")) { if (o.disabled) return; o.dataset.bbg = o.closest("[data-bbid]").dataset.bbid; o.dataset.t = o.dataset.team; o.dataset.m = o.dataset.mode; }
    if (o) { const id = o.dataset.bbg, cur = S.draft[id]; const same = cur && cur.team === o.dataset.t && cur.mode === o.dataset.m; S.draft[id] = same ? null : { team: o.dataset.t, mode: o.dataset.m, ...(cur?.lock && o.dataset.m === "ATS" ? { lock: true } : {}) }; if (!S.draft[id]) delete S.draft[id]; S.msg = ""; paint(); return save({ [id]: S.draft[id] || null }); }
    const lk = t.closest("[data-bblock]"); if (lk) { const id = lk.dataset.bblock, p = S.draft[id]; if (!p) return; p.lock = !p.lock; paint(); return save({ [id]: p }); }
    const hf = t.closest("[data-bbhalf]"); if (hf) { const k = hf.dataset.bbhalf === "A" ? "finalistA" : "finalistB"; if (S.ticket.champion === S.ticket[k]) S.ticket.champion = null; S.ticket[k] = hf.dataset.t; return paint(); }
    const ch = t.closest("[data-bbchamp]"); if (ch) { S.ticket.champion = ch.dataset.bbchamp; return paint(); }
    const sv = t.closest("[data-bbsave]");
    if (sv) {
      const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
      const isT = sv.dataset.bbsave === "ticket";
      const prev = S.entry.picks || {}, changes = {};
      if (!isT) { for (const g of S.games) { if (started(g)) continue; const a = prev[g.id] || null, b = S.draft[g.id] || null; if (JSON.stringify(a && { team: a.team, mode: a.mode, lock: !!a.lock }) !== JSON.stringify(b && { team: b.team, mode: b.mode, lock: !!b.lock })) changes[g.id] = b; } }
      const body = isT ? { manager: m, token: tok, ticket: S.ticket } : { manager: m, token: tok, picks: changes, ...(S.tb != null ? { tiebreaker: S.tb } : {}) };
      sv.disabled = true;
      try {
        const r = await fetch(`${W}/bb/${isT ? "ticket" : "picks"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Couldn't save");
        if (j.entry) { S.entry = j.entry; } else { S.entry = { ...S.entry, ...(isT ? { ticket: S.ticket } : { picks: { ...S.draft } }) }; }
        S.msg = j.preview ? "Saved on this phone (preview: nothing is sent)." : "✓ Saved";
      } catch (err) { S.msg = String(err.message || "Couldn't save"); }
      return paint();
    }
  });
  document.addEventListener("input", (e) => { if (e.target.matches?.("[data-bbtb]")) { const v = parseInt(e.target.value, 10); S.tb = Number.isFinite(v) ? v : null; } });
  document.addEventListener("change", (e) => { if (e.target.matches?.("[data-bbtb]") && S.tb != null) save({}, { tiebreaker: S.tb }); });

  // On Picks (this build only): the card at the top opens the game.
  window.bbPlayCard = () => `<div class="bb-int-k">POSTSEASON PICK'EM</div><h3 class="bb-int-h">🏈 Bowl Blitz</h3><button type="button" class="bbx-play" data-bbplay="1">PLAY BOWL BLITZ ▸</button>`;
  try { window.renderBbInterest?.(); } catch {}
  window.openBowlBlitz = open;
})();
