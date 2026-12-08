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
#bbx .hz-mid > :not(.hz-at) { display: none; }
#bbx .bbt-half { margin-top: 6px; }
#bbx .bbt-pod { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: center; margin-bottom: 8px; padding: 8px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); }
#bbx .bbt-bye { display: flex; flex-direction: column; gap: 3px; } #bbx .bbt-bye small { padding-left: 30px; font-size: 9.5px; letter-spacing: .08em; color: var(--text-dim); }
#bbx .bbt-r1 { display: flex; flex-direction: column; gap: 6px; padding-left: 10px; border-left: 2px solid var(--card-border); }
#bbx .bbt-t { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 8px; border-radius: 8px; border: 1px solid transparent; background: rgba(255, 255, 255, .03); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
#bbx .bbt-t i { width: 16px; font-style: normal; font-size: 11px; font-weight: 700; color: var(--neon-cyan); } #bbx .bbt-t b { flex: 1; min-width: 0; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; }
#bbx .bbt-t u { text-decoration: none; font-size: 9px; font-weight: 700; color: var(--neon-cyan); white-space: nowrap; }
#bbx .bbt-t.on { border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb), .12); }
#bbx .bbt-lg { width: 22px; height: 22px; flex: none; object-fit: contain; }
#bbx .bbt-final { margin: 12px 0; padding: 10px; border-radius: 12px; border: 1px solid var(--arcade-gold); background: rgba(255, 210, 63, .05); }
#bbx .bbt-fs { display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; }
#bbx .bbt-vs { font-size: 11px; font-weight: 700; color: var(--text-dim); }
#bbx .bbt-f { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text); font: inherit; cursor: pointer; }
#bbx .bbt-f .bbt-lg { width: 34px; height: 34px; } #bbx .bbt-f b { font-size: 13px; } #bbx .bbt-f em { font-style: normal; font-size: 10.5px; font-weight: 700; color: var(--text-dim); }
#bbx .bbt-f.on { border-color: var(--arcade-gold); box-shadow: 0 0 14px rgba(255, 210, 63, .3); } #bbx .bbt-f.on em { color: var(--arcade-gold); }
#bbx .bbt-f.empty { justify-content: center; min-height: 74px; font-size: 11.5px; color: var(--text-dim); text-align: center; cursor: default; }`;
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

  // The Title Ticket as the CFP bracket: each half's pods (the bye seed
  // against the first-round pair); tap a team to send it to the final, then
  // star your champion. Bracket from config (titleTicket.bracket).
  const logo = (id) => (id && typeof logoUrl === "function" ? `<img class="bbt-lg" src="${logoUrl(id)}" alt="" onerror="this.style.visibility='hidden'">` : `<span class="bbt-lg"></span>`);
  function ticketTab() {
    const tt = S.cfg?.titleTicket || {}, br = tt.bracket || [], t = S.ticket || {}, shut = Date.now() >= Date.parse(tt.locksAt);
    if (br.length < 12) return `<p class="bbx-none">The bracket goes up once the commissioner posts the 12-team field. Pick both finalists and the champion before ${fmt(tt.locksAt)}.</p>`;
    const by = (n) => br.find((x) => x.seed === n) || { seed: n, team: "TBD" };
    const row = (x, half) => { const k = half === "A" ? "finalistA" : "finalistB", on = t[k] === x.team; return `<button type="button" class="bbt-t${on ? " on" : ""}" data-bbhalf="${half}" data-t="${esc(x.team)}"${shut ? " disabled" : ""}><i>${x.seed}</i>${logo(x.id)}<b>${esc(x.team)}</b>${on ? "<u>FINAL ▸</u>" : ""}</button>`; };
    const pod = (top, a, b, half) => `<div class="bbt-pod"><div class="bbt-bye">${row(by(top), half)}<small>BYE</small></div><div class="bbt-r1">${row(by(a), half)}${row(by(b), half)}</div></div>`;
    const half = (k, pods) => `<div class="bbt-half"><div class="bbx-k">${k === "A" ? "TOP HALF" : "BOTTOM HALF"} · PICK ONE FINALIST</div>${pods.map(([x, y, z]) => pod(x, y, z, k)).join("")}</div>`;
    const fin = [t.finalistA, t.finalistB], fx = (team) => br.find((x) => x.team === team);
    const finSlot = (team) => team ? `<button type="button" class="bbt-f${t.champion === team ? " on" : ""}" data-bbchamp="${esc(team)}"${shut ? " disabled" : ""}>${logo(fx(team)?.id)}<b>${esc(team)}</b><em>${t.champion === team ? "★ CHAMP" : "☆"}</em></button>` : `<span class="bbt-f empty">Pick from this half</span>`;
    return `<p class="bbx-tt">+${tt.finalistPts} for each finalist who reaches the title game, +${tt.championPts} if your champion wins it. Locks ${fmt(tt.locksAt)}.</p>
      ${half("A", [[1, 8, 9], [4, 5, 12]])}
      <div class="bbt-final"><div class="bbx-k">NATIONAL CHAMPIONSHIP · TAP ★ YOUR CHAMP</div><div class="bbt-fs">${finSlot(fin[0])}<span class="bbt-vs">VS</span>${finSlot(fin[1])}</div></div>
      ${half("B", [[2, 7, 10], [3, 6, 11]])}
      <button type="button" class="bbx-save" data-bbsave="ticket"${shut || !t.finalistA || !t.finalistB || !t.champion ? " disabled" : ""}>SAVE TICKET</button>`;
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
