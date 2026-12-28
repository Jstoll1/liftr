// Fantasy: the top of the Fantasy (was History) tab. The BroChiefs fantasy
// league (NFL, ESPN, public) from the Worker's /fantasy:
//   the Chief's take on last week
//   this week's matchups: live totals, win chance, players left to play,
//     tap for both lineups (points, projections, who is still to play) and
//     the all-time head to head
//   tables, one at a time: standings, power, playoff odds, luck (all-play)
//   last week's awards and bench regret (points left on the bench)
//   tap an owner for their season: weekly scores against the league, best
//     and worst week, streak and odds
// The league archive folds away underneath.
(() => {
  if (typeof WORKER_URL === "undefined" || !WORKER_URL) return;
  const root = document.getElementById("fx");
  if (!root) return;
  const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pts = (n) => (Math.round((Number(n) || 0) * 10) / 10).toFixed(1);
  const pct = (x) => (x >= 0.995 ? "99%" : x > 0 && x < 0.01 ? "<1%" : `${Math.round((x || 0) * 100)}%`);
  // The signed-in member as a fantasy owner: the pick'em login keeps some
  // members under another name (Conlan is Connie in the fantasy league).
  const me = () => { const n = typeof currentManager !== "undefined" ? currentManager : null; if (!n) return null; const alias = (typeof NAME_SHOWN !== "undefined" && NAME_SHOWN[n]) || n; const owners = new Set([...(data?.standings || []).map((r) => r.owner), ...Object.keys(data?.rosters || {})]); return owners.has(n) ? n : owners.has(alias) ? alias : alias; };
  const color = (o) => (typeof A !== "undefined" && A.colors?.[o]) || "#8b8498";
  const nflLogo = (ab) => (ab ? `<img class="fx-nfl" src="https://a.espncdn.com/i/teamlogos/nfl/500-dark/${esc(ab.toLowerCase())}.png" alt="" loading="lazy" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.src.replace('/500-dark/','/500/')}else this.style.visibility='hidden'">` : "");
  // No ESPN logo: the owner's pick'em avatar (their emoji or initial on
  // their pick'em color), so a face is the same across both leagues.
  const pk = (o) => ({ c: (typeof accentFor === "function" && accentFor(o)) || color(o), t: (typeof avatarOverrides !== "undefined" && avatarOverrides?.[o]) || String(o || "?")[0] });
  const ini = (o) => { const a = pk(o); return `<span class="fx-badge ini" style="--oc:${esc(a.c)}">${esc(a.t)}</span>`; };
  const badge = (t) => (t?.logo ? `<img class="fx-badge" src="${esc(t.logo)}" alt="" loading="lazy" onerror="this.outerHTML=this.dataset.fb" data-fb="${esc(ini(t.owner))}">` : ini(t?.owner));
  const INJ = { QUESTIONABLE: "Q", DOUBTFUL: "D", OUT: "OUT", INJURY_RESERVE: "IR", SUSPENSION: "SUSP", DAY_TO_DAY: "DTD", PUP: "PUP" };
  const status = (p) => {
    const bye = Object.keys(nfl).length > 4 && p.nfl && !nfl[String(p.nfl).toUpperCase()];
    // An injury says more than a bye (an IR player is out either way).
    if (bye && !p.injury) return `<u class="bye">BYE</u>`;
    return p.injury ? `<u class="${p.injury === "QUESTIONABLE" || p.injury === "DAY_TO_DAY" ? "q" : ""}">${esc(INJ[p.injury] || p.injury.slice(0, 4))}</u>` : "";
  };
  const ord = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
  const owner = (o) => `<b class="${o === me() ? "me" : ""}">${esc(o)}</b>`;
  let data = null, at = 0, busy = false, nfl = {}, nflAt = 0;
  const open = new Set();
  let tab = "standings", card = null;

  async function load(force) {
    if (busy || (!force && data && Date.now() - at < 55000)) return data;
    busy = true;
    // Paint the last copy kept on the phone at once; the fresh one replaces it.
    if (!data) { try { const c = JSON.parse(localStorage.getItem("brochiefs_fx_data_v1") || "null"); if (c && Date.now() - c.at < 24 * 3600e3) { data = c.data; if (!Object.keys(nfl).length) { const n = JSON.parse(localStorage.getItem("brochiefs_fx_nfl_v1") || "null"); if (n) nfl = n.nfl || {}; } try { paint(); } catch {} } } catch {} }
    try { const r = await fetch(`${WORKER_URL}/fantasy?t=${Math.floor(Date.now() / 30000)}`); if (r.ok) { data = await r.json(); at = Date.now(); try { localStorage.setItem("brochiefs_fx_data_v1", JSON.stringify({ at, data })); } catch {} try { paint(); } catch {} } } catch {}
    // NFL game states, for who is still to play (the phone can reach ESPN).
    if (Date.now() - nflAt > 55000) {
      try {
        // Soft read: a miss falls back to the last good copy (kept on the
        // phone), so the page never waits on ESPN; logged only with no copy.
        if (!Object.keys(nfl).length) { try { const c = JSON.parse(localStorage.getItem("brochiefs_fx_nfl_v1") || "null"); if (c && Date.now() - c.at < 6 * 3600e3) nfl = c.nfl || {}; } catch {} }
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?t=${Date.now()}`, { cache: "no-store", soft: true }).catch(() => null)
          // ESPN direct failed (after the app's own retry): the Worker's copy.
          .then((r0) => r0 && r0.ok ? r0 : fetch(`${WORKER_URL}/nfl-scoreboard?t=${Math.floor(Date.now() / 30000)}`, { soft: true }).catch((e) => { if (!Object.keys(nfl).length && !document.hidden && navigator.onLine !== false) try { window.opsEvent?.("espn-fail", `nfl/scoreboard ${String(e?.message || "network").slice(0, 40)}, Worker too, no saved copy`); } catch {} return null; }));
        if (r && r.ok) { const j = await r.json(); nfl = {}; for (const ev of j.events || []) { const c = ev.competitions?.[0]; const st = c?.status?.type?.state || "pre"; const cs = c?.competitors || []; for (const t of cs) { const o = cs.find((x) => x !== t); nfl[String(t.team?.abbreviation || "").toUpperCase()] = { eid: String(ev.id || ""), date: ev.date, tm: { id: t.team?.id, abbr: t.team?.abbreviation, name: t.team?.displayName, short: t.team?.shortDisplayName || t.team?.abbreviation }, om: { id: o?.team?.id, abbr: o?.team?.abbreviation, name: o?.team?.displayName, short: o?.team?.shortDisplayName || o?.team?.abbreviation }, opp: String(o?.team?.abbreviation || ""), away: t.homeAway === "away", my: Number(t.score) || 0, their: Number(o?.score) || 0, detail: String(c?.status?.type?.shortDetail || ""), state: st, done: !!c?.status?.type?.completed, ball: st === "in" && !!c?.situation?.possession && String(c.situation.possession) === String(t.team?.id), rz: !!c?.situation?.isRedZone, sp: 0, left: st === "in" ? Math.max(0, Math.min(1, ((4 - Math.min(4, Number(c?.status?.period) || 1)) * 900 + (Number(c?.status?.clock) || 0)) / 3600)) : st === "pre" ? 1 : 0 }; } } nflAt = Date.now(); try { localStorage.setItem("brochiefs_fx_nfl_v1", JSON.stringify({ at: nflAt, nfl })); } catch {} }
      } catch {}
      // ESPN's scoreboard can sit on a stale copy for an hour (a game over
      // long ago still read Q3). Each game it calls live is checked against
      // its own game page, which is fresh, and corrected.
      try {
        const liveIds = [...new Set(Object.values(nfl).filter((g) => g.state === "in" && g.eid).map((g) => g.eid))].slice(0, 8);
        await Promise.all(liveIds.map(async (eid) => {
          const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=${eid}&t=${Date.now()}`, { cache: "no-store" }).catch(() => null);
          const j = r && r.ok ? await r.json().catch(() => null) : null;
          const c = j?.header?.competitions?.[0]; if (!c) return;
          const st = c.status?.type?.state || "in", done = !!c.status?.type?.completed || st === "post";
          for (const t of c.competitors || []) {
            const o = (c.competitors || []).find((x) => x !== t), g = nfl[String(t.team?.abbreviation || "").toUpperCase()];
            if (!g || g.eid !== eid) continue;
            Object.assign(g, { state: done ? "post" : st, done, my: Number(t.score) || 0, their: Number(o?.score) || 0, detail: String(c.status?.type?.shortDetail || g.detail), ...(done ? { ball: false, left: 0 } : {}) });
          }
        }));
      } catch {}
    }
    busy = false;
    return data;
  }

  // Players still to play, and what they are likely to add: their ESPN
  // projection before kickoff, about half of what is left once their game
  // is on, nothing once it is over.
  const gameOf = (p) => nfl[String(p.nfl || "").toUpperCase()] || null;
  const toPlay = (p) => { const g = gameOf(p); return g ? g.state === "pre" : null; };
  const live = (p) => { const g = gameOf(p); return !!g && g.state === "in"; };
  // Share of a player's game still to play: 1 before kickoff, the clock
  // share while on, 0 when over (overtime counts as nearly over).
  const share = (p) => { const g = gameOf(p); if (!g) return p.proj != null && !p.pts ? 1 : 0; if (g.state === "post" || g.done) return 0; return g.state === "in" ? Math.max(0.03, g.left ?? 0.5) : 1; };
  // ESPN's projection for the whole game, scaled by the share still to play.
  const remaining = (p) => { const f = share(p); if (!f) return 0; return (p.proj != null ? p.proj : 9) * f; };
  const outlook = (t) => {
    const st = t?.starters || [];
    const left = st.filter((p) => toPlay(p) === true).length, now = st.filter(live).length;
    const add = st.reduce((n, p) => n + remaining(p), 0);
    // Spread shrinks as the clock runs: about 7 points of swing per full game left.
    const open = st.reduce((n, p) => n + share(p), 0);
    return { left, now, open, pts: t?.points || 0, exp: (t?.points || 0) + add, sd: Math.sqrt(open) * 7 };
  };
  // Chance team a beats team b. A normal curve on what is left, with two
  // hard edges: a side with nobody left cannot gain, and a player still to
  // play can lose at most about 3 points (a fumble, a bad D/ST at worst 4).
  // So a lead bigger than the leader's worst case against a finished side
  // reads 99%+ / <1% (not 3%): almost settled, never settled till it ends.
  const ncdf = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; };
  const winP = (a, b) => {
    const lowA = a.pts - 3.5 * a.open, lowB = b.pts - 3.5 * b.open;
    // Near certain, never certain while anyone is still to play: "99%+" / "<1%".
    if (!b.open && lowA > b.pts) return 0.999;
    if (!a.open && lowB > a.pts) return 0.001;
    if (!a.open && !b.open) return a.pts > b.pts ? 1 : a.pts < b.pts ? 0 : 0.5;
    return ncdf((a.exp - b.exp) / Math.max(0.5, Math.sqrt(a.sd ** 2 + b.sd ** 2)));
  };
  const phi = (z) => 1 / (1 + Math.exp(-1.702 * z));

  const sideHtml = (t, other, k, o) => {
    const lead = (t?.points || 0) > (other?.points || 0);
    const tp = o && (o.left || o.now) ? `<span class="fx-tp">${o.now ? `${o.now} live` : ""}${o.now && o.left ? " · " : ""}${o.left ? `${o.left} to play` : ""}</span>` : "";
    return `<span class="fx-side ${k}${lead ? " lead" : ""}${t?.owner === me() ? " me" : ""}"><span class="fx-tlink" data-fxteam="${esc(t?.owner || "")}" role="button" aria-label="Open ${esc(t?.owner || "")}'s team">${badge(t)}</span><span class="fx-nm"><b>${esc(t?.owner || t?.name || "")}</b><small>${t?.record ? `${esc(t.record)} · ` : ""}${esc(t?.name || "")}</small>${tp}</span><em>${pts(t?.points)}${o && !o.final ? `<small>proj ${pts(o.exp)}</small>` : ""}</em></span>`;
  };
  // A starter's state: done, live, or still to play.
  const stOf = (p) => { const g = gameOf(p); return !g ? "" : g.state === "in" ? "live" : g.state === "post" || g.done ? "done" : "pre"; };
  // Each starter with a dot for done/live/to play; the higher score in each
  // slot row is lit; a totals row closes the column.
  const lineup = (t, o, x) => { const os = o?.starters || []; return `<ol class="fx-lu">${(t?.starters || []).map((p, i) => { const tp = toPlay(p), lv = live(p), q = os[i], st = stOf(p); const win = q && !tp && toPlay(q) !== true && (p.pts || 0) > (q.pts || 0); return `<li class="${tp ? "tp" : ""}${lv ? " fx-on" : ""}"><i>${esc(p.slot)}</i>${nflLogo(p.nfl) || "<span></span>"}<span class="fx-pn"><span class="fx-pt">${esc(p.name)}</span>${status(p)}</span><b class="${win ? "win" : ""}">${st ? (st === "live" && gameOf(p)?.ball ? `<s class="fx-ball${gameOf(p).rz ? " rz" : ""}" title="${gameOf(p).rz ? "Has the ball in the red zone" : "Has the ball"}"></s>` : `<s class="fx-sd ${st}" title="${st === "pre" ? "To play" : st === "live" ? "Playing now" : "Done"}"></s>`) : ""}${tp && p.proj != null ? `<small>${pts(p.proj)}</small>` : pts(p.pts)}</b></li>`; }).join("")}<li class="tot"><i>TOTAL</i><span></span><span class="fx-pn"><span class="fx-pt">${x && !x.final ? `proj ${pts(x.exp)}` : ""}</span></span><b>${pts(t?.points)}</b></li></ol>`; };

  // ESPN-style mirrored lineup: one row per slot, the position in a centre
  // spine, each side's player with his game, points and projection.
  const short = (n) => { const w = String(n || "").split(" "); return /D\/ST$/.test(n) || w.length < 2 ? String(n || "") : `${w[0][0]}. ${w.slice(1).join(" ")}`; };
  const gameLine = (p, raw) => { const g = gameOf(p); if (!g) return ""; if (!raw && (g.state === "post" || g.done) && p.line) return `<span class="fx-bx">${p.line.split(" · ").map((x, i, a) => `<span class="fx-bxp">${esc(x)}${i < a.length - 1 ? " ·" : ""}</span>`).join(" ")}</span>`; const at = `${g.away ? "@" : ""}${esc(g.opp)}`;
    // Live: the player's own score first ("@HOU 20-13" for a Raven up 7) and
    // a short clock ("Q4 15:00", not "15:00 - 4th") so the line fits.
    const clock = (d) => { const m = String(d || "").match(/^(\d{1,2}:\d{2})\s*-\s*(\d)(?:st|nd|rd|th)/i); return m ? `Q${m[2]} ${m[1]}` : String(d || "").replace(/ Quarter/i, "").replace(/^Halftime$/i, "Half"); };
    const txt = g.state === "pre" ? `${at} ${esc(g.detail.replace(/ - .*$/, ""))}` : `${at} ${g.my}-${g.their} ${esc(g.state === "in" ? clock(g.detail) : "Final")}`;
    return raw ? txt : `<span class="fx-gl">${txt}</span>`; };
  // Points a live player added lately (the final card's pill reads +6.2
  // instead of LIVE): the earliest of this phone's readings in the last 15
  // minutes against now, kept across refreshes and reopenings.
  const RC = (() => { try { return JSON.parse(localStorage.getItem("fxf_rc_v1") || "{}"); } catch { return {}; } })();
  const rcKey = (p) => `${data.live?.week || ""}|${p.name}`;
  const rcNote = (ps) => { const now = Date.now(); for (const p of ps) { if (stOf(p) !== "live" && stOf(p) !== "done") continue; const k = rcKey(p), l = (RC[k] ||= []), v = Number(p.pts) || 0; if (!l.length || l[l.length - 1][1] !== v || now - l[l.length - 1][0] > 120e3) l.push([now, v]); while (l.length > 1 && now - l[1][0] > 15 * 60e3) l.shift(); }
    for (const k of Object.keys(RC)) if (!RC[k].length || now - RC[k][RC[k].length - 1][0] > 6 * 3600e3) delete RC[k]; try { localStorage.setItem("fxf_rc_v1", JSON.stringify(RC)); } catch {} };
  const rcOf = (p) => { const l = RC[rcKey(p)]; if (!l || l.length < 2) return 0; const d = (Number(p.pts) || 0) - l[0][1]; return d >= 0.5 ? d : 0; };
  const cell = (p, side, win, star, big) => { if (!p) return `<div class="fx-mc ${side} empty"></div>`; const st = stOf(p), g = gameOf(p), on = big && st === "live", act = !on && big !== undefined && st === "live", rc = big !== undefined && st === "live" ? rcOf(p) : 0; return `<div class="fx-mc ${side} ${st}${win ? " win" : ""}${on ? " big" : act ? " act" : ""}"${rc ? ` data-rc="+${pts(rc)}"` : ""}${on ? ' title="A standout game, on the field now"' : act ? ' title="On the field now"' : ""}><span class="fx-mc-n">${side === "r" ? "" : nflLogo(p.nfl)}${side === "r" && st === "live" && g?.ball ? '<s class="fx-ball"></s>' : ""}<b>${esc(big !== undefined && p.slot === "D/ST" ? String(p.name || "").replace(/\s*D\/ST$/, "") : short(p.name))}</b>${side !== "r" && st === "live" && g?.ball ? '<s class="fx-ball"></s>' : ""}${side === "r" ? nflLogo(p.nfl) : ""}</span><span class="fx-mc-g">${big !== undefined && st === "live" && p.line ? `<span class="fx-bx">${p.line.split(" · ").map((x, i, a2) => `<span class="fx-bxp">${esc(x)}${i < a2.length - 1 ? " ·" : ""}</span>`).join(" ")}</span> ` : ""}${gameLine(p)}${status(p)}</span><span class="fx-mc-s">${big !== undefined && st === "pre" && p.proj != null ? `<em class="fx-pjv"><small>proj</small> ${pts(p.proj)}</em>` : `<em>${star ? '<i class="fx-star" title="Biggest edge in the matchup">★</i>' : ""}${pts(p.pts || 0)}</em>${st === "done" || big !== undefined ? "" : `<small>${p.proj != null ? `proj ${pts(p.proj)}` : ""}</small>`}`}</span>${st === "live" && p.proj > 0 ? `<i class="fx-mc-pb${(p.pts || 0) >= p.proj ? " up" : ""}" style="--w:${Math.min(100, Math.max(3, ((p.pts || 0) / p.proj) * 100)).toFixed(0)}%"></i>` : ""}</div>`; };
  // Battle screen header: split cyan/purple panel, big scores, then
  // projections, then names; the leader's score lit.
  const vsHead = (L, Rt, oL, oR, fin, mid = "") => { const sa = Number(L?.points) || 0, sb = Number(Rt?.points) || 0, tp = (o) => o && (o.left || o.now) ? `${o.now ? `${o.now} live` : ""}${o.now && o.left ? " · " : ""}${o.left ? `${o.left} to play` : ""}` : fin ? "final" : "all played";
    const side = (t, o, k, lead) => `<div class="fx-bh ${k}${lead ? " lead" : ""}"><span class="fx-bh-id"><span class="fx-tlink" data-fxteam="${esc(t?.owner || "")}" role="button" aria-label="Open ${esc(t?.owner || "")}'s team">${badge(t)}</span><span class="fx-bh-n" data-fxteam="${esc(t?.owner || "")}" role="button"><b>${esc(t?.owner || "")}</b><small>${t?.record ? `${esc(t.record)} · ` : ""}${esc(t?.name || "")}</small></span></span><em>${pts(t?.points)}</em><span class="fx-bh-p">${fin ? (lead ? `<b class="w">WON</b> by ${pts(Math.abs(sa - sb))}` : sa === sb ? "TIED" : `LOST by ${pts(Math.abs(sa - sb))}`) : o && !o.left && !o.now ? `ALL PLAYED${lead ? ` · up ${pts(Math.abs(sa - sb))}` : sa === sb ? "" : ` · down ${pts(Math.abs(sa - sb))}`}` : `${o && !o.final ? `PROJ <b>${pts(o.exp)}</b> · ` : ""}${tp(o)}`}</span></div>`;
    return `<div class="fx-bhd">${side(L, oL, "a", sa > sb)}<span class="fx-bh-c"><i class="fx-bh-vs">${fin ? "FINAL" : "VS"}</i>${mid}</span>${side(Rt, oR, "b", sb > sa)}</div>`; };
  // Once every starter has played: the result in place of the odds.
  const finalMeter = (L, Rt) => { const a = Number(L?.points) || 0, b = Number(Rt?.points) || 0, n = 20, on = a + b ? Math.round((a / (a + b)) * n) : 10, w = a >= b ? L : Rt; return `<div class="fx-bm fin"><span class="fx-bm-l a${a > b ? " won" : ""}"><b>${a > b ? "W" : a < b ? "L" : "T"}</b><small>${esc(L?.owner || "")}</small></span><span class="fx-bm-m"><span class="fx-bm-s" role="img" aria-label="Final">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? "a" : "b"}"></i>`).join("")}</span><em>${a === b ? "FINAL · TIE" : `FINAL · ${esc(w?.owner || "")} WINS BY ${pts(Math.abs(a - b))}`}</em></span><span class="fx-bm-l b${b > a ? " won" : ""}"><b>${b > a ? "W" : a > b ? "L" : "T"}</b><small>${esc(Rt?.owner || "")}</small></span></div>`; };
  // Segmented win meter with each side's chance at its end.
  const battleMeter = (L, Rt, w) => { const n = 20, on = Math.round(Math.min(0.97, Math.max(0.03, w)) * n); return `<div class="fx-bm" title="Chance to win from live points plus each player's projection for what's left of his game, with less uncertainty as games run down"><span class="fx-bm-l a"><b>${pct(w)}</b><small>${esc(L?.owner || "")}</small></span><span class="fx-bm-s" role="img" aria-label="Win chance ${esc(L?.owner)} ${pct(w)}, ${esc(Rt?.owner)} ${pct(1 - w)}">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? "a" : "b"}${i === on - 1 ? " edge" : ""}"></i>`).join("")}</span><span class="fx-bm-l b"><b>${pct(1 - w)}</b><small>${esc(Rt?.owner || "")}</small></span></div>`; };
  // The remaining slot battle with the most projected points left on both sides.
  // Biggest swing left: each side's starter with the most projected
  // points still to come (any slot); the net says which way it leans.
  const keyBattle = (L, Rt) => { const top = (t) => (t?.starters || []).filter((p) => remaining(p) > 0).sort((x, y) => remaining(y) - remaining(x))[0]; const p = top(L), q = top(Rt); if (!p && !q) return ""; const rp = p ? remaining(p) : 0, rq = q ? remaining(q) : 0, net = rp - rq;
    const one = (x, k, r) => x ? `<span class="fx-kb-p ${k}" role="button" tabindex="0" data-fxkbi="${k === "a" ? "l" : "r"}:${((k === "a" ? L : Rt)?.starters || []).indexOf(x)}">${k === "b" ? `<em>+${pts(r)}</em>` : nflLogo(x.nfl)}<b>${esc(short(x.name))}</b>${k === "b" ? nflLogo(x.nfl) : `<em>+${pts(r)}</em>`}</span>` : `<span class="fx-kb-p ${k}"><small>all played</small></span>`;
    return `<div class="fx-kb"><span class="fx-kb-k">MOST POINTS LEFT<em>${Math.abs(net) < 0.5 ? "even" : `edge ${esc((net > 0 ? L : Rt)?.owner || "")} +${pts(Math.abs(net))}`}</em></span><div class="fx-kb-r">${one(p, "a", rp)}<i>VS</i>${one(q, "b", rq)}</div></div>`; };
  const mirror = (L, Rt, over, big) => { const a = L?.starters || [], b = Rt?.starters || [], n = Math.max(a.length, b.length); let rows = ""; const lw = (Number(L?.points) || 0) >= (Number(Rt?.points) || 0); let star = -1, sg = 0; if (over) for (let i = 0; i < n; i++) { const d = ((a[i]?.pts || 0) - (b[i]?.pts || 0)) * (lw ? 1 : -1); if (d > sg) { sg = d; star = i; } } for (let i = 0; i < n; i++) { const p = a[i], q = b[i], done = (x) => x && stOf(x) !== "pre"; const wa = done(p) && done(q) && (p.pts || 0) > (q.pts || 0), wb = done(p) && done(q) && (q.pts || 0) > (p.pts || 0); rows += `<div class="fx-mr" data-fxpi="${i}" data-fxl="${esc(L?.owner || "")}" data-fxr="${esc(Rt?.owner || "")}">${cell(p, "l", wa, star === i && lw, big ? big.has(p) : undefined)}<i class="fx-ms">${esc((p || q)?.slot || "")}</i>${cell(q, "r", wb, star === i && !lw, big ? big.has(q) : undefined)}</div>`; } return `<div class="fx-mir">${rows}</div>`; };
  const sparkline = (o) => {
    const wk = (data.weekly || []), mine = wk.filter((x) => x.owner === o).sort((a, b) => a.week - b.week);
    if (mine.length < 2) return "";
    const weeks = mine.map((x) => x.week), avg = weeks.map((w) => { const l = wk.filter((x) => x.week === w); return l.reduce((n, x) => n + x.points, 0) / (l.length || 1); });
    const all = [...mine.map((x) => x.points), ...avg], lo = Math.min(...all) - 5, hi = Math.max(...all) + 5, W = 300, H = 70;
    const hiW = mine.reduce((a, x) => (x.points > a.points ? x : a), mine[0]), loW = mine.reduce((a, x) => (x.points < a.points ? x : a), mine[0]);
    const xy = (i, v) => `${(i / (weeks.length - 1)) * (W - 8) + 4},${H - 4 - ((v - lo) / (hi - lo)) * (H - 8)}`;
    return `<svg class="fx-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(o)}'s weekly scores against the league average"><polyline class="avg" points="${avg.map((v, i) => xy(i, v)).join(" ")}"/><polyline class="mine" points="${mine.map((x, i) => xy(i, x.points)).join(" ")}"/>${mine.map((x, i) => { const op = wk.find((y) => y.week === x.week && y.owner === x.opponent); const r = op ? (x.points > op.points ? "w" : x.points < op.points ? "l" : "") : ""; const [cx, cy] = xy(i, x.points).split(","); return `<circle class="${r}" cx="${cx}" cy="${cy}" r="${x === hiW || x === loW ? 4 : 3}"><title>Week ${x.week}: ${pts(x.points)}${op ? ` vs ${esc(x.opponent)} ${pts(op.points)}` : ""}</title></circle>`; }).join("")}</svg><div class="fx-spk-wk">${mine.map((x, i) => `<span style="left:${((i / (weeks.length - 1)) * (W - 8) + 4) / W * 100}%" class="${x === hiW ? "hi" : x === loW ? "lo" : ""}">${x === hiW ? "BEST" : x === loW ? "LOW" : x.week}</span>`).join("")}</div>`;
  };
  const ownerCard = (o) => {
    const st = data.stats || {}, mine = (data.weekly || []).filter((x) => x.owner === o);
    if (!mine.length) return "";
    const best = [...mine].sort((a, b) => b.points - a.points)[0], worst = [...mine].sort((a, b) => a.points - b.points)[0];
    const od = st.odds?.[o], ap = st.allPlay?.[o], rg = (st.regret || []).find((x) => x.owner === o);
    return `<div class="fx-card">${sparkline(o)}<div class="fx-key"><span><i class="k-me"></i>${esc(o)}</span><span><i class="k-avg"></i>League average</span></div>
      <div class="fx-facts"><span><small>BEST</small><b>${pts(best.points)}</b><em>wk ${best.week}</em></span><span><small>WORST</small><b>${pts(worst.points)}</b><em>wk ${worst.week}</em></span><span><small>STREAK</small><b>${esc(st.streak?.[o] || "–")}</b></span>${od ? `<span><small>PLAYOFFS</small><b>${pct(od.playoffs)}</b></span>` : ""}${ap ? `<span><small>LUCK</small><b class="${ap.luck > 0 ? "up" : ap.luck < 0 ? "dn" : ""}">${ap.luck > 0 ? "+" : ""}${ap.luck}</b></span>` : ""}${rg ? `<span><small>BENCHED</small><b>${pts(rg.season)}</b></span>` : ""}</div></div>`;
  };

  // The team sheet: a full page over the tab for one owner.
  const insights = (o) => {
    const st = data.stats || {}, ti = st.teams?.[o], ap = st.allPlay?.[o], od = st.odds?.[o], rg = (st.regret || []).find((x) => x.owner === o);
    const s0 = (data.standings || []).find((r) => r.owner === o) || {}, out = [];
    const add = (kind, html) => out.push({ kind, html });
    if (ti?.ppg) { const d = Math.round((ti.ppg - ti.leagueAvg) * 10) / 10; add("ppg", `Scoring <b>${pts(ti.ppg)}</b> a game, ${d >= 0 ? `<b class="up">${pts(d)} above</b>` : `<b class="dn">${pts(-d)} below</b>`} the league average.`); }
    if (ti?.posRank) {
      const r = Object.entries(ti.posRank).filter(([, n]) => n), best = r.sort((a, b) => a[1] - b[1])[0], worst = [...r].sort((a, b) => b[1] - a[1])[0];
      if (best && worst && best[0] !== worst[0]) add("pos", `Strongest at <b>${esc(best[0])}</b> (${ord(best[1])} in the league), weakest at <b>${esc(worst[0])}</b> (${ord(worst[1])}).`);
    }
    if (ti?.topShare >= 0.3 && ti.topTwo?.length === 2) add("lean", `Leans on <b>${esc(ti.topTwo[0])}</b> and <b>${esc(ti.topTwo[1])}</b>: ${pct(ti.topShare)} of the roster's points.`);
    if (ap) add("luck", Math.abs(ap.luck) >= 1 ? `${ap.luck > 0 ? "Lucky" : "Unlucky"}: <b>${s0.wins}-${s0.losses}</b> but <b>${ap.apW}-${ap.apL}</b> against the whole league (luck <b class="${ap.luck > 0 ? "up" : "dn"}">${ap.luck > 0 ? "+" : ""}${ap.luck}</b>).` : `Record matches the scoring: <b>${ap.apW}-${ap.apL}</b> against the whole league.`);
    if (od) add("odds", `<b>${pct(od.playoffs)}</b> to make the playoffs, <b>${pct(od.bye)}</b> for a bye, <b class="gold">${pct(od.title)}</b> to win the title.`);
    if (ti?.sos?.rank && ti.sos.of > 1) { const r = ti.sos.rank; if (r <= 3 || r > ti.sos.of - 3) { const n = r <= 3 ? r : ti.sos.of - r + 1; add("sos", `${r <= 3 ? "Tough" : "Soft"} run-in: the ${n === 1 ? "" : `${ord(n)} `}${r <= 3 ? "hardest" : "easiest"} remaining schedule (${ti.sos.opponents.map(esc).join(", ")}).`); } }
    if (rg?.season) add("bench", `Left <b>${pts(rg.season)}</b> points on the bench${rg.worst ? `, most in week ${rg.worst.week} (${pts(rg.worst.left)})` : ""}.`);
    return out;
  };
  // The numbers behind an insight, shown when it is tapped.
  const tbl = (head, rows) => `<table class="fx-why"><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.map((r) => `<tr class="${r.me ? "me" : ""}">${r.c.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  const why = (kind, o) => {
    const st = data.stats || {}, T = st.teams || {}, owners = (data.standings || []).map((r) => r.owner);
    if (kind === "ppg") {
      const rows = owners.map((x) => ({ x, v: T[x]?.ppg || 0 })).sort((a, b) => b.v - a.v);
      const mine = (data.weekly || []).filter((w) => w.owner === o).sort((a, b) => a.week - b.week);
      return tbl(["#", "Owner", "Pts a game"], rows.map((r, i) => ({ me: r.x === o, c: [i + 1, esc(r.x), pts(r.v)] }))) + `<p class="fx-whyn">${esc(o)} by week: ${mine.map((w) => `wk${w.week} <b>${pts(w.points)}</b>`).join(" · ")}. League average ${pts(T[o]?.leagueAvg)}.</p>`;
    }
    if (kind === "pos") {
      const ti = T[o]; if (!ti) return "";
      return tbl(["Pos", "Points", "Rank", "League best"], Object.keys(ti.posPts).map((pos) => { const best = owners.map((x) => [x, T[x]?.posPts?.[pos] || 0]).sort((a, b) => b[1] - a[1])[0]; return { c: [esc(pos), pts(ti.posPts[pos]), ord(ti.posRank[pos]), `${esc(best[0])} ${pts(best[1])}`] }; })) + `<p class="fx-whyn">Season points of the top starters at each spot (QB1, RB1-2, WR1-2, TE1, K, D/ST).</p>`;
    }
    if (kind === "lean") {
      const r = data.rosters?.[o] || [], tot = r.reduce((n, p) => n + (p.season || 0), 0);
      return tbl(["Player", "Pts", "Share"], r.slice(0, 6).map((p) => ({ c: [esc(p.name), pts(p.season), pct(tot ? p.season / tot : 0)] })));
    }
    if (kind === "luck") {
      const rows = Object.values(st.allPlay || {}).sort((a, b) => b.luck - a.luck);
      return tbl(["Owner", "W-L", "All-play", "Exp W", "Luck"], rows.map((x) => { const s0 = (data.standings || []).find((r) => r.owner === x.owner) || {}; return { me: x.owner === o, c: [esc(x.owner), `${s0.wins}-${s0.losses}`, `${x.apW}-${x.apL}`, x.expWins, `${x.luck > 0 ? "+" : ""}${x.luck}`] }; })) + `<p class="fx-whyn">All-play: each week's score against all nine other teams. Expected wins = all-play win rate × games. Luck = real wins minus expected.</p>`;
    }
    if (kind === "odds") {
      const rows = Object.entries(st.odds || {}).sort((a, b) => b[1].title - a[1].title);
      return tbl(["Owner", "Playoffs", "Bye", "Title", "Seed"], rows.map(([x, v]) => ({ me: x === o, c: [esc(x), pct(v.playoffs), pct(v.bye), pct(v.title), v.avgSeed ?? "–"] }))) + `<p class="fx-whyn">The rest of the regular season and the bracket played 4,000 times, each team scoring from its own average and spread (pulled toward the league average early on). Top ${st.playoffTeams || 6} make it.</p>`;
    }
    if (kind === "sos") {
      const ti = T[o]; if (!ti?.sos) return "";
      return tbl(["Week", "Opponent", "Their pts a game"], (data.remaining || []).filter((g) => g.home === o || g.away === o).map((g) => { const op = g.home === o ? g.away : g.home; return { c: [g.week, esc(op), pts(T[op]?.ppg)] }; })) + `<p class="fx-whyn">Average opponent ${pts(ti.sos.avgOpp)} a game: ${ord(ti.sos.rank)} toughest of ${ti.sos.of}.</p>`;
    }
    if (kind === "bench") {
      const reg = data.regret || {};
      return tbl(["Week", "Played", "Best", "Left"], Object.keys(reg).map(Number).sort((a, b) => a - b).filter((w) => reg[w][o]).map((w) => { const x = reg[w][o]; return { c: [w, pts(x.points), pts(x.best), pts(Math.max(0, x.best - x.points))] }; })) + `<p class="fx-whyn">Best = the highest lineup the roster allowed that week. Weeks start from when the app began tracking lineups.</p>`;
    }
    return "";
  };
  let insOpen = null;

  // The best lineup this week: fill each starting slot with the highest
  // average player who can play it, skipping byes and anyone OUT, on IR,
  // doubtful or suspended. Rarest slots first; FLEX takes RB, WR or TE.
  const unavailable = (p) => (Object.keys(nfl).length > 4 && p.nfl && !nfl[String(p.nfl).toUpperCase()]) || ["OUT", "INJURY_RESERVE", "DOUBTFUL", "SUSPENSION", "PUP"].includes(p.injury);
  const optimal = (roster) => {
    const order = ["QB", "K", "D/ST", "TE", "RB", "WR", "FLEX"];
    const slots = roster.filter((p) => p.slot !== "BE" && p.slot !== "IR").map((p) => p.slot);
    const pool = roster.filter((p) => !unavailable(p)).sort((a, b) => b.avg - a.avg), used = new Set(), lineup = [];
    for (const slot of [...slots].sort((a, b) => order.indexOf(a) - order.indexOf(b))) {
      const pick = pool.find((p) => !used.has(p) && (slot === "FLEX" ? ["RB", "WR", "TE"].includes(p.pos) : p.pos === slot));
      if (pick) used.add(pick);
      lineup.push({ slot, p: pick || null });
    }
    return { lineup, used };
  };
  const rosterHtml = (o) => {
    const r = data.rosters?.[o] || [];
    if (!r.length) return `<p class="fx-note">The roster shows after the next ESPN pull.</p>`;
    const order = ["QB", "RB", "WR", "TE", "FLEX", "D/ST", "K"];
    const { lineup, used } = optimal(r);
    const starting = (p) => p.slot !== "BE" && p.slot !== "IR";
    const row = (slot, p) => {
      if (!p) return `<li class="gap"><i>${esc(slot)}</i><span></span><span>No one available</span><b></b><em></em></li>`;
      const tag = used.has(p) && !starting(p) ? `<s class="go">START</s>` : !used.has(p) && starting(p) ? `<s class="sit">SIT</s>` : "";
      return `<li class="${used.has(p) ? "" : "out"}"><i>${esc(slot)}</i>${nflLogo(p.nfl) || "<span></span>"}<span class="fx-pn"><span class="fx-pt">${esc(p.name)}</span>${status(p)}${tag}</span><b>${pts(p.season)}</b><em>${pts(p.avg)}</em></li>`;
    };
    const best = lineup.sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
    const rest = r.filter((p) => !used.has(p)).sort((a, b) => (unavailable(a) - unavailable(b)) || b.avg - a.avg);
    const swaps = r.filter((p) => used.has(p) && !starting(p)).length;
    return `<p class="fx-note">${swaps ? `Best lineup by average, byes and injuries left out: <b>${swaps} change${swaps === 1 ? "" : "s"}</b> from what is set on ESPN.` : "What is set on ESPN is already the best lineup by average."}</p>
      <div class="fx-rh"><span></span><span>SEASON</span><span>AVG</span></div><ol class="fx-ro">${best.map((x) => row(x.slot, x.p)).join("")}</ol>
      <div class="fx-k2 fx-bench">BENCH</div><ol class="fx-ro bench">${rest.map((p) => row(p.pos, p)).join("")}</ol>`;
  };
  const posBars = (o) => {
    const ti = data.stats?.teams?.[o]; if (!ti?.posRank) return "";
    const n = (data.standings || []).length || 10;
    return `<div class="fx-pos">${Object.entries(ti.posRank).map(([pos, r]) => `<span class="${r <= 3 ? "up" : r > n - 3 ? "dn" : ""}"><small>${esc(pos)}</small><b>${ord(r)}</b></span>`).join("")}</div>`;
  };
  const oddsLine = (o) => {
    const oh = data.oddsHist || {}, wks = Object.keys(oh).map(Number).sort((a, b) => a - b);
    const pace = data.history?.pace?.find((x) => x.owner === o);
    const lines = [...(data.history?.before || []), ...(data.history?.record || [])].filter((x) => x.owner === o).map((x) => x.line || x.text);
    let chart = "";
    if (wks.length >= 2) {
      const v = wks.map((w) => oh[w][o] || 0), W = 300, H = 50, hi = Math.max(0.05, ...v);
      const xy = (i, x) => `${(i / (wks.length - 1)) * (W - 8) + 4},${H - 4 - (x / hi) * (H - 8)}`;
      chart = `<svg class="fx-spark odds" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Title chance by week"><polyline class="mine" points="${v.map((x, i) => xy(i, x)).join(" ")}"/></svg><p class="fx-note">Title chance by week: ${pct(v[0])} in week ${wks[0]}, ${pct(v[v.length - 1])} now.</p>`;
    }
    return `${lines.length || pace ? `<div class="fx-k2">AGAINST HISTORY</div><ul class="fx-ins">${lines.map((t) => `<li>${esc(t)}</li>`).join("")}${pace ? `<li>On pace for <b>${pts(pace.pf)}</b> points (${ord(pace.pfRank)} of ${pace.of} seasons ever) and <b>${pace.wins}</b> wins.</li>` : ""}</ul>` : ""}${chart ? `<div class="fx-k2">TITLE CHANCE</div>${chart}` : ""}`;
  };
  // The owner's league career: titles, finals, all-time record.
  const careerHtml = (o) => {
    const c = data.careers?.[o]; if (!c) return "";
    const tiles = c.years.map((y) => `<span class="${y.result === "champion" ? "gold" : y.finish <= 3 ? "pod" : ""}" title="${y.year}: ${ord(y.finish)} of ${y.of}"><small>'${String(y.year).slice(2)}</small><b>${y.finish}</b></span>`).join("");
    return `<p class="fx-cv">${c.titles ? `<b class="gold">${c.titles}× CHAMP</b>` : `<b>NO TITLES YET</b>`}<i></i><b>${c.finals}</b> final${c.finals === 1 ? "" : "s"}<i></i><b>${c.wins}-${c.losses}</b> all time</p><div class="fx-k2">FINISH BY SEASON</div><div class="fx-fin">${tiles}</div>`;
  };
  // Where the owner stands in the playoff race, in words.
  const pathLine = (o) => {
    const st = [...(data.standings || [])].sort((a, b) => a.rank - b.rank), P = data.playoffTeams || 6;
    const me0 = st.find((x) => x.owner === o); if (!me0 || st.length <= P) return "";
    const rem = (data.remaining || []).filter((g) => g.home === o || g.away === o).length;
    const lastIn = st[P - 1], firstOut = st[P], g = (n) => `${n} game${n === 1 ? "" : "s"}`;
    let t;
    if (me0.rank <= P) {
      const lead = me0.wins - firstOut.wins;
      t = lead > rem ? `<b class="up">Clinched</b> a playoff spot.` : lead > 0 ? `In at <b>${ord(me0.rank)}</b>, ${g(lead)} clear of ${owner(firstOut.owner)} (${ord(P + 1)}) with ${rem} to play.` : `In at <b>${ord(me0.rank)}</b> but level on wins with ${owner(firstOut.owner)} (${ord(P + 1)}); points decide it. ${rem} to play.`;
    } else {
      const back = lastIn.wins - me0.wins;
      t = me0.wins + rem < lastIn.wins ? `<b class="dn">Out of the race:</b> can't catch ${owner(lastIn.owner)} (${ord(P)}) with ${rem} to play.` : back >= rem ? `<b class="dn">Must win out</b> (${rem} left) and needs ${owner(lastIn.owner)} (${ord(P)}) to slip.` : back > 0 ? `${g(back)} behind ${owner(lastIn.owner)} for the last spot (${ord(P)}) with ${rem} to play.` : `Level on wins with ${owner(lastIn.owner)} for the last spot (${ord(P)}); points decide it. ${rem} to play.`;
    }
    return `<div class="fx-k2">PLAYOFF PATH</div><p class="fx-path">${t}</p>`;
  };
  // Season standouts from the roster: the best, the weakest starter, the bench gem.
  const standouts = (o) => {
    const r = data.rosters?.[o] || []; if (!r.length) return "";
    const start = r.filter((p) => !/^(BE|IR)$/.test(p.slot)), bench = r.filter((p) => p.slot === "BE");
    const mvp = [...r].sort((a, b) => (b.season || 0) - (a.season || 0))[0];
    const dead = start.filter((p) => !/^(K|D\/ST)$/.test(p.pos)).sort((a, b) => (a.avg || 0) - (b.avg || 0))[0];
    const gem = bench.sort((a, b) => (b.avg || 0) - (a.avg || 0))[0];
    const one = (k, p, v, cls) => (p ? `<span class="${cls}"><small>${k}</small>${nflLogo(p.nfl)}<b>${esc(p.name)}</b><em>${v}</em></span>` : "");
    return `<div class="fx-k2">STANDOUTS</div><div class="fx-std">${one("MVP", mvp, `${pts(mvp?.season)} pts`, "mvp")}${one("DEAD WEIGHT", dead, `${pts(dead?.avg)} a game`, "dw")}${one("BENCH GEM", gem, `${pts(gem?.avg)} a game`, "gem")}</div>`;
  };
  async function openTeam(o) {
    if (!data) return;
    if (!Object.keys(nfl).length) await load(true);
    document.getElementById("fx-team")?.remove();
    const st = data.stats || {}, s0 = (data.standings || []).find((r) => r.owner === o) || {}, t = { ...(data.teams?.[o] || {}), owner: o };
    const pw = (st.power || []).find((x) => x.owner === o);
    const m = document.createElement("div");
    m.id = "fx-team"; m.className = "fx-team"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", `${o}'s team`);
    m.innerHTML = `<div class="fx-tcard">
      <div class="fx-thead">${badge(t)}<span class="fx-nm"><b>${esc(t.name || o)}</b><small>${esc(o)}</small></span><button type="button" class="fx-x" data-fxx="1" aria-label="Close">✕</button></div>
      <div class="fx-facts top"><span><small>RECORD</small><b>${s0.wins ?? 0}-${s0.losses ?? 0}</b><em>${s0.rank ? ord(s0.rank) : ""}</em></span><span><small>POWER</small><b>${pw ? ord(pw.rank) : "–"}</b><em>${pw?.move ? (pw.move > 0 ? `▲${pw.move}` : `▼${-pw.move}`) : ""}</em></span><span><small>PLAYOFFS</small><b>${st.odds?.[o] ? pct(st.odds[o].playoffs) : "–"}</b><em>${st.streak?.[o] || ""}</em></span></div>
      ${careerHtml(o)}
      <div class="fx-k2">INSIGHTS</div><ul class="fx-ins">${insights(o).map((x) => `<li class="tap${insOpen === x.kind ? " open" : ""}" data-fxins="${x.kind}" role="button" tabindex="0"><span>${x.html}</span>${insOpen === x.kind ? why(x.kind, o) : ""}</li>`).join("")}</ul>
      <div class="fx-k2">BY POSITION · LEAGUE RANK</div>${posBars(o)}
      ${pathLine(o)}
      ${standouts(o)}
      ${oddsLine(o)}
      <div class="fx-k2">WEEK BY WEEK</div>${sparkline(o)}<div class="fx-key"><span><i class="k-me"></i>${esc(o)}</span><span><i class="k-avg"></i>League average</span></div>
      <div class="fx-k2">ROSTER</div>${rosterHtml(o)}
      <button type="button" class="fx-askt" data-fxaskt="1"><img src="assets/images/chief/chief2-96.webp" alt=""><span>Ask the Chief about ${esc(o)}'s season</span><i>▸</i></button>
    </div>`;
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-fxx]")) { insOpen = null; return m.remove(); }
      if (e.target.closest("[data-fxaskt]")) {
        insOpen = null; m.remove();
        // Straight into the Ask Chief chat with the question asked (the old
        // archive box sits below the page, so the answer was off screen).
        const ask = `How is ${o}'s fantasy season going, and what are their playoff chances?`;
        if (window.__weekAskSend) { window.__weekAskSend(ask); try { window.noteUse?.("fantasy-ask-team", o); } catch {} return; }
        const f = document.getElementById("archive-ask"), q = document.getElementById("archive-q");
        if (f && q) { q.value = ask; q.dispatchEvent(new Event("input", { bubbles: true })); f.scrollIntoView({ behavior: "smooth", block: "center" }); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", { cancelable: true })); }
        try { window.noteUse?.("fantasy-ask-team", o); } catch {}
        return;
      }
      const li = e.target.closest("[data-fxins]");
      if (li) { const k = li.dataset.fxins, top = m.querySelector(".fx-tcard").scrollTop; insOpen = insOpen === k ? null : k; try { window.noteUse?.("fantasy-insight", k); } catch {} openTeam(o).then(() => { const c = document.querySelector("#fx-team .fx-tcard"); if (c) c.scrollTop = top; }); }
    });
    document.body.appendChild(m);
    try { window.noteUse?.("fantasy-team", o); } catch {}
  }

  // "Connie 6-11 Jake" -> "Jake leads 11-6"; "Connie 3-0 Jake" -> "Connie 3-0".
  // Every meeting, regular season and playoffs together: "Jake leads 17-8".
  const allTime = (h, plate) => { const w = {}; for (const t of [h?.regularSeason, h?.playoffs]) { const m = String(t || "").match(/^(\S+) (\d+)-(\d+) (\S+)$/); if (m) { w[m[1]] = (w[m[1]] || 0) + +m[2]; w[m[4]] = (w[m[4]] || 0) + +m[3]; } } const [a, b] = Object.keys(w); if (plate && a && b) { const l = plate in w ? plate : a, r = l === a ? b : a; return `<i>H2H</i><strong aria-label="All time ${esc(l)} ${w[l]}, ${esc(r)} ${w[r]}"><span class="${w[l] >= w[r] ? "hi" : ""}">${w[l]}</span>–<span class="${w[r] >= w[l] ? "hi" : ""}">${w[r]}</span></strong>`; } return a && b ? leadOf(`${a} ${w[a]}-${w[b]} ${b}`) : leadOf(h?.regularSeason); };
  // The rivalry in one line, for any card: a title-game meeting first,
  // else the all-time series and who has won the last few.
  // The all-time series in one line, counting this week's game once it is
  // over: "Overall: Robert leads 2-1".
  const rivalry = (h, a, b, sa = 0, sb = 0, done = false) => {
    if (!h || !a || !b) return "";
    const w = {}; for (const t of [h.regularSeason, h.playoffs]) { const m = String(t || "").match(/^(\S+) (\d+)-(\d+) (\S+)$/); if (m) { w[m[1]] = (w[m[1]] || 0) + +m[2]; w[m[4]] = (w[m[4]] || 0) + +m[3]; } }
    let wa = w[a] || 0, wb = w[b] || 0; if (!wa && !wb && !(sa + sb)) return "";
    if (done && sa !== sb) { if (sa > sb) wa++; else wb++; } const v = "";
    const hi = Math.max(wa, wb), lo = Math.min(wa, wb), lead = wa > wb ? a : b;
    // Second line: the series' best twist (a title-game meeting, a run, the last meeting).
    const fin = (h.championshipGames || []).slice().sort((x, y) => y.year - x.year)[0], g = h.games || [];
    let run = 0; const last = g[0]?.winner; for (const x of g) { if (x.winner === last) run++; else break; }
    // A run of 3+, then the series' biggest rout (this week's if it beats it), then a title-game meeting, then the playoff record.
    const po = String(h.playoffs || "").match(/^(\S+) (\d+)-(\d+) (\S+)$/), poTxt = po && +po[2] + +po[3] ? (+po[2] === +po[3] ? `Playoffs: split ${po[2]}-${po[3]}` : `Playoffs: ${esc(+po[2] > +po[3] ? po[1] : po[4])} ${Math.max(+po[2], +po[3])}-${Math.min(+po[2], +po[3])}`) : "";
    const big = g.filter((x) => Number.isFinite(x.w) && Number.isFinite(x.l)).sort((x, y) => (y.w - y.l) - (x.w - x.l))[0], m0 = Math.abs(sa - sb);
    const bigTxt = sa !== sb && (done || m0 >= 40) && (!big || m0 > big.w - big.l) ? `${done ? "Series-record rout" : "Series-record rout pace"}: +${Math.round(m0)}` : big ? `Biggest rout: ${esc(big.winner)} +${Math.round(big.w - big.l)} ('${String(big.year).slice(2)})` : "";
    // Mixed across the page: each card takes the first kind (in this order)
    // no earlier card has used, so not every card says the same thing.
    const cand = [["run", run >= 3 ? `${esc(last)} won the last ${run}` : ""], ["rout", bigTxt], ["final", fin ? `${esc(fin.winner)} won the ${fin.year} final` : ""], ["po", poTxt]].filter((x) => x[1]);
    const pick = cand.find((x) => !rivUsed.has(x[0])) || cand[0]; if (pick) rivUsed.add(pick[0]);
    const twist = pick ? pick[1] : "";
    return `<span class="fx-riv-s">Overall: ${wa === wb ? `tied ${hi}-${lo}` : `<b>${esc(lead)}</b> leads ${hi}-${lo}`}</span>${twist ? `<span class="fx-riv-t">${twist}</span>` : ""}`;
  };


  const leadOf = (t) => { const m = String(t || "").match(/^(\S+) (\d+)-(\d+) (\S+)$/); if (!m) return esc(t || ""); const [, a, x, y, b] = m, X = +x, Y = +y; return X === Y ? `tied ${X}-${Y}` : X > Y ? `<b>${esc(a)}</b> leads ${X}-${Y}` : `<b>${esc(b)}</b> leads ${Y}-${X}`; };
  // Each chip opens the games behind it: every regular-season meeting, the
  // playoff ones, a final, or the last few.
  const h2hLine = (h, mid) => {
    const parts = [["reg", `<i>H2H</i> ${leadOf(h.regularSeason).replace(" leads ", " ")}`]];
    if (h.playoffs) parts.push(["po", `<i>PO</i> ${leadOf(h.playoffs).replace(" leads", "")}`]);
    for (const c of h.championshipGames || []) parts.push([`final-${c.year}`, `<i>'${esc(String(c.year).slice(2))} FINAL</i> <b>${esc(c.winner)}</b>`]);
    const lm = String(h.lastMeeting || "").match(/^(\d{4}) week (\d+): (\S+) ([\d.]+)-([\d.]+)/);
    if (lm) parts.push(["last", `<i>LAST</i> <b>${esc(lm[3])}</b> +${pts(lm[4] - lm[5])}`]);
    const g = h.games || [], k = chipOpen?.mid === mid ? chipOpen.k : null;
    const chips = parts.map(([id, x]) => `<span class="fx-chip${g.length ? " tap" : ""}${k === id ? " on" : ""}"${g.length ? ` data-fxchip="${id}" data-mid="${mid}" role="button" tabindex="0"` : ""}>${x}</span>`).join("");
    if (!k) return chips;
    const list = k === "reg" ? g.filter((x) => !x.playoff) : k === "po" ? g.filter((x) => x.playoff) : k === "last" ? g.slice(0, 5) : g.filter((x) => x.playoff && String(x.year) === k.slice(6));
    const table = tbl(["Year", "Wk", "Winner", "Score"], list.map((x) => ({ me: x.winner === me(), c: [x.year, `${x.week}${x.playoff ? " P" : ""}`, esc(x.winner), `${pts(x.w)}–${pts(x.l)}`] })));
    return `${chips}<div class="fx-chipt">${table}${k === "last" && g.length > 5 ? `<p class="fx-whyn">Last five of ${g.length} meetings.</p>` : ""}${list.some((x) => x.playoff) ? `<p class="fx-whyn">P = playoff week.</p>` : ""}</div>`;
  };
  // The players still to play who will decide a matchup: each side's
  // biggest projection not yet in the books.
  const swing = (m) => {
    if (m.final) return "";
    const top = (t) => (t?.starters || []).filter((p) => toPlay(p) === true || live(p)).sort((a, b) => remaining(b) - remaining(a))[0];
    const a = top(m.away), b = top(m.home);
    if (!a && !b) return "";
    const one = (p) => (p ? `${nflLogo(p.nfl)}<b>${esc(p.name)}</b>${p.proj != null ? `<em>proj ${pts(p.proj)}</em>` : ""}` : "<em>all played</em>");
    return `<div class="fx-ctx"><small>BIGGEST LEFT</small><p class="fx-sw"><span>${one(a)}</span><i>vs</i><span>${one(b)}</span></p></div>`;
  };
  // This week's best and worst starters across the league.
  const performers = () => {
    const all = [];
    for (const m of data.live?.matchups || []) for (const t of [m.away, m.home]) for (const p of t?.starters || []) all.push({ ...p, owner: t.owner });
    const played = all.filter((p) => { const g = gameOf(p); return g && (g.state === "post" || g.done || g.state === "in"); });
    if (played.length < 3) return "";
    const top = [...played].sort((a, b) => b.pts - a.pts).slice(0, 5);
    const done = played.filter((p) => { const g = gameOf(p); return g && (g.state === "post" || g.done) && p.proj; });
    const bust = done.sort((a, b) => (a.pts - a.proj) - (b.pts - b.proj))[0];
    return `<div class="fx-sec"><span class="fx-k2">TOP PERFORMERS · WEEK ${esc(data.live.week)}</span><ul class="fx-aw fx-perf">${top.map((p, i) => `<li data-fxteam="${esc(p.owner || "")}" role="button" aria-label="Open ${esc(p.owner || "")}'s team"><small>${i + 1}</small><b>${esc(p.name)}</b><span>${nflLogo(p.nfl)} ${pts(p.pts)} · ${esc(p.owner)}</span></li>`).join("")}${bust && bust.pts < bust.proj - 5 ? `<li class="bust"><small>BUST</small><b>${esc(bust.name)}</b><span>${pts(bust.pts)} of ${pts(bust.proj)} projected · ${esc(bust.owner)}</span></li>` : ""}</ul></div>`;
  };
  // An achievement row: the headline (record or pace) big, the context under it.
  const achCut = (t) => { const d = String(t).split(" · "); if (d.length > 1) return [d[0], d.slice(1).join(" · ")]; const m = String(t).match(/^(.*?)(?::\s|\s\(|,\s)(.*)$/); return m ? [m[1], m[2].replace(/\)$/, "")] : [String(t), ""]; };
  const achHead = (t) => achCut(t)[0], achRest = (t) => { const r = achCut(t)[1]; return r ? r[0].toUpperCase() + r.slice(1) : ""; };
  // Twelve years of BroChiefs history against this season.
  const historyHtml = () => {
    const h = data.history; if (!h) return "";
    const rows = [...(h.before || []).filter((x) => x.kind !== "pace" && !((h.odds || []).some((y) => y.n) && ["hot", "cold", "rare"].includes(x.kind))).map((x) => ({ o: x.owner, t: x.line, k: x.kind, why: x.why })), ...(h.record || []).filter((x) => !x.book).filter((x) => !((h.pace || []).length && /^on pace for [\d.]+ points/.test(x.text))).filter((x) => { const m = String(x.text).match(/is the (\d+)(?:st|nd|rd|th) best week ever/); return !m || Number(m[1]) <= 5; }).map((x) => ({ o: x.owner, t: x.text, k: "rec", why: x.why }))];
    // Everyone's points pace in one compact card (not a row each): owner,
    // pace and where it would rank among every season ever.
    const pc = [...(h.pace || [])].sort((a, b) => b.pf - a.pf);
    const paceCard = pc.length ? `<li class="pace tap" data-fxbd="pf" role="button" tabindex="0"><span class="fx-ach"><i aria-hidden="true">◆</i><span class="fx-ach-m"><span class="fx-ach-h"><b>${inPO() ? "Final season points" : "Season pace"}</b></span><small>${inPO() ? "Regular season" : "Points pace"} · rank among ${pc[0].of} seasons ever</small></span></span><ol class="fx-pace">${pc.map((x) => `<li${x.owner === me() ? ' class="me"' : ""}><b>${esc(x.owner)}</b><span>${Math.round(x.pf)}</span><em class="${x.pfRank <= 5 ? "gd" : ""}">${ord(x.pfRank)}</em><i class="fx-pb" style="--w:${(12 + 88 * (x.pf - pc[pc.length - 1].pf) / Math.max(1, pc[0].pf - pc[pc.length - 1].pf)).toFixed(0)}%"></i></li>`).join("")}</ol></li>` : "";
    // One owner's lines together, record-breakers first.
    const firstAt = {}; rows.forEach((r, i) => { if (!(r.o in firstAt)) firstAt[r.o] = r.k === "rec" ? -1 : i; else if (r.k === "rec") firstAt[r.o] = Math.min(firstAt[r.o], -1); });
    rows.sort((a, b) => firstAt[a.o] - firstAt[b.o] || (a.o === b.o ? 0 : a.o.localeCompare(b.o)));
    // What each record has meant before: past seasons at the same record
    // after this many weeks, how many made the playoffs and won the title.
    // RECORD BOOK: a new all-time week (with the mark it beat) and a wins
    // record chase as a progress strip.
    const bk = (h.record || []).filter((x) => x.book), wkB = inPO() ? null : bk.find((x) => x.book.kind === "week"), wnB = inPO() ? null : bk.find((x) => x.book.kind === "wins"); // the wins chase is over once the playoffs start
    const book = wkB || wnB ? `<div class="fx-book"><div class="fx-book-h"><span>BROCHIEFS RECORD BOOK</span><i>🏆</i></div>${wkB ? `<div class="fx-book-new"><span class="fx-book-k">${wkB.book.live && !(() => { const mm = (data.live?.matchups || []).find((m) => m.away?.owner === wkB.owner || m.home?.owner === wkB.owner); if (!mm) return false; const t = mm.away?.owner === wkB.owner ? mm.away : mm.home, o = outlook(t); return !((o.left || 0) + (o.now || 0)); })() ? "ON PACE FOR A NEW ALL-TIME RECORD" : "NEW ALL-TIME RECORD"}</span><b>${pts(wkB.book.value)}</b><small><b>${esc(wkB.owner)}</b> · Highest scoring week</small><div class="fx-book-prev"><span>Previous: ${esc(wkB.book.prevOwner)} · ${pts(wkB.book.prevValue)}</span><em>+${pts(wkB.book.value - wkB.book.prevValue)} PTS</em></div></div>` : ""}${wnB ? (() => { const x = wnB.book, have = x.wins ?? 0, need = Math.max(0, x.record - have); return `<div class="fx-book-w"><div class="fx-book-wh"><span class="fx-book-k">RECORD WATCH</span><small>${esc(wnB.owner)}</small></div><div class="fx-book-wr"><b>${have}/${x.record}</b><span><span class="fx-book-strip" style="--n:${x.record}">${Array.from({ length: x.record }, (_, i) => `<i class="${i < have ? "on" : ""}"></i>`).join("")}</span><small>${need ? `${need} win${need === 1 ? "" : "s"} to tie the record · on pace for ${x.pace}` : "Record tied"}</small></span></div><small class="fx-book-hold">Record holder: ${esc(x.holder)} · ${esc(x.year)}</small></div>`; })() : ""}</div>` : "";
    // HISTORY SAYS: every record in the league now (grouped), how often a
    // team at it after this many weeks has made the playoffs, yours lit.
    // Observed rates from the archive, not predictions (small samples).
    const grp = {}; for (const x of h.odds || []) if (x.n) (grp[x.record] ||= { ...x, owners: [] }).owners.push(x.owner);
    const gl = Object.values(grp).sort((a, b) => Number(b.record.split("-")[0]) - Number(a.record.split("-")[0])), mineG = gl.find((g) => g.owners.includes(me()));
    const rate = (g) => (g.of ? g.playoffs / g.of : 0);
    const oddsCard = gl.length && !inPO() ? `<div class="fx-hsay"><span class="fx-hsay-k">HISTORY SAYS…</span>${mineG ? `<b class="fx-hsay-q">Can you survive at ${esc(mineG.record)}?</b><div class="fx-hsay-top"><b>${Math.round(rate(mineG) * 100)}%</b><span>Made the playoffs<small>${mineG.playoffs} of ${mineG.of} teams at ${esc(mineG.record)} after week ${esc(h.week)}</small></span></div>` : ""}<div class="fx-hsay-th"><span>RECORD</span><span>MADE PLAYOFFS</span></div>${gl.map((g) => { const r = rate(g), me0 = g === mineG; return `<div class="fx-hsay-r${me0 ? " me" : ""}"><b>${esc(g.record)}</b><i><u class="${r >= 0.75 ? "hi" : r <= 0.25 ? "lo" : "md"}" style="width:${Math.max(2, r * 100).toFixed(0)}%"></u></i><span>${Math.round(r * 100)}%</span><small>${me0 ? "YOU" : `n=${g.n}`}</small></div>`; }).join("")}${mineG ? `<details class="fx-hsay-ls"><summary><span class="fx-hsay-k">${mineG.titles ? "THE LONG SHOT" : "CURSE WATCH"}</span><p>${mineG.titles ? `${mineG.titles === 1 ? "One" : mineG.titles} of ${mineG.n} teams sitting at ${esc(mineG.record)} after week ${esc(h.week)} went on to win the title.` : `None of the ${mineG.n} teams at ${esc(mineG.record)} after week ${esc(h.week)} has won the title.`}</p></summary>${(mineG.past || []).length ? `<ul class="fx-hsay-past">${mineG.past.map((y) => `<li class="${y.end}"><b>${esc(y.year)}</b><span>${esc(y.owner)}</span><em>${y.end === "champ" ? "🏆 Won the title" : y.end === "playoffs" ? "Made the playoffs" : y.end === "out" ? "Missed the playoffs" : "—"}</em></li>`).join("")}</ul>` : `<p class="fx-hsay-none">The list fills in after the next refresh.</p>`}</details>` : ""}</div>` : "";
    // Streaks of three or more now, against the longest in league history.
    const sr = h.streakRec || {}, sk = h.streaks || [];
    const streakCard = sk.length ? `<li class="pace tap" data-fxbd="won" role="button" tabindex="0"><span class="fx-ach"><i aria-hidden="true">◆</i><span class="fx-ach-m"><span class="fx-ach-h"><b>Streaks</b></span><small>Record: ${sr.won?.n ? `won ${sr.won.n} straight (${esc(sr.won.owner)}, ${esc(sr.won.year)})` : ""}${sr.lost?.n ? ` · lost ${sr.lost.n} (${esc(sr.lost.owner)}, ${esc(sr.lost.year)})` : ""}</small></span></span><ol class="fx-pace fx-strk">${sk.map((x) => { const rec = x.won ? sr.won?.n : sr.lost?.n, away = rec ? rec - x.n : null; return `<li${x.owner === me() ? ' class="me"' : ""}><b data-fxbd="${x.won ? "won" : "lost"}">${esc(x.owner)}</b><span class="${x.won ? "up" : "dn"}">${x.won ? "W" : "L"}${x.n}</span><em>${away == null ? "" : away < 0 ? "a new record" : away === 0 ? "ties the record" : `${away} from the record`}</em>${rec ? `<i class="fx-pb ${x.won ? "up" : "dn"}" style="--w:${Math.min(100, (x.n / rec) * 100).toFixed(0)}%"></i>` : ""}</li>`; }).join("")}</ol></li>` : "";
    // Best weeks this season: the five highest regular season scores.
    const regN = data.regularSeasonWeeks || 13, bw = [...(data.weekly || [])].filter((w) => Number(w.week) <= regN && Number(w.points) > 0).sort((a, b) => b.points - a.points).slice(0, 5);
    const bestCard = bw.length ? `<li class="pace tap" data-fxbd="weeks" role="button" tabindex="0"><span class="fx-ach"><i aria-hidden="true">◆</i><span class="fx-ach-m"><span class="fx-ach-h"><b>Best weeks this season</b></span><small>Top five single week scores</small></span></span><ol class="fx-pace fx-strk">${bw.map((w, i) => `<li${w.owner === me() ? ' class="me"' : ""}><b>${i + 1}. ${esc(w.owner)}</b><span>${pts(w.points)}</span><em>WK ${esc(w.week)}</em><i class="fx-pb gd" style="--w:${((w.points / bw[0].points) * 100).toFixed(0)}%"></i></li>`).join("")}</ol></li>` : "";
    // Rivalries: all-time regular season head to head, this season's games added.
    const rv = rivalsAll();
    const lop = rv.filter((x) => x.n >= 8).sort((a, b) => b.lead - a.lead || b.n - a.n).slice(0, 3), cls = rv.filter((x) => x.n >= 12).sort((a, b) => Math.abs(a.w - a.l) - Math.abs(b.w - b.l) || b.n - a.n).slice(0, 2);
    const rvRow = (x, tag) => `<li${[x.a, x.b].includes(me()) ? ' class="me"' : ""}><b>${esc(x.a)} <small>vs</small> ${esc(x.b)}</b><span class="${tag}">${x.w}-${x.l}</span><em>${tag === "up" ? `${Math.round((x.w / x.n) * 100)}%` : x.w === x.l ? "dead even" : "nearly even"}</em></li>`;
    const rivalCard = lop.length ? `<li class="pace tap" data-fxbd="rivals" role="button" tabindex="0"><span class="fx-ach"><i aria-hidden="true">◆</i><span class="fx-ach-m"><span class="fx-ach-h"><b>Rivalries</b></span><small>All-time head to head · most lopsided and closest</small></span></span><ol class="fx-pace fx-strk">${lop.map((x) => rvRow(x, "up")).join("")}${cls.map((x) => rvRow(x, "")).join("")}</ol></li>` : "";
    // Heartbreaks and steals this season, and the draft's steals and busts.
    const sg = seasonGames(), hb3 = [...sg].sort((a, b) => b.l - a.l).slice(0, 3), st2 = [...sg].sort((a, b) => a.w - b.w).slice(0, 2);
    const gRow = (o, v, sub, cls, k) => `<li data-fxbd="${k}"${o === me() ? ' class="me"' : ""}><b>${esc(o)}</b><span class="${cls}">${pts(v)}</span><em>${sub}</em></li>`;
    const heartCard = hb3.length ? `<li class="pace tap" data-fxbd="heart" role="button" tabindex="0"><span class="fx-ach"><i aria-hidden="true">◆</i><span class="fx-ach-m"><span class="fx-ach-h"><b>Heartbreaks and steals</b></span><small>Most points in a loss · fewest in a win</small></span></span><ol class="fx-pace fx-strk">${hb3.map((g) => gRow(g.loser, g.l, `lost to ${esc(g.winner)} · W${g.week}`, "dn", "heart")).join("")}${st2.map((g) => gRow(g.winner, g.w, `beat ${esc(g.loser)} · W${g.week}`, "up", "steal")).join("")}</ol></li>` : "";
    const dr = draftRows(), dHit = dr.filter((r) => r.v > 0).sort((a, b) => (b.drank - b.prank) - (a.drank - a.prank)).slice(0, 3), dBust = dr.filter((r) => r.round <= 5).sort((a, b) => (b.prank - b.drank) - (a.prank - a.drank)).slice(0, 2);
    const dRow = (r, cls, k) => `<li data-fxbd="${k}"${r.owner === me() ? ' class="me"' : ""}><b>${esc(r.name)}</b><span class="${cls}">R${r.round}</span><em>${esc(r.owner)} · ${r.gone ? "dropped" : pts(r.v)}</em></li>`;
    const draftCard = dHit.length ? `<li class="pace tap" data-fxbd="dhit" role="button" tabindex="0"><span class="fx-ach"><i aria-hidden="true">◆</i><span class="fx-ach-m"><span class="fx-ach-h"><b>Draft steals and busts</b></span><small>${esc(data.year)} draft against season points</small></span></span><ol class="fx-pace fx-strk">${dHit.map((r) => dRow(r, "up", "dhit")).join("")}${dBust.map((r) => dRow(r, "dn", "dbust")).join("")}</ol></li>` : "";
    const statsSec = [paceCard, bestCard, heartCard, draftCard, streakCard, rivalCard].filter(Boolean).join("");
    const statsHtml = statsSec ? `<div class="fx-sec"><span class="fx-k2">INTERESTING STATS</span><ul class="fx-hist">${statsSec}</ul></div>` : "";
    if (!rows.length && !oddsCard && !book) return statsHtml;
    return `<div class="fx-sec"><span class="fx-k2">AGAINST HISTORY</span>${book}${oddsCard}<ul class="fx-hist">${rows.map((r, i) => { const id = `${r.o}|${r.t}`; const on = histOpen === id; return `<li class="${esc(r.k)}${r.why ? " tap" : ""}${on ? " open" : ""}"${r.why ? ` data-fxh="${esc(id)}" role="button" tabindex="0" aria-expanded="${on}"` : ""}><span class="fx-ach"><i aria-hidden="true">${{ rec: "★", hot: "▲", cold: "▼" }[r.k] || "◆"}</i><span class="fx-ach-m"><span class="fx-ach-h">${owner(r.o)} <b>${esc(achHead(r.t))}</b>${achRest(r.t) ? `<small class="fx-ach-r"> · ${esc(achCut(r.t)[1].replace(/\)$/, ""))}</small>` : ""}</span></span></span>${on && r.why ? tbl(r.why.head.map(esc), r.why.rows.map((x) => ({ me: x.me, c: x.c.map((v) => esc(v)) }))) : ""}</li>`; }).join("")}</ul></div>${statsHtml}`;
  };
  // Both leagues: fantasy place next to pick'em place this season.
  let pickem = null;
  const loadPickem = async () => { if (pickem || typeof fetchSeasonLedger !== "function") return; try { const weeks = await fetchSeasonLedger(); if (!weeks) return; const t = {}; for (const w of weeks) for (const r of w.rows || []) t[r.name] = (t[r.name] || 0) + (r.score || 0); const order = Object.entries(t).sort((a, b) => b[1] - a[1]); pickem = Object.fromEntries(order.map(([n, v], i) => [n, { pts: v, rank: i + 1 }])); paint(); } catch {} };

  // The playoff race: the last team in against the first team out.
  const wpct = (r) => (r.wins || 0) + (r.ties || 0) / 2;
  const tieRule = () => /POINT/i.test(String(data.playoffTiebreak || "")) ? "POINTS TIEBREAKER" : "H2H TIEBREAKER";
  const stand = () => [...(data.standings || [])].sort((x, y) => (x.rank || 99) - (y.rank || 99));
  // Seeds as ESPN sets them: division winners first (by record), then the
  // best other records. Without divisions, straight record order.
  // Head-to-head wins this season (the league's seeding tiebreak).
  const h2hWins = () => { const h = {}, wk = data.weekly || []; for (const g of wk) { const o = wk.find((y) => y.week === g.week && y.owner === g.opponent); if (o && g.points > o.points) { h[g.owner] = h[g.owner] || {}; h[g.owner][g.opponent] = (h[g.owner][g.opponent] || 0) + 1; } } return h; };
  // ESPN's tiebreak for teams level on record: head to head among the tied
  // teams, but only when every pair of them has met the same number of times;
  // otherwise (or under a points seeding rule) total points for. After each
  // seed is set the remaining tied teams start over at head to head.
  const meetsOf = () => { const n = {}, wk = data.weekly || []; for (const g of wk) if (g.opponent && g.owner < g.opponent) { const k = `${g.owner}|${g.opponent}`; n[k] = (n[k] || 0) + 1; } return n; };
  const orderRec = (list) => {
    const h = h2hWins(), mt = meetsOf(), byPts = /POINT/i.test(String(data.playoffTiebreak || "")), pf = (r) => r.pointsFor || 0;
    const met = (a, b) => mt[[a, b].sort().join("|")] || 0;
    const pickTop = (g) => {
      if (g.length === 1) return g[0];
      const pairs = []; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) pairs.push(met(g[i].owner, g[j].owner));
      const even = !byPts && pairs.every((x) => x === pairs[0]) && pairs[0] > 0;
      if (even) { const hw = (r) => g.reduce((n, x) => n + (h[r.owner]?.[x.owner] || 0), 0), best = Math.max(...g.map(hw)), top = g.filter((r) => hw(r) === best); if (top.length < g.length) return top.length === 1 ? top[0] : pickTop(top); }
      return [...g].sort((x, y) => pf(y) - pf(x))[0];
    };
    const s = [...list].sort((x, y) => wpct(y) - wpct(x) || pf(y) - pf(x)), out = [];
    for (let i = 0; i < s.length;) { let j = i; while (j < s.length && wpct(s[j]) === wpct(s[i])) j++; let g = s.slice(i, j); while (g.length) { const t = pickTop(g); out.push(t); g = g.filter((x) => x !== t); } i = j; }
    return out;
  };  // Why a group of teams level on record landed in this order, in words:
  // the rule ESPN used (head to head, or points for) and the numbers.
  const tieWhy = (g0) => {
    // The same steps as orderRec, one spot at a time, in plain words.
    const h = h2hWins(), mt = meetsOf(), byPts = /POINT/i.test(String(data.playoffTiebreak || "")), pf = (r) => r.pointsFor || 0;
    const met = (a, b) => mt[[a, b].sort().join("|")] || 0, N = (r) => `<b>${esc(r.owner)}</b>`;
    const steps = []; let g = [...g0];
    while (g.length > 1) {
      const pairs = []; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) pairs.push(met(g[i].owner, g[j].owner));
      const even = !byPts && pairs.every((x) => x === pairs[0]) && pairs[0] > 0;
      let top = null, why = "";
      if (even) {
        const hw = (r) => g.reduce((n, x) => n + (h[r.owner]?.[x.owner] || 0), 0), best = Math.max(...g.map(hw)), lead = g.filter((r) => hw(r) === best);
        if (lead.length === 1) { top = lead[0]; why = g.length === 2 ? `${N(top)} beat ${esc(g.find((r) => r !== top).owner)}` : `${N(top)}: best head to head`; }
        else if (lead.length < g.length) { g = lead; continue; }
      }
      if (!top) { top = [...g].sort((x, y) => pf(y) - pf(x))[0]; why = `${N(top)}: most points (${pts(pf(top))})`; }
      steps.push(`<small>${steps.length + 1}. ${why}</small>`);
      g0 = g0.filter((r) => r !== top); g = [...g0];
    }
    return steps;
  };
  const seeds = (line, list) => { const s = list || stand(), dv = data.divisionOf || {}; const divs = [...new Set(s.map((r) => dv[r.owner]).filter((d) => d != null))]; if (divs.length < 2) return orderRec(s).slice(0, line); const win = orderRec(divs.map((d) => orderRec(s.filter((r) => dv[r.owner] === d))[0])); return [...win, ...orderRec(s.filter((r) => !win.includes(r)))].slice(0, line); };
  const divWinners = () => { const s = stand(), dv = data.divisionOf || {}; const divs = [...new Set(s.map((r) => dv[r.owner]).filter((d) => d != null))]; return divs.length < 2 ? new Set() : new Set(divs.map((d) => orderRec(s.filter((r) => dv[r.owner] === d))[0]?.owner)); };
  // Races worth showing: the last playoff spot and each division title,
  // only while the chaser is within one win and can still catch up.
  const races = (line) => {
    const s = stand(), sd = seeds(line), reg = data.regularSeasonWeeks || 13, out = [];
    const left = (r) => Math.max(0, reg - ((r.wins || 0) + (r.losses || 0) + (r.ties || 0)));
    const add = (a, b, kind, label, tags) => { if (!a || !b) return; const gap = wpct(a) - wpct(b); if (gap > 1 || gap > left(b)) return; const pool = kind === "div" ? s.filter((r) => data.divisionOf?.[r.owner] === data.divisionOf?.[a.owner]) : s; const level = gap === 0 ? pool.filter((r) => wpct(r) === wpct(a)) : []; out.push({ a: a.owner, b: b.owner, kind, label, tags, gap, left: left(a), c: level.length === 3 ? level.find((r) => r.owner !== a.owner && r.owner !== b.owner)?.owner : null }); };
    add(sd[sd.length - 1], orderRec(s.filter((r) => !sd.includes(r)))[0], "spot", `LAST PLAYOFF SPOT · SEED ${line}`, ["IN", "OUT"]);
    for (const d of data.divisions || []) { const rs = orderRec(s.filter((r) => data.divisionOf?.[r.owner] === d.id)); if (rs.length > 1) add(rs[0], rs[1], "div", `${String(d.name || "DIVISION").toUpperCase()} TITLE · BYE`, ["LEADS", "CHASES"]); }
    return out.sort((x, y) => x.gap - y.gap);
  };
  // One PLAYOFF RACES panel, a row per race: what is at stake, the two
  // teams, and the gap or who holds the tie (the seeding rules decide it).
  const bubble = (line) => { const rs = races(line); if (!rs.length) return ""; const st = stand();
    const rows = rs.map((r, i) => { const A = st.find((x) => x.owner === r.a), B = st.find((x) => x.owner === r.b); const k = r.kind === "spot" ? `SEED ${line}` : r.label.split(" ")[0]; const tag = r.gap === 0 ? `${esc(A.owner).toUpperCase()} HOLDS${r.kind === "spot" ? ` #${line}` : ""}` : `${r.gap} GAME${r.gap === 1 ? "" : "S"}`;
      return `<button type="button" class="fx-rr" data-fxrace="${i}"><span class="fx-rr-k">${esc(k)}</span><span class="fx-rr-t">${r.c ? `<u class="fx-3w">3-WAY TIE</u>` : ""}<b>${esc(A.owner)}</b> <em>${A.wins}-${A.losses}</em><i>vs</i><b>${esc(B.owner)}</b> <em>${B.wins}-${B.losses}</em>${r.c ? `<i>vs</i><b>${esc(r.c)}</b>` : ""}</span><span class="fx-rr-g${r.gap === 0 ? " tie" : ""}">${tag}</span><span class="fx-rr-x">▸</span></button>`; }).join("");
    const left = rs[0].left; return `<div class="fx-races"><div class="fx-races-h"><span>PLAYOFF RACES</span><small>${left ? `${left} week${left === 1 ? "" : "s"} left` : "final week"}</small></div>${rows}</div>`; };
  // The race sheet: every team still in doubt, its odds, projected wins,
  // and each game left with a win chance from season scoring.
  // Playoff picture if the season ended today: seeds, byes and the
  // first-round pairings (fixed bracket: 3v6, 4v5).
  const picture = (line) => {
    const sd = seeds(line); if (sd.length < 6 || line !== 6) return "";
    const dw = divWinners(), t = (n) => { const r = sd[n - 1]; return `<span class="fx-br-t${r.owner === me() ? " me" : ""}"><i>${n}</i><b>${esc(r.owner)}</b><small>${r.wins}-${r.losses}</small>${dw.has(r.owner) ? '<u>DIV WIN</u>' : ""}</span>`; };
    // Your road to the title: your box, the semi you would reach, the final.
    const ms0 = sd.findIndex((r) => r.owner === me()) + 1, side = [1, 4, 5].includes(ms0) ? "a" : [2, 3, 6].includes(ms0) ? "b" : "", P = (cls) => (cls ? " path" : "");
    const tbd = (x) => `<span class="fx-br-t tbd${(x === "4/5" && [4, 5].includes(ms0)) || (x === "3/6" && [3, 6].includes(ms0)) ? " path" : ""}"><i></i><b>Winner ${x}</b></span>`;
    return `<div class="fx-br" aria-label="Playoff bracket if the season ended today"><div class="fx-br-k">IF IT ENDED TODAY</div><div class="fx-br-g">
      <div class="fx-br-h">ROUND 1</div><div class="fx-br-h">SEMIS · BYES</div><div class="fx-br-h">FINAL</div>
      <div class="fx-br-m r1 a${P([4, 5].includes(ms0))}">${t(4)}${t(5)}</div><div class="fx-br-m sf a${P(side === "a")}">${t(1)}${tbd("4/5")}</div>
      <div class="fx-br-f${P(side)}">🏆</div>
      <div class="fx-br-m r1 b${P([3, 6].includes(ms0))}">${t(3)}${t(6)}</div><div class="fx-br-m sf b${P(side === "b")}">${t(2)}${tbd("3/6")}</div>
    </div></div>`;
  };
  // The season model shared by the pulse sheets: each team's points per game
  // shrunk toward the league average, live chances for this week's games.
  const model = () => {
    const wk = data.weekly || [], all = wk.map((x) => x.points), lgM = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 100, lgSd = all.length > 1 ? Math.sqrt(all.reduce((n, x) => n + (x - lgM) ** 2, 0) / (all.length - 1)) : 20;
    const ppg = (o) => { const mine = wk.filter((x) => x.owner === o).map((x) => x.points), n = mine.length, k = n / (n + 4); return n ? k * (mine.reduce((a, b) => a + b, 0) / n) + (1 - k) * lgM : lgM; };
    const pWin = (a, b) => { const z = (ppg(a) - ppg(b)) / (lgSd * Math.SQRT2); return 0.5 * (1 + Math.sign(z) * Math.sqrt(1 - Math.exp(-2 * z * z / Math.PI))); };
    const liveT = (o) => { const mm = (data.live?.matchups || []).find((m) => m.away?.owner === o || m.home?.owner === o); return mm ? { mm, t: mm.away?.owner === o ? mm.away : mm.home, th: mm.away?.owner === o ? mm.home : mm.away } : null; };
    const games = (o) => (data.remaining || []).filter((g) => g.home === o || g.away === o).map((g) => {
      const op = g.home === o ? g.away : g.home, lv = Number(g.week) === Number(data.live?.week) ? liveT(o) : null;
      if (lv && lv.th?.owner === op) { const a = outlook(lv.t), b = outlook(lv.th); const fin = muDone(lv.mm), my = Number(lv.t.points) || 0, th = Number(lv.th.points) || 0; if (fin) return { week: g.week, op, p: my > th ? 1 : my < th ? 0 : 0.5, exp: my, opExp: th, sd: 0.001, live: true, done: true, my, th }; const p = winP(a, b); return { week: g.week, op, p, exp: a.exp, opExp: b.exp, sd: a.sd, live: true }; }
      return { week: g.week, op, p: pWin(o, op), exp: ppg(o), opExp: ppg(op), sd: lgSd, live: false };
    });
    return { ppg, lgSd, games };
  };
  const pulseRec = (r) => `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}`;
  const pulseSheet = (label, body) => {
    document.getElementById("fx-mupop")?.remove();
    const m = document.createElement("div");
    m.id = "fx-mupop"; m.className = "fx-team"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", label);
    m.innerHTML = `<div class="fx-tcard"><div class="fx-thead"><span class="fx-k2">${esc(label)}</span><button type="button" class="fx-x" data-fxx="1" aria-label="Close">✕</button></div><div class="fx-popbody">${body}</div></div>`;
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-fxx]")) m.remove(); const t = e.target.closest("[data-fxteam]"); if (t) { m.remove(); openTeam(t.dataset.fxteam); } });
    document.body.appendChild(m);
  };
  // 🏁 Race to last: each team's chance to finish last (fewest wins, then
  // fewest points), from 4,000 runs of the rest of the season.
  const openLast = () => {
    const s = data.standings || [], M = model(), N = 4000, lastN = {};
    const sched = s.map((r) => ({ o: r.owner, g: M.games(r.owner) }));
    const done = new Set(), pairs = [];
    for (const { o, g } of sched) for (const x of g) { const k = [o, x.op].sort().join("|") + x.week; if (!done.has(k)) { done.add(k); pairs.push({ a: o, ...x }); } }
    const nrm = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    for (let i = 0; i < N; i++) {
      const w = {}, pf = {}; for (const r of s) { w[r.owner] = wpct(r); pf[r.owner] = r.pointsFor || 0; }
      for (const g of pairs) { let a, b; if (g.live) { const win = Math.random() < g.p; a = g.exp + nrm() * g.sd; b = g.opExp + nrm() * g.sd; if ((a > b) !== win) [a, b] = [b, a]; } else { a = g.exp + nrm() * M.lgSd; b = g.opExp + nrm() * M.lgSd; } pf[g.a] += a; pf[g.op] += b; if (a > b) w[g.a]++; else w[g.op]++; }
      let lo = null; for (const r of s) { const o = r.owner; if (!lo || w[o] < w[lo] || (w[o] === w[lo] && pf[o] < pf[lo])) lo = o; }
      lastN[lo] = (lastN[lo] || 0) + 1;
    }
    const three = [...s].sort((x, y) => wpct(x) - wpct(y) || (x.pointsFor || 0) - (y.pointsFor || 0)).slice(0, 3);
    const rec = (o) => { const r = s.find((x) => x.owner === o); return r ? pulseRec(r) : ""; };
    const card = (r) => { const g = M.games(r.owner), p = (lastN[r.owner] || 0) / N; return `<div class="fx-lr"><div class="fx-lr-h"><b data-fxteam="${esc(r.owner)}">${esc(r.owner)}</b><small>${pulseRec(r)} · ${pts(r.pointsFor)} PF</small><em>${pct(p)}</em><i>LAST</i></div><span class="fx-meter fx-lr-m clear"><i class="b" style="width:${Math.max(2, p * 100).toFixed(1)}%"></i></span><ul>${g.map((x) => `<li><i>WK ${esc(x.week)}</i><b>${esc(x.op)}</b><small>${x.live && !x.done ? '<em class="fx-lv">LIVE</em>' : x.done ? '<em class="fx-fn">FINAL</em>' : ""}${esc(rec(x.op))}</small><u class="${x.p >= 0.55 ? "up" : x.p <= 0.45 ? "dn" : ""}">${x.done ? `${x.p > 0.5 ? "W" : x.p < 0.5 ? "L" : "T"} ${pts(x.my)}–${pts(x.th)}` : pct(x.p)}</u></li>`).join("") || `<li><span>No games left</span></li>`}</ul></div>`; };
    pulseSheet("🏁 RACE TO LAST", `${three.map(card).join("")}<p class="fx-lr-n">LAST = fewest wins, then fewest points. Win % per game.</p>`);
    try { window.noteUse?.("fantasy-pulse", "last"); } catch {}
  };
  // 👀 Race to history: the all-time records against this member's season.
  const openHist = (o) => {
    const r = (data.standings || []).find((x) => x.owner === o); if (!r) return;
    const M = model(), g = M.games(o), rec = data.history?.records || {}, pace = data.history?.pace?.find((x) => x.owner === o) || {};
    const fromBoard = (re) => { const b = (data.history?.record || []).find((x) => re.test(x.text || ""))?.why; const top = b?.rows?.find((x) => !x.me); return top ? { owner: top.c[1], year: top.c[2], v: top.c[3] } : null; };
    const pfR = rec.pf || fromBoard(/points/), wR = rec.wins || fromBoard(/wins/);
    const expW = wpct(r) + g.reduce((n, x) => n + x.p, 0), expPf = (r.pointsFor || 0) + g.reduce((n, x) => n + x.exp, 0);
    const row = (k, now, proj, recd, fmt) => { const gap = recd ? proj - Number(recd.v) : null; return `<li><i>${k}</i><span><b>${fmt(now)}</b><small>NOW</small></span><span><b>${fmt(proj)}</b><small>PROJ</small></span><span>${recd ? `<b class="gd">${fmt(Number(recd.v))}</b><small>${esc(recd.owner)} ${esc(recd.year)}</small>` : "<b>–</b><small>RECORD</small>"}</span><u class="${gap == null ? "" : gap >= 0 ? "up" : "dn"}">${gap == null ? "" : `${gap >= 0 ? "+" : "−"}${fmt(Math.abs(gap))}`}</u></li>`; };
    const n0 = (x) => Math.round(x).toLocaleString("en-US"), w1 = (x) => (Math.round(x * 10) / 10).toString();
    pulseSheet("👀 RACE TO HISTORY", `<div class="fx-hr-h"><b data-fxteam="${esc(o)}">${esc(o)}</b><small>${pulseRec(r)} · ${g.length} game${g.length === 1 ? "" : "s"} left${pace.pf ? ` · straight pace ${n0(pace.pf)} pts, ${pace.wins} wins` : ""}</small></div>
      <ul class="fx-hr">${row("WINS", wpct(r), expW, wR, w1)}${row("POINTS", r.pointsFor || 0, expPf, pfR, n0)}</ul>
      ${(() => { // Every week so far: score, opponent, W/L, a bar against his best week.
        const wk = data.weekly || [], mine = wk.filter((x) => x.owner === o).sort((a, b) => a.week - b.week); if (!mine.length) return "";
        const hi = Math.max(...mine.map((x) => Number(x.points) || 0)), avg = mine.reduce((n, x) => n + (Number(x.points) || 0), 0) / mine.length;
        return `<div class="fx-k2 fx-hr-k">WEEK BY WEEK<small> · avg ${pts(avg)}</small></div><ul class="fx-hwk">${mine.map((x) => { const th = wk.find((y) => y.week === x.week && y.owner === x.opponent), won = th ? x.points > th.points : null, v = Number(x.points) || 0; return `<li class="${v === hi ? "top" : ""}"><i>WK ${x.week}</i><span class="fx-hwk-b"><u style="width:${Math.max(3, (v / hi) * 100).toFixed(0)}%"></u></span><b>${pts(v)}</b><small class="${won ? "up" : won === false ? "dn" : ""}">${won ? "W" : won === false ? "L" : ""} ${esc(x.opponent || "")}</small></li>`; }).join("")}</ul>`; })()}
      <div class="fx-k2 fx-hr-k">GAMES LEFT</div><ul class="fx-hr-g">${g.map((x) => `<li><i>WK ${esc(x.week)}</i><b>${esc(x.op)}</b><span>${x.live ? '<em class="fx-lv">LIVE</em>' : ""}proj <b>${pts(x.exp)}</b></span><u class="${x.p >= 0.55 ? "up" : x.p <= 0.45 ? "dn" : ""}">${pct(x.p)}</u></li>`).join("") || "<li><span>Season done</span></li>"}</ul>
      <p class="fx-lr-n">PROJ = now plus expected points and wins in the games left.</p>`);
    try { window.noteUse?.("fantasy-pulse", "history"); } catch {}
  };
  // Playoff and bye odds that move with this week's live scores: the
  // server's 4,000-season run is from before kickoff, so while games are on
  // the phone reruns it with each live game's current chance (and a finished
  // game's actual result). Same game model and seeding rules.
  let lvOdds = null, lvKey = "", rivUsed = new Set();
  const liveOdds = () => {
    if (!(Number(data.live?.week) > (data.weeksPlayed || 0))) return null;
    const key = (data.live?.matchups || []).map((m) => `${m.away?.points}|${m.home?.points}`).join(",");
    if (key === lvKey && lvOdds) return lvOdds;
    const s0 = stand(), M = model(), line = data.stats?.playoffTeams || data.playoffTeams || 6, N = 2000, pairs = [], seen = new Set();
    for (const r of s0) for (const x of M.games(r.owner)) { const k = [r.owner, x.op].sort().join("|") + x.week; if (!seen.has(k)) { seen.add(k); pairs.push({ a: r.owner, ...x }); } }
    const nrm = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const ndiv = new Set(Object.values(data.divisionOf || {})).size, cnt = {};
    for (let i = 0; i < N; i++) {
      const list = s0.map((r) => ({ ...r }));
      const by = Object.fromEntries(list.map((r) => [r.owner, r]));
      for (const g of pairs) { let a, b; if (g.live) { const win = Math.random() < g.p; a = g.exp + nrm() * g.sd; b = g.opExp + nrm() * g.sd; if ((a > b) !== win) [a, b] = [b, a]; } else { a = g.exp + nrm() * M.lgSd; b = g.opExp + nrm() * M.lgSd; } const A = by[g.a], B = by[g.op]; if (!A || !B) continue; A.pointsFor = (A.pointsFor || 0) + a; B.pointsFor = (B.pointsFor || 0) + b; if (a > b) { A.wins++; B.losses++; } else { B.wins++; A.losses++; } }
      const sd = seeds(line, list);
      sd.forEach((r, k) => { const c = cnt[r.owner] ||= { playoffs: 0, bye: 0 }; c.playoffs++; if (k < Math.max(2, ndiv > 1 ? 2 : 2)) c.bye++; });
    }
    lvOdds = Object.fromEntries(s0.map((r) => [r.owner, { playoffs: (cnt[r.owner]?.playoffs || 0) / N, bye: (cnt[r.owner]?.bye || 0) / N }])); lvKey = key;
    return lvOdds;
  };
  const openRace = (idx = 0) => {
    document.getElementById("fx-mupop")?.remove();
    const st = data.stats || {}, line = st.playoffTeams || data.playoffTeams || 6, s = stand(), rem = data.remaining || [];
    const sd = seeds(line), race = races(line)[idx]; if (!race) return;
    const A = s.find((r) => r.owner === race.a), B = s.find((r) => r.owner === race.b);
    if (!A || !B) return;
    // Same game model as the worker's 4,000-season simulation: each team's
    // points per game shrunk toward the league average (k = n/(n+4)), league
    // spread per score, so game win % and the odds agree.
    const wk = data.weekly || [], all = wk.map((x) => x.points), lgM = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 100, lgSd = all.length > 1 ? Math.sqrt(all.reduce((n, x) => n + (x - lgM) ** 2, 0) / (all.length - 1)) : 20;
    const ppg = (o) => { const mine = wk.filter((x) => x.owner === o).map((x) => x.points), n = mine.length, k = n / (n + 4); return n ? k * (mine.reduce((a, b) => a + b, 0) / n) + (1 - k) * lgM : lgM; };
    const pWin = (a, b) => { const z = (ppg(a) - ppg(b)) / (lgSd * Math.SQRT2); return 0.5 * (1 + Math.sign(z) * Math.sqrt(1 - Math.exp(-2 * z * z / Math.PI))); };
    // This week's game is already being played: use its live chance (points
    // so far plus projections for who is left), like the matchup cards.
    const liveP = (o, op) => { const mm = (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(o) && [m.away?.owner, m.home?.owner].includes(op)); if (!mm) return null; const mine = mm.away?.owner === o ? mm.away : mm.home, th = mine === mm.away ? mm.home : mm.away; if (muDone(mm)) return { p: (mine.points || 0) > (th.points || 0) ? 1 : (mine.points || 0) < (th.points || 0) ? 0 : 0.5, done: true, my: Number(mine.points) || 0, th: Number(th.points) || 0 }; const a = outlook(mine), b = outlook(th); return winP(a, b); };
    const games = (o) => rem.filter((g) => g.home === o || g.away === o).map((g) => { const op = g.home === o ? g.away : g.home; const lv = Number(g.week) === Number(data.live?.week) ? liveP(o, op) : null, dn = lv && typeof lv === "object" ? lv : null; return { week: g.week, op, p: dn ? dn.p : lv ?? pWin(o, op), live: lv != null, done: !!dn, my: dn?.my, th: dn?.th }; });
    const gA = games(A.owner), gB = games(B.owner), weeks = [...new Set([...gA, ...gB].map((g) => g.week))].sort((x, y) => x - y);
    const projA = wpct(A) + gA.reduce((n, g) => n + g.p, 0), projB = wpct(B) + gB.reduce((n, g) => n + g.p, 0);
    const h = h2hWins(), hA = h[A.owner]?.[B.owner] || 0, hB = h[B.owner]?.[A.owner] || 0;
    // Who holds the tiebreak, by the same rule the seeding uses, over every team level with them.
    const grp = wpct(A) === wpct(B) ? s.filter((r) => wpct(r) === wpct(A) && (race.kind !== "div" || data.divisionOf?.[r.owner] === data.divisionOf?.[A.owner])) : [A, B];
    const C = grp.length === 3 ? grp.find((r) => r !== A && r !== B) : null, gC = C ? games(C.owner) : [];
    const ord = orderRec(grp).map((r) => r.owner), holds = ord.indexOf(A.owner) < ord.indexOf(B.owner) ? A.owner : B.owner;
    const mt0 = meetsOf(), pairs0 = []; for (let x = 0; x < grp.length; x++) for (let y = x + 1; y < grp.length; y++) pairs0.push(mt0[[grp[x].owner, grp[y].owner].sort().join("|")] || 0);
    const multi = /POINT/i.test(String(data.playoffTiebreak || "")) || !(pairs0.every((v) => v === pairs0[0]) && pairs0[0] > 0), lvl = grp.length;
    const tieWhy = multi ? `points for${lvl > 2 ? ` (${lvl}-way tie, uneven head to head)` : ""}` : `head to head ${Math.max(hA, hB)}-${Math.min(hA, hB)}${lvl > 2 ? ` among the ${lvl} tied` : ""}`;
    const meet = gA.find((g) => g.op === B.owner);
    // Magic number: A's wins plus B's losses that lock A ahead of B.
    // Counts the tiebreak only when it can't change: a head-to-head lead
    // bigger than the meetings left (a points-for edge is never locked).
    const meetsLeft = gA.filter((g) => g.op === B.owner).length, locked = !multi && holds === A.owner && hA !== hB && Math.abs(hA - hB) > meetsLeft;
    const dw = (gs) => gs.filter((g) => g.done).reduce((n, g) => n + g.p, 0), magic = Math.max(0, wpct(B) + dw(gB) + gB.filter((g) => !g.done).length - wpct(A) - dw(gA) + (locked ? 0 : 1));
    // Records count this week's game once it is over (the standings lag a day).
    const doneW = (o) => { const mm = (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(o)); if (!mm || !muDone(mm) || Number(data.live?.week) <= (data.weeksPlayed || 0)) return null; const me0 = mm.away?.owner === o ? mm.away : mm.home, th = me0 === mm.away ? mm.home : mm.away; return (me0.points || 0) > (th.points || 0) ? "w" : (me0.points || 0) < (th.points || 0) ? "l" : "t"; };
    const recOf = (r) => { const d = doneW(r.owner); return `${r.wins + (d === "w" ? 1 : 0)}-${r.losses + (d === "l" ? 1 : 0)}`; };
    const rec = (o) => { const r = s.find((x) => x.owner === o); return r ? recOf(r) : ""; };
    const lo = liveOdds(), od = (o) => race.kind === "div" ? (lo?.[o]?.bye ?? st.odds?.[o]?.bye) : (lo?.[o]?.playoffs ?? st.odds?.[o]?.playoffs);
    const col = (r, proj, cls) => `<div class="fx-rv ${cls}"><span class="fx-rv-tag">${cls === "in" ? race.tags[0] : race.tags[1]}</span><b>${esc(r.owner)} <small>${recOf(r)}</small></b><em>${od(r.owner) == null ? "–" : pct(od(r.owner))}</em><i>${race.kind === "div" ? "TITLE + BYE ODDS" : "PLAYOFF ODDS"}</i><span>${proj.toFixed(1)} proj W · ${pts(r.pointsFor)} PF</span></div>`;
    const g1 = (g) => g ? `<span class="${g.op === (g === gA.find((x) => x.week === g.week) ? B.owner : A.owner) ? "vs" : ""}"><b>${esc(g.op)}</b> <small>${esc(rec(g.op))}</small> ${g.done ? `<i class="${g.p > 0.5 ? "up" : g.p < 0.5 ? "dn" : ""} fin">${g.p > 0.5 ? "W" : g.p < 0.5 ? "L" : "T"} ${pts(g.my)}–${pts(g.th)}</i>` : `<i class="${g.p >= 0.55 ? "up" : g.p <= 0.45 ? "dn" : ""}">${pct(g.p)}</i>`}</span>` : "<span>–</span>";
    const m = document.createElement("div");
    m.id = "fx-mupop"; m.className = "fx-team"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Playoff race");
    m.innerHTML = `<div class="fx-tcard"><div class="fx-thead"><span class="fx-k2">${esc(race.label)}</span><button type="button" class="fx-x" data-fxx="1" aria-label="Close">✕</button></div><div class="fx-popbody">
      ${C ? `<button type="button" class="fx-3wb" data-fx3w="1"><b>3-WAY TIE</b><span>${esc(A.owner)}, ${esc(B.owner)} and ${esc(C.owner)} all ${recOf(A)} · ${multi ? "points for decides it" : "head to head decides it"}<u>Play out every scenario ›</u></span></button>` : ""}<div class="fx-rvs${C ? " three" : ""}">${col(A, projA, "in")}${C ? "" : '<i class="fx-rv-x">VS</i>'}${col(B, projB, "out")}${C ? col(C, wpct(C) + gC.reduce((n, g) => n + g.p, 0), "out") : ""}</div>${od(A.owner) != null && od(B.owner) != null && od(A.owner) + od(B.owner) > 0 ? (() => { const sh = Math.min(97, Math.max(3, od(A.owner) / (od(A.owner) + od(B.owner)) * 100)); return `<span class="fx-meter fx-rmeter clear"><i class="a" style="width:${sh.toFixed(1)}%"></i><i class="b" style="width:${(100 - sh).toFixed(1)}%"></i><s style="left:${sh.toFixed(1)}%"></s></span>`; })() : ""}
      <ul class="fx-rfacts">
        <li><i>TIEBREAK</i><span><b>${esc(holds)}</b> · ${esc(tieWhy)}${meet ? (hA !== hB ? ` · a week ${meet.week} ${esc(hA > hB ? B.owner : A.owner)} win evens it, then points for` : ` · the week ${meet.week} winner takes it`) : ""}</span></li>
        ${meet ? `<li class="hot"><i>SHOWDOWN</i><span>Week ${meet.week} head to head · <b>${esc(meet.p >= 0.5 ? A.owner : B.owner)}</b> ${pct(Math.max(meet.p, 1 - meet.p))}</span></li>` : ""}
        ${(() => { const also = race.kind === "spot" ? s.filter((r) => r !== A && r !== B && !sd.slice(0, -1).includes(r) && (wpct(r) === wpct(A) || wpct(r) === wpct(B))) : s.filter((r) => r !== A && r !== B && data.divisionOf?.[r.owner] === data.divisionOf?.[A.owner] && wpct(r) >= wpct(B)); also.splice(0, also.length, ...also.filter((r) => r !== C)); return also.length ? `<li class="hot"><i>${also.length === 1 ? "3-WAY RACE" : "ALSO IN IT"}</i><span>${also.map((r) => { const g = games(r.owner)[0]; return `<b>${esc(r.owner)}</b> ${recOf(r)}${od(r.owner) == null ? "" : ` · <b>${pct(od(r.owner))}</b> odds`}${g ? ` · wk ${g.week} vs ${esc(g.op)} ${g.done ? (g.p > 0.5 ? "W" : g.p < 0.5 ? "L" : "T") : pct(g.p)}` : ""}`; }).join("<br>")}</span></li>` : ""; })()}
        ${(() => { // WHAT IT TAKES: every way the games left can go for the teams in the race,
          // and in plain words what each team needs (ties broken as ESPN does, on points as they stand now, which this week's scores can still change).
          const teams = [A, B, ...(C ? [C] : [])], gl = []; const seen = new Set();
          for (const t of teams) for (const g of games(t.owner)) { if (g.done) continue; const k = [t.owner, g.op].sort().join("|") + g.week; if (seen.has(k)) continue; seen.add(k); gl.push({ a: t.owner, b: g.op, week: g.week }); }
          if (!gl.length || gl.length > 8) return "";
          const scen = []; for (let mask = 0; mask < 1 << gl.length; mask++) { const L = s.map((r) => ({ ...r })); gl.forEach((g, k) => { const w = mask & (1 << k) ? g.a : g.b, l = w === g.a ? g.b : g.a; const W = L.find((r) => r.owner === w), Lo = L.find((r) => r.owner === l); if (W) W.wins++; if (Lo) Lo.losses++; });
            const pool = race.kind === "div" ? L.filter((r) => data.divisionOf?.[r.owner] === data.divisionOf?.[A.owner]) : L; const top = race.kind === "div" ? orderRec(pool)[0]?.owner : (seeds(line, L).map((r) => r.owner).includes(A.owner) ? A.owner : null);
            scen.push({ won: (o) => gl.some((g, k) => (mask & (1 << k) ? g.a : g.b) === o), top, inn: (o) => race.kind === "div" ? top === o : seeds(line, L).some((r) => r.owner === o) }); }
          const need = (o) => { const ok = scen.filter((x) => x.inn(o)); if (!ok.length) return "Out of it"; if (ok.length === scen.length) return "Already clinched"; const mine = gl.some((g) => g.a === o || g.b === o);
            if (mine && scen.filter((x) => x.won(o)).every((x) => x.inn(o))) { const lossOk = scen.filter((x) => !x.won(o) && x.inn(o)), live = teams.filter((t) => t.owner !== o && gl.some((g) => g.a === t.owner || g.b === t.owner)).map((t) => t.owner), need2 = live.filter((r) => lossOk.length && lossOk.every((x) => !x.won(r))); return lossOk.length ? `Clinches with a win, or with a loss if ${need2.length ? `${need2.map(esc).join(" and ")} lose${need2.length === 1 ? "s" : ""}` : "the other results go his way"}` : "Clinches with a win"; }
            const rivals = teams.filter((t) => t.owner !== o).map((t) => t.owner), loseAll = (x) => rivals.filter((r) => gl.some((g) => g.a === r || g.b === r)).every((r) => !x.won(r));
            if (mine && !scen.some((x) => !x.won(o) && x.inn(o))) { const needs = rivals.filter((r) => gl.some((g) => g.a === r || g.b === r) && scen.filter((x) => x.won(o) && x.inn(o)).every((x) => !x.won(r))); return needs.length ? `Needs a win and ${needs.map(esc).join(" and ")} to lose` : "Needs a win and some help"; }
            return `${mine ? "A win helps; " : ""}${scen.filter((x) => x.inn(o)).every(loseAll) ? `needs ${rivals.map(esc).join(" and ")} to lose` : "needs help"}`; };
          return `<li><i>WHAT IT TAKES</i><span>${teams.map((t) => `<b>${esc(t.owner)}</b> · ${need(t.owner)}`).join("<br>")}</span></li>`; })()}
      </ul>
      <div class="fx-k2 fx-rsk">GAMES LEFT</div>
      <div class="fx-rsch${C ? " three" : ""}"><div class="fx-rsr hd"><i></i><span class="a">${esc(A.owner).toUpperCase()}<em>WIN %</em></span><span class="b">${esc(B.owner).toUpperCase()}<em>WIN %</em></span>${C ? `<span class="b">${esc(C.owner).toUpperCase()}<em>WIN %</em></span>` : ""}</div>${weeks.map((w) => `<div class="fx-rsr${meet && meet.week === w ? " meet" : ""}"><i${Number(w) === Number(data.live?.week) && ![...gA, ...gB].filter((g) => g.week === w).every((g) => g.done) ? ' class="lv" title="Being played now: live chance"' : ""}>WK ${w}</i>${g1(gA.find((g) => g.week === w))}${g1(gB.find((g) => g.week === w))}${C ? g1(gC.find((g) => g.week === w)) : ""}</div>`).join("")}</div>
      <p class="fx-whyn fx-rnote" title="Other teams can still change the race.">WIN % from season points per game (this week: live points + projections; W/L once a game is over) · ${race.kind === "div" ? "title" : "playoff"} odds from ${lo ? "2,000 simulated seasons, live with this week's scores" : "4,000 simulated seasons"}</p></div></div>`;
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-fxx]")) m.remove(); if (e.target.closest("[data-fx3w]")) { m.remove(); openSim(); } });
    document.body.appendChild(m);
  };

  const tables = () => {
    const st = data.stats || {}, line = st.playoffTeams || data.playoffTeams || 6;
    const inSet = new Set(seeds(line).map((r) => r.owner)), divW = divWinners(), cutOk = stand().slice(0, line).every((r) => inSet.has(r.owner));
    const row = (o, cells, i) => `<div class="fx-st${o === me() ? " me" : ""}${tab === "standings" ? (inSet.has(o) ? " in" : " out") : tab === "odds" ? (i < line ? " in" : " out") : ""}${card === o ? " open" : ""}${i === line - 1 && (tab === "odds" || (tab === "standings" && cutOk)) ? " cut" : ""}" data-fxo="${esc(o)}" role="button" tabindex="0"><span class="fx-rk">${cells.rank}</span>${badge({ ...(data.teams?.[o] || {}), owner: o })}<span class="fx-nm">${owner(o)}<small>${esc(cells.sub || "")}</small></span>${cells.cols.map((c) => `<span class="fx-c${c.cls ? ` ${c.cls}` : ""}">${c.v}</span>`).join("")}</div>${card === o ? ownerCard(o) : ""}`;
    const sets = {
      standings: { head: ["W-L", "PF", "STRK"], rows: (data.standings || []).map((r, i) => row(r.owner, { rank: r.rank, sub: data.teams?.[r.owner]?.name, cols: [{ v: `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}` }, { v: pts(r.pointsFor), cls: "pf" }, { v: `${esc(st.streak?.[r.owner] || "–")}${/^W([4-9]|\d\d)/.test(st.streak?.[r.owner] || "") ? '<i class="fx-fire" aria-label="hot streak">🔥</i>' : ""}`, cls: /^W/.test(st.streak?.[r.owner]) ? "up" : /^L/.test(st.streak?.[r.owner]) ? "dn" : "" }] }, i)) },
      // Power: one bar per team (its power score against the best), the move beside it.
      power: { head: ["POWER"], rows: (st.power || []).map((r, i, all) => { const top = Math.max(...all.map((x) => x.power || 0)) || 1, ap = st.allPlay?.[r.owner]; return row(r.owner, { rank: r.rank, sub: `${pts(st.teams?.[r.owner]?.ppg)} a game${ap ? ` · beats ${pct(ap.apPct)} of teams` : ""}`, cols: [{ cls: "viz", v: `<span class="fx-bar"><i style="width:${Math.max(4, (r.power / top) * 100).toFixed(0)}%"></i></span><em class="${r.move > 0 ? "up" : r.move < 0 ? "dn" : "dim"}">${r.move > 0 ? `▲${r.move}` : r.move < 0 ? `▼${-r.move}` : "–"}</em>` }] }, i); }) },
      // Odds: the playoff chance as a bar (IN once it is a lock), the title chance in gold.
      odds: { head: ["PLAYOFFS", "TITLE"], rows: Object.entries(st.odds || {}).sort((a, b) => b[1].playoffs - a[1].playoffs || b[1].title - a[1].title).map(([o, x], i) => { const sd = x.avgSeed ? (Math.floor(x.avgSeed) === Math.ceil(x.avgSeed) ? `usually the ${ord(x.avgSeed)} seed` : `usually seed ${Math.floor(x.avgSeed)}–${Math.ceil(x.avgSeed)}`) : ""; return row(o, { rank: i + 1, sub: [x.bye >= 0.01 ? `${pct(x.bye)} bye` : "", x.playoffs >= 0.05 ? sd : ""].filter(Boolean).join(" · "), cols: [{ cls: "viz", v: x.playoffs >= 0.995 ? `<span class="fx-in">IN</span>` : x.playoffs < 0.005 ? `<span class="fx-out">OUT</span>` : `<span class="fx-bar"><i style="width:${(x.playoffs * 100).toFixed(0)}%"></i></span><em>${pct(x.playoffs)}</em>` }, { v: pct(x.title), cls: x.title >= 0.1 ? "gold" : x.title < 0.01 ? "dim" : "" }] }, i); }) },
      both: { head: ["FANT", "PICK'EM", "PTS"], rows: (data.standings || []).map((r) => ({ r, p: pickem?.[r.owner] })).sort((a, b) => (a.r.rank + (a.p?.rank || 10)) - (b.r.rank + (b.p?.rank || 10))).map(({ r, p }, i) => row(r.owner, { rank: i + 1, sub: `${r.wins}-${r.losses} fantasy`, cols: [{ v: ord(r.rank) }, { v: p ? ord(p.rank) : "–", cls: p && p.rank <= 3 ? "up" : "" }, { v: p ? String(p.pts) : "–", cls: "dim" }] }, i)) },
      // Luck: a bar from a centre line, green right (lucky), pink left (unlucky).
      luck: { head: ["UNLUCKY · LUCKY"], rows: (() => { const all = Object.values(st.allPlay || {}).sort((a, b) => b.luck - a.luck), mx = Math.max(1, ...all.map((x) => Math.abs(x.luck))); return all.map((x, i) => { const s0 = (data.standings || []).find((r) => r.owner === x.owner) || {}, g = (s0.wins || 0) + (s0.losses || 0) + (s0.ties || 0), ew = Math.round(x.expWins); return row(x.owner, { rank: i + 1, sub: `${s0.wins ?? 0}-${s0.losses ?? 0}, scores like a ${ew}-${Math.max(0, g - ew)} team`, cols: [{ cls: "viz", v: `<span class="fx-luck"><i class="${x.luck >= 0 ? "up" : "dn"}" style="width:${((Math.abs(x.luck) / mx) * 50).toFixed(0)}%"></i></span><em class="${x.luck > 0.05 ? "up" : x.luck < -0.05 ? "dn" : "dim"}">${x.luck > 0 ? "+" : x.luck < 0 ? "−" : ""}${Math.abs(x.luck).toFixed(1)}</em>` }] }, i); }); })() },
    };
    if (tab === "both") tab = "standings";
    const set = sets[tab];
    // Standings by division (as ESPN lists them): each division ranked by
    // record (ties by head to head), games back from its leader.
    const dvs = (data.divisions || []).filter((d) => stand().some((r) => data.divisionOf?.[r.owner] === d.id));
    const divTables = tab === "standings" && dvs.length > 1 ? dvs.map((d) => { const rs = orderRec(stand().filter((r) => data.divisionOf?.[r.owner] === d.id)), lead = rs[0]; return `<div class="fx-sth t-standings fx-dvh"><span>${esc(String(d.name || "").toUpperCase())}</span><span>W-L</span><span>GB</span><span>PF</span><span>STRK</span></div><div class="fx-sts t-standings dv">${rs.map((r, i) => { const gb = ((lead.wins - r.wins) + (r.losses - lead.losses)) / 2, sk = st.streak?.[r.owner] || "–"; return row(r.owner, { rank: i + 1, sub: data.teams?.[r.owner]?.name, cols: [{ v: `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}` }, { v: gb ? String(gb) : "–", cls: "pf fx-gbc" }, { v: pts(r.pointsFor), cls: "pf" }, { v: `<span>${esc(sk)}</span><i class="fx-fire"${/^W([4-9]|\d\d)/.test(sk) ? ' aria-label="hot streak">🔥' : ">"}</i>`, cls: `fx-skc ${/^W/.test(sk) ? "up" : /^L/.test(sk) ? "dn" : ""}` }] }, 99); }).join("")}</div>`; }).join("") : "";
    const why = { standings: divW.size ? `${divW.size} division winners + ${line - divW.size} wild cards · Cyan = playoff position` : `Top ${line} make the playoffs.`, power: "Who's playing best right now: points, record against the whole league each week, and the last three weeks.", odds: `Chances from 4,000 simulated finishes of the season. Top ${line} make the playoffs.`, luck: "Real record against the record your points deserve. Plus means more wins than the scoring earned.", both: "Fantasy place next to pick'em place this season, best combined first." }[tab];
    return `<div class="fx-sechd"><span>LEAGUE TABLE</span></div><div class="fx-tabs" role="tablist">${[["standings", "STANDINGS"], ["power", "POWER"], ["odds", "ODDS"], ["luck", "LUCK"]].map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-fxtab="${k}">${l}</button>`).join("")}</div>
      <p class="fx-why-top"><b>${{ standings: "STANDINGS", power: "POWER", odds: "ODDS", luck: "LUCK", both: "BOTH LEAGUES" }[tab]}</b> ${esc(why)}</p>${(() => { const side = tab === "standings" && !inPO() ? picture(line) + bubble(line) : "", body = `${divTables || `<div class="fx-sth t-${tab}"><span></span>${set.head.map((h) => `<span>${h}</span>`).join("")}</div>
      <div class="fx-sts t-${tab}">${set.rows.join("")}</div>`}<p class="fx-note">Tap an owner for their team.</p>`; return wideMu() && side ? `<div class="fx-tw"><div class="fx-tw-a">${body}</div><div class="fx-tw-b">${side}</div></div>` : side + body; })()}`;
  };

  // Where a week's number sits in league history (regular season, all-time lists).
  const rankIn = (v, list, low) => { if (!Number.isFinite(v) || !list?.length) return ""; const n = 1 + list.filter((x) => (low ? x < v : x > v)).length; return n <= list.length ? (n === 1 ? (low ? "lowest ever" : "best ever") : `${String(n)}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]} ${low ? "lowest" : "best"} ever`) : ""; };
  const blowRank = (v) => { const l = data.history?.allTime?.blow || []; if (!Number.isFinite(v) || !l.length) return ""; const n = 1 + l.filter((x) => x > v).length; return n <= l.length ? (n === 1 ? "biggest ever" : `${n}${["th", "st", "nd", "rd"][n % 10 < 4 && (n < 11 || n > 13) ? n % 10 : 0]} biggest ever`) : ""; };
  const awards = () => {
    // A week every game of which is over gets its awards now, from the live
    // scores, without waiting for ESPN to close the week out (it can take a day).
    const liveAw = (() => { const lw = Number(data.live?.week), have = Number(data.stats?.awards?.week); if (!lw || lw <= have || !weekOver()) return null; const list = []; for (const m of data.live?.matchups || []) if (m.away && m.home) { const A = Number(m.away.points) || 0, H = Number(m.home.points) || 0; list.push({ owner: m.away.owner, points: A, opponent: m.home.owner }, { owner: m.home.owner, points: H, opponent: m.away.owner }); } if (!list.length) return null; const r = (x) => Math.round(x * 10) / 10, ps = list.map((x) => x.points).sort((x, y) => x - y), med = ps.length % 2 ? ps[(ps.length - 1) / 2] : (ps[ps.length / 2 - 1] + ps[ps.length / 2]) / 2, opp = (x) => list.find((y) => y.owner === x.opponent); const games = list.filter((x) => opp(x) && x.points >= opp(x).points).map((x) => ({ winner: x.owner, loser: x.opponent, w: x.points, l: opp(x).points, margin: r(x.points - opp(x).points) })); const top = [...list].sort((x, y) => y.points - x.points)[0], low = [...list].sort((x, y) => x.points - y.points)[0], un = games.filter((g) => g.l > med).sort((x, y) => y.l - x.l)[0]; return { week: lw, top: { owner: top.owner, points: top.points }, low: { owner: low.owner, points: low.points }, blowout: [...games].sort((x, y) => y.margin - x.margin)[0] || null, closest: [...games].sort((x, y) => x.margin - y.margin)[0] || null, luckiestWin: games.filter((g) => g.w < med).sort((x, y) => x.w - y.w)[0] || null, unluckiestLoss: un ? { owner: un.loser, points: un.l, to: un.winner } : null }; })();
    const a = liveAw || data.stats?.awards, rg = data.stats?.regret || [];
    if (!a && !rg.length) return "";
    // Each award set against the league's whole history, the part ESPN can't say.
    const tag = (t) => (t ? ` <em class="fx-aw-h${/lowest/.test(t) ? " dn" : ""}">${esc(t)}</em>` : "");
    const li = (k, o, v, h = "") => (o ? `<li><small>${k}</small>${owner(o)}<span>${v}${tag(h)}</span></li>` : "");
    // The week's best and worst starters, folded in from the old Top Performers list.
    const all = []; for (const m of data.live?.matchups || []) for (const t of [m.away, m.home]) for (const p of t?.starters || []) all.push({ ...p, owner: t.owner });
    const sameWeek = Number(a?.week) === Number(data.live?.week);
    const done = sameWeek ? all.filter((p) => { const g = gameOf(p); return g && (g.state === "post" || g.done); }) : [];
    const mvp = [...done].sort((x, y) => (y.pts || 0) - (x.pts || 0))[0];
    const bust = done.filter((p) => p.proj && !/D\/ST|K/.test(p.slot || "")).sort((x, y) => (x.pts - x.proj) - (y.pts - y.proj))[0];
    const pl = (k, p, v) => (p ? `<li><small>${k}</small>${owner(p.owner)}<span>${nflLogo(p.nfl)} ${esc(short(p.name))} ${v}</span></li>` : "");
    return `<div class="fx-sec"><span class="fx-k2">WEEK ${esc(a?.week ?? "")} AWARDS</span><ul class="fx-aw">
      ${li("TOP SCORE", a?.top?.owner, pts(a?.top?.points), rankIn(Number(a?.top?.points), data.history?.allTime?.hi))}${li("LOW SCORE", a?.low?.owner, pts(a?.low?.points), rankIn(Number(a?.low?.points), data.history?.allTime?.lo, true))}
      ${a?.blowout ? li("BLOWOUT", a.blowout.winner, `by ${pts(a.blowout.margin)} over ${esc(a.blowout.loser)}`, blowRank(Number(a.blowout.margin))) : ""}
      ${a?.closest ? li("NAIL-BITER", a.closest.winner, `by ${pts(a.closest.margin)} over ${esc(a.closest.loser)}`) : ""}
      ${a?.luckiestWin ? li("LUCKIEST WIN", a.luckiestWin.winner, `won with ${pts(a.luckiestWin.w)}`) : ""}
      ${a?.unluckiestLoss ? li("TOUGH LOSS", a.unluckiestLoss.owner, `lost with ${pts(a.unluckiestLoss.points)}`) : ""}
      ${pl("MVP", mvp, pts(mvp?.pts))}${bust && bust.pts < bust.proj - 5 ? pl("BUST", bust, `${pts(bust.pts)} of ${pts(bust.proj)} proj`) : ""}
    </ul></div>${rg.length ? `<div class="fx-sec"><span class="fx-k2">BENCH REGRET · SEASON</span><ul class="fx-aw">${rg.slice(0, 5).map((x, i) => `<li><small>${i + 1}</small>${owner(x.owner)}<span>${pts(x.season)} pts left${x.worst ? ` · worst wk ${x.worst.week} (${pts(x.worst.left)})` : ""}</span></li>`).join("")}</ul></div>` : ""}`;
  };

  let fullById = {}, histOpen = null, chipOpen = null, holdView = null;
  // Your team's updates: injuries from ESPN fantasy and each player's
  // latest news, most important first (injured starters, then injured
  // bench, then fresh news). Fetched for the signed-in owner only.
  let teamNews = null, teamNewsAt = 0, newsAll = false, newsOpen = null;
  const loadTeamNews = async () => {
    const o = me(); if (!o || !data?.rosters?.[o] || Date.now() - teamNewsAt < 10 * 60000) return;
    teamNewsAt = Date.now();
    try { const r = await fetch(`${WORKER_URL}/fantasy-news?owner=${encodeURIComponent(o)}`); if (r.ok) { teamNews = await r.json(); paint(); } } catch {}
  };
  const SEV = { OUT: 5, INJURY_RESERVE: 4, SUSPENSION: 4, DOUBTFUL: 3, QUESTIONABLE: 2, PROBABLE: 1, DAY_TO_DAY: 1 };
  const statusTxt = (x) => ({ OUT: "OUT", INJURY_RESERVE: "IR", SUSPENSION: "SUSP", DOUBTFUL: "D", QUESTIONABLE: "Q", PROBABLE: "P", DAY_TO_DAY: "DTD" }[x] || String(x || "").slice(0, 4));
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`; };
  // What a note is about, from its words: injury, game result, role, or a roster move.
  const newsKind = (t) => { const x = String(t || "").toLowerCase();
    if (/\([a-z ,/-]+\)|\binjur|\b(concussion|illness|practiced?|practicing|limited|designation|questionable|doubtful|ruled out|won't play|inactive|active for|expected to play|game-time|reserve)\b/.test(x)) return ["INJURY", "inj"];
    if (/\b(signed|released|waived|traded|claimed|activated|elevated|promoted)\b/.test(x)) return ["MOVE", "mv"];
    if (/\b(yards?|touchdowns?|completed|carried|caught|targets|rushed|receptions?|field[- ]goal|pats?|sacks?|interceptions?|fumbles?)\b/.test(x)) return ["RESULT", "res"];
    if (/\b(lead back|starter|starting|snaps?|depth chart|workload|role|backup|rotation|coordinator|expectation)\b/.test(x)) return ["ROLE", "role"];
    return ["NEWS", "nw"]; };
  // A note split into a compact headline (what happened) and its context
  // (when, where, against whom), cut at the first such phrase.
  const noteSplit = (t) => { const x = String(t || "").replace(/\s+/g, " ").trim(); const m = x.slice(20).match(/\s(?:during|in (?:the|Sunday|Monday|Thursday|Saturday|Week)|against|on (?:Sunday|Monday|Thursday|Saturday|Friday|Wednesday|Tuesday)|for (?:Sunday|Monday|Thursday|Saturday)|ahead of|after|before|,\s(?:but|and|while|though)|,\s|;\s)/); if (!m) return [x.replace(/\.$/, ""), ""]; const i = 20 + m.index; return [x.slice(0, i).replace(/[,;]$/, ""), x.slice(i).replace(/^[\s,;]+/, "").replace(/^(but|and|while|though)\s/, "").replace(/\.$/, "")]; };
  const kindPill = (t) => { const [l, c] = newsKind(t); return `<span class="fx-nk ${c}">${l}</span>`; };
  let newsSeen = (() => { try { return Number(localStorage.getItem("brochiefs_fx_newsseen")) || 0; } catch { return 0; } })(), newsMarked = false;
  function teamNewsHtml() {
    if (!teamNews?.players || (teamNews.owner && teamNews.owner !== me())) { if (teamNews && teamNews.owner !== me()) { teamNews = null; teamNewsAt = 0; } loadTeamNews(); return ""; }
    const fresh = (n) => n && n.at && Date.now() - n.at < 3 * 86400000;
    // ESPN's live injury (status and its own short note) wins over the
    // fantasy roster's tag, which can be hours old.
    const code = (x) => { const t = String(x || "").toLowerCase(); return /reserve|^ir$/.test(t) ? "INJURY_RESERVE" : /^out/.test(t) ? "OUT" : /doubt/.test(t) ? "DOUBTFUL" : /question/.test(t) ? "QUESTIONABLE" : /suspen/.test(t) ? "SUSPENSION" : /day.to.day/.test(t) ? "DAY_TO_DAY" : /probable/.test(t) ? "PROBABLE" : null; };
    const items = teamNews.players.map((p) => { const st = code(p.espnInjury?.status) || p.injury; const starter = !/^(BE|IR)$/.test(p.slot), sev = SEV[st] || 0, n = (p.news || []).find(fresh) || (p.espnInjury?.note ? { headline: p.espnInjury.note, at: p.espnInjury.at, link: null } : null); return { p: { ...p, injury: st }, n, starter, score: (starter ? 10 : 0) + sev * 3 + (n ? 2 : 0) }; })
      .filter((x) => x.p.injury || x.n).sort((a, b) => b.score - a.score || (b.n?.at || 0) - (a.n?.at || 0));
    const shown = newsAll ? items : items.slice(0, 2);
    const full = (p) => { const all = (p.news || []).filter((x) => x.headline); return `<div class="fx-tn-full">${all.length ? all.map((x) => `<div class="fx-tn-it"><p>${kindPill(`${x.headline} ${x.note || ""}`)}${esc(x.note && x.note.length > x.headline.length ? x.note : x.headline)}</p><span>${x.at ? `${ago(x.at)} ago` : ""}${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener" data-fxlink="1">ESPN ›</a>` : ""}</span></div>`).join("") : `<p class="fx-note">No ESPN notes on him this week.</p>`}</div>`; };
    const row = ({ p, n, starter }) => `<li${n?.at && newsSeen && n.at > newsSeen ? ' data-new="1"' : n?.at && newsSeen ? ' data-old="1"' : ""} data-fxnp="${esc(p.id)}" role="button" tabindex="0" aria-expanded="${newsOpen === String(p.id)}"${newsOpen === String(p.id) ? ' class="open"' : ""}>${p.id ? `<img class="fx-tn-hs" src="https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${esc(p.id)}.png&w=96&h=70" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fx-tn-hs none'}))">` : nflLogo(p.nfl)}<span class="fx-tn-m"><span class="fx-tn-h"><b>${esc(p.name)}</b><small>${esc(p.pos || "")}${starter ? "" : " · bench"}</small>${p.injury ? `<u class="sev${SEV[p.injury] >= 3 ? " hi" : ""}">${statusTxt(p.injury)}</u>` : ""}</span>${n ? (() => { const [h, c] = noteSplit(n.headline); return `<span class="fx-tn-one">${kindPill(`${n.headline} ${n.note || ""}`)}<b class="fx-tn-hl">${esc(h)}</b>${n.at ? `<i>${ago(n.at)}</i>` : ""}</span>`; })() : ""}${newsOpen === String(p.id) ? full(p) : ""}</span></li>`;
    if (!newsMarked) { newsMarked = true; if (!window.__liveView) setTimeout(() => { try { localStorage.setItem("brochiefs_fx_newsseen", String(Date.now())); } catch {} }, 4000); }
    return `<div class="fx-sechd"><span>ROSTER WIRE</span>${items.length ? `<em class="fx-tn-ct">${items.length} update${items.length === 1 ? "" : "s"}</em>` : ""}</div>${items.length ? `<ul class="fx-tn">${shown.map(row).join("")}</ul>${items.length > 2 ? `<button type="button" class="fx-tn-more" data-fxnewsall="1">${newsAll ? "SHOW FEWER ▴" : `VIEW ALL ${items.length} UPDATES ↓`}</button>` : ""}` : `<p class="fx-note">No injuries or news on your roster in the last three days.</p>`}`;
  }
  // A matchup is over once ESPN calls it final or every starter on both sides has played.
  // Over once ESPN says final, or every starter on both sides has played and
  // points are on the board (a new week at 0-0 with no game data is not over).
  const muDone = (m) => !!m.final || ((Number(m.away?.points) || 0) + (Number(m.home?.points) || 0) > 0 && [m.away, m.home].every((t) => { const o = outlook(t); return !((o.left || 0) + (o.now || 0)); }));
  // A story tag on each other card, in its top-left tab (no extra height).
  const storyTag = (sa, sb, odds) => {
    if (odds == null || sa + sb <= 0) return "";
    const upset = (sa > sb && odds < 0.4) || (sb > sa && odds > 0.6);
    // BLOWOUT only when the score is one: the leader up 25+ and also the
    // big favorite. A lopsided chance with a close score gets no tag.
    const blow = Math.abs(sa - sb) >= 25 && Math.abs(odds - 0.5) > 0.38 && (sa > sb) === (odds > 0.5);
    const t = upset ? ["UPSET ALERT", "dn"] : Math.abs(odds - 0.5) < 0.1 ? ["CLOSE WATCH", "gd"] : blow ? ["BLOWOUT", "up"] : null;
    return t ? `<span class="fx-cmk st ${t[1]}">${t[0]}</span>` : "";
  };
  // League pulse: what's happening now, one line each, worked out from the board.
  // If this week's scores hold: the standings by record, who is in the
  // playoffs (seeding rules: division leaders get in) and who moves.
  const holdCalc = () => {
    try {
      const live = data.live?.week, done = data.weeksPlayed || 0, line = data.stats?.playoffTeams || data.playoffTeams || 6;
      const ms = (data.live?.matchups || []).filter((m) => m.home && m.away && (Number(m.home.points) || 0) + (Number(m.away.points) || 0) > 0);
      if (live > done && ms.length) {
        const now = stand(), muOf = {}, proj = now.map((r) => ({ ...r }));
        for (const m of ms) { const a = Number(m.away.points) || 0, h = Number(m.home.points) || 0; for (const [t, mine, opp] of [[m.away, a, h], [m.home, h, a]]) { const r = proj.find((x) => x.owner === t.owner); if (!r) continue; muOf[t.owner] = m.id; r.pointsFor = (r.pointsFor || 0) + mine; if (mine > opp) r.wins++; else if (mine < opp) r.losses++; else r.ties = (r.ties || 0) + 1; } }
        // Plain record order (what members read as the standings); who is in
        // the playoffs still follows the seeding rules (division leaders get in).
        const order = (list) => orderRec(list).map((r) => r.owner), inSet = (list) => new Set(seeds(line, list).map((r) => r.owner));
        const before = order(now), after = order(proj), inB = inSet(now), inA = inSet(proj);
        const ins = after.filter((o) => inA.has(o) && !inB.has(o)), outs = before.filter((o) => inB.has(o) && !inA.has(o));
        const dv = data.divisionOf || {}, dname = (o) => (data.divisions || []).find((d) => d.id === dv[o])?.name || "";
        const ndiv = new Set(Object.values(dv)).size, divTop = new Set(ndiv > 1 ? [...new Set(Object.values(dv))].map((d) => orderRec(proj.filter((r) => dv[r.owner] === d))[0]?.owner) : []), divLead = (o) => divTop.has(o);
        const ordn = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]}`, seedTxt = (o) => `${ordn(after.indexOf(o) + 1)}${divLead(o) && dname(o) ? ` (${esc(dname(o))} leader)` : ""}`;
        // Kept for the sheet a tap opens: every owner now and if it holds.
        holdView = { line, rows: after.map((o, i) => { const r = proj.find((x) => x.owner === o), r0 = now.find((x) => x.owner === o); return { o, seed: i + 1, was: before.indexOf(o) + 1, rec: `${r.wins}-${r.losses}`, rec0: `${r0.wins}-${r0.losses}`, div: divLead(o), inn: inA.has(o) }; }) };
        return { ins, outs, before, after, inA, inB, seedTxt, divLead, dname, line, ordn };
      }
    } catch {}
    return null;
  };
  // Your playoff picture: the asker's own stakes first. Where you would sit
  // by record if this week's scores hold (or now), in or out under the
  // seeding rules, the playoff odds (live while games are on), and a way
  // into the scenarios.
  // Playoff simulator: tap who wins each game left (this week's open
  // games and the rest of the season); your seed, in or out, and every
  // seed update at once. Games already over are fixed.
  let simPick = {};
  // The week's best starters, with photos; tap one for his card over his matchup.
  const openTop = () => {
    const all = []; for (const m of data.live?.matchups || []) for (const t of [m.away, m.home]) for (const p of t?.starters || []) if ((p.pts || 0) > 0) all.push({ ...p, owner: t.owner, mu: m.id });
    const top = all.sort((a, b) => (b.pts || 0) - (a.pts || 0)).slice(0, 15); if (!top.length) return;
    pulseSheet(`TOP PLAYERS · WEEK ${data.live?.week ?? ""}`, `<ol class="fx-tp">${top.map((p, i) => `<li class="${p.owner === me() ? "me" : ""}" data-fxmu="${p.mu}" data-fxtop="${esc(p.name)}" role="button" tabindex="0"><i>${i + 1}</i>${hs(p)}<span><b>${esc(p.name)}<u class="fx-own${p.owner === me() ? " me" : ""}">${esc(String(p.owner).toUpperCase())}</u></b><small>${nflLogo(p.nfl)} ${esc(p.pos || p.slot || "")}${p.line ? ` · ${esc(p.line)}` : ""}</small></span><em>${pts(p.pts)}</em></li>`).join("")}</ol>`);
    const m = document.getElementById("fx-mupop");
    m?.addEventListener("click", (e) => { const r = e.target.closest("[data-fxtop]"); if (!r) return; m.remove(); openMu(Number(r.dataset.fxmu)); const el = [...document.querySelectorAll("#fx-mupop .fx-mr .fx-mc:not(.empty)")].find((x) => x.querySelector(".fx-mc-n b")?.textContent === short(r.dataset.fxtop)); if (el) playerCard(el); });
  };
  const openSim = () => {
    // Every open starts on the favorites; taps from an earlier visit don't linger.
    simPick = {};
    const line = data.stats?.playoffTeams || data.playoffTeams || 6, M = model(), seen = new Set(), games = [];
    for (const r of stand()) for (const x of M.games(r.owner)) { const k = [r.owner, x.op].sort().join("|") + "@" + x.week; if (seen.has(k)) continue; seen.add(k); games.push({ k, week: x.week, a: r.owner, b: x.op, p: x.p, done: !!x.done }); }
    games.sort((x, y) => x.week - y.week || ((x.a === me() || x.b === me()) ? -1 : 1));
    const paint = () => {
      const L = stand().map((r) => ({ ...r }));
      for (const g of games) { const w = g.done ? (g.p > 0.5 ? g.a : g.b) : simPick[g.k] || (g.p >= 0.5 ? g.a : g.b), l = w === g.a ? g.b : g.a; const W = L.find((r) => r.owner === w), Lo = L.find((r) => r.owner === l); if (W) W.wins++; if (Lo) Lo.losses++; }
      // The picked results count for head to head too (ESPN breaks ties with
      // them), so feed them in as decided games while the seeds are worked out.
      const wk0 = data.weekly || [], had = new Set(wk0.map((x) => `${x.week}|${x.owner}`)), extra = [];
      for (const g of games) { if (had.has(`${g.week}|${g.a}`)) continue; const w = g.done ? (g.p > 0.5 ? g.a : g.b) : simPick[g.k] || (g.p >= 0.5 ? g.a : g.b), l = w === g.a ? g.b : g.a; extra.push({ week: g.week, owner: w, opponent: l, points: 1 }, { week: g.week, owner: l, opponent: w, points: 0 }); }
      data.weekly = [...wk0, ...extra];
      let sd, order;
      let ties = "";
      try {
        sd = seeds(line, L).map((r) => r.owner); order = [...sd, ...orderRec(L.filter((r) => !sd.includes(r.owner))).map((r) => r.owner)];
        // Every record shared by two or more teams outside the division winners.
        const nDiv = new Set(L.map((r) => data.divisionOf?.[r.owner]).filter((d) => d != null)).size, dw = new Set(nDiv > 1 ? sd.slice(0, nDiv) : []), grpT = {};
        for (const o of order) { if (dw.has(o)) continue; const r = L.find((x) => x.owner === o); (grpT[`${r.wins}-${r.losses}`] ||= []).push(r); }
        ties = Object.values(grpT).filter((g) => g.length > 1).map((g) => `<li><details><summary><span>TIED ${esc(g[0].wins)}-${esc(g[0].losses)}: ${g.map((r) => esc(r.owner)).join(", ")}</span><em>WHY</em></summary>${tieWhy(g).join("")}</details></li>`).join("");
      } finally { data.weekly = wk0; }
      const my = order.indexOf(me()) + 1, inn = my && my <= line;
      const rec = (o) => { const r = L.find((x) => x.owner === o); return r ? `${r.wins}-${r.losses}` : ""; };
      const head = my ? `<div class="fx-sim-me ${inn ? "in" : "out"}"><b>#${my}</b><span><em>${inn ? "IN THE PLAYOFFS" : "OUT"}</em><small>${rec(me())} · your seed with these results</small></span></div>` : "";
      const lad = `<div class="fx-road-lad" style="--n:${order.length};--line:${line}">${order.map((o, i) => `<i class="${i < line ? "in" : "out"}${o === me() ? " me" : ""}" title="${esc(o)}">${i + 1}</i>`).join("")}</div><ol class="fx-sim-seeds">${order.map((o, i) => `<li class="${i < line ? "in" : ""}${o === me() ? " me" : ""}"><i>${i + 1}</i><b>${esc(o)}</b><small>${rec(o)}</small></li>`).join("")}</ol>`;
      const weeks = [...new Set(games.map((g) => g.week))];
      const list = weeks.map((w) => `<div class="fx-sim-wk">WEEK ${esc(w)}</div>${games.filter((g) => g.week === w).map((g) => { const win = g.done ? (g.p > 0.5 ? g.a : g.b) : simPick[g.k] || (g.p >= 0.5 ? g.a : g.b); const btn = (o, pr) => `<button type="button" data-fxsim="${esc(g.k)}" data-o="${esc(o)}" class="${win === o ? "on" : ""}${o === me() ? " me" : ""}"${g.done ? " disabled" : ""}><b>${esc(o)}</b><small>${g.done ? (win === o ? "WON" : "LOST") : pct(pr)}</small></button>`; return `<div class="fx-sim-g${g.done ? " done" : ""}">${btn(g.a, g.p)}<i>vs</i>${btn(g.b, 1 - g.p)}</div>`; }).join("")}`).join("");
      const body = document.querySelector("#fx-mupop .fx-sim"); if (body) body.innerHTML = `${head}${lad}${ties ? `<ul class="fx-sim-ties">${ties}</ul>` : ""}<p class="fx-whyn">Tap who wins. Starts on the favorite in each game (win % under each name); games already over are locked.</p>${list}<button type="button" class="fx-sim-rs" data-fxsimrs="1">RESET TO FAVORITES</button>`;
    };
    pulseSheet("🎮 PLAYOFF SIMULATOR", '<div class="fx-sim"></div>');
    const m = document.getElementById("fx-mupop");
    m.addEventListener("click", (e) => { const b = e.target.closest("[data-fxsim]"); if (b && !b.disabled) { simPick[b.dataset.fxsim] = b.dataset.o; try { window.noteUse?.("fantasy-sim-pick"); } catch {} paint(); } if (e.target.closest("[data-fxsimrs]")) { simPick = {}; paint(); } });
    paint(); try { window.noteUse?.("fantasy-sim-open"); } catch {}
  };
  // Playoffs: once the live week is past the regular season, the road and
  // the races give way to the real bracket. Seeds from the final standings
  // (division winners first), each round's result or live score, and where
  // the asker stands.
  const regWk = () => data.regularSeasonWeeks || 13;
  const inPO = () => Number(data.live?.week || 0) > regWk() || (data.weeksPlayed || 0) >= regWk();
  // Past champions from the league archive (ESPN, finalStanding 1): year, owner, team.
  const CHAMPS = [[2025, "Jake", "Mr.Burrow's Naberhood"], [2024, "Curt", "Two Dragons"], [2023, "Connie", "Turts McHurts"], [2022, "Marty", "Jordan's Friend"], [2021, "Jake", "Herbert's Sherbert"], [2020, "Dewitt", "TyReek And Destroy"], [2019, "Jordan", "Gooey Bellies"], [2018, "Dewitt", "Tears In Kevin"], [2017, "Curt", "Cinnamon Toast Crunch"], [2016, "Skills", "myfreecams .com"], [2015, "Logan", "Abdullah Oblongatas"], [2014, "Dewitt", "Beaten Bastards"]];
  // Team names by season and owner (from the ESPN league export).
  const TEAMS = {"2014":{"Andrew":"Team Steioff","Jake":"Take it to the Hauschka","Jordan":"The Gooey Bellies","Williams":"Team Williams","Connie":"Drenched in Di Gio","Curt":"Team Stark","Skills":"Sweatpants Boner","Dewitt":"Beaten Bastards","Logan":"Cordarrelle's Corduroys","Cerone":"Team Cerone"},"2015":{"Andrew":"Team Steioff","Jake":"Gotta Pay The Stoll Troll","Jordan":"Gooey Bellies","Nissan":"black tahoe","Connie":"Masterdeflated in the bathroom","Curt":"Team Stark","Skills":"Sweatpants Boner","Dewitt":"Dez Nuts","Logan":"Abdullah Oblongatas","Cerone":"Team Cerone"},"2016":{"Andrew":"Gator Baits","Jake":"Lucky Johnson","Jordan":"Crowcoa Butter","Nissan":"Memories in Black SUV'S","Connie":"No playoff spot To park my Carr","Curt":"Cinnamon Toast Crunch","Skills":"myfreecams .com","Dewitt":"A Tale As Old As Time","Logan":"Gronk's Golden  TATEr Tots","Ryan":"The Famous Grouse"},"2017":{"Andrew":"Gator Baits","Jake":"Lucky Johnson","Jordan":"Beast Mode Gooey Bellies","Nissan":"Memories in Black SUV'S","Connie":"That Pass is on Schedule","Curt":"Cinnamon Toast Crunch","Skills":"myfreecams .com","Dewitt":"CJs For Days","Logan":"Gronk's Golden  TATEr Tots","Ryan":"Auto Grouse"},"2018":{"Andrew":"Gator Baits","Jake":"MaHomie WhoLeo","Jordan":"Butt Snorting Gooey Bellies","Nissan":"The Pie Guys","Connie":"Los garaPollos Hermanos","Curt":"The Sleeping Giants","Skills":"myfreecams .com","Dewitt":"Tears In Kevin","Logan":"Cinnamon Toast Crunch","Ryan":"The Famous Grouse"},"2019":{"Andrew":"High Energy Daddys","Jake":"Keenan and WhoLeo","Jordan":"Gooey Bellies","Nissan":"The Pie Guys","Connie":"Dalvin and the Chipblocks","Curt":"The Sleeping Giants","Skills":"Sweatpants Boner","Dewitt":"Tears In Tevin","Logan":"TyReek and Destroy","Ryan":"Gurley Grouse"},"2020":{"Andrew":"High Energy Daddys","Jake":"Keeping Up w/the Joneses","Jordan":"Gooey Bellies","Nissan":"We're on to  Sweatpant boner","Connie":"Rum Cam","Curt":"Two Aarons One Kupp","Skills":"Sweatpants Boner","Dewitt":"TyReek And Destroy","Logan":"Noah's FANTasy","Ryan":"Bad Players"},"2021":{"Andrew":"High Energy Daddys","Jake":"Herbert's Sherbert","Jordan":"Kupp-ful of Gooey Bellies","Nissan":"Jeudys Chubbie","Connie":"Elliot...... Ouuuch","Curt":"1 More Stafford Passing T.Deebo","Skills":"Sweatpants Boner","Dewitt":"Noah's FANTasy","Logan":"Miles Davis' Pee Pants","Marty":"Atlanta  Marty Griffin"},"2022":{"Andrew":"High Energy Daddys","Jake":"Action Jackson","Jordan":"Gooey Bellies","Nissan":"Waffle House Resident","Connie":"That's a  Jeudy","Curt":"Patty Had A CeeDee Lamb","Skills":"Sweatpants Boner","Dewitt":"It's Ba$ Eating Szn","Logan":"Miles Davis' Pee Pants","Marty":"Jordan's   Friend"},"2023":{"Andrew":"High Energy Daddys","Jake":"Rub n Chubb","Jordan":"Gooey Bellies","Nissan":"Waffle House Resident","Connie":"Turts McHurts","Curt":"Two Dragons","Skills":"Sweatpants Boner","Dewitt":"Pooch's College Fund","Logan":"Kupp of Olave","Marty":"Jordan's   Friend"},"2024":{"Andrew":"Cousins with Downs","Jake":"To Bijan or Not to Bijan","Jordan":"Ladd's Gooey Bellies","Nissan":"Kupp of Rice","Connie":"Stroud to be an aMclaurican","Curt":"Two Dragons","Skills":"Sweatpants Boner","Dewitt":"Singletary's Dingelberries","Logan":"Hill's Pills","Marty":"Jordan's   Friend"},"2025":{"Andrew":"Andrews Achane Penix Hurts","Jake":"Mr.Burrow's Naberhood","Jordan":"Gooey Bellies","Nissan":"The Executioner","Connie":"Carry and the Hendersons","Curt":"Two Dragons","Skills":"Sweatpants Boner","Dewitt":"Purdy Hot Blondes","Logan":"Hunter's Wives","Robert":"NoMartyNoProblem"},"2026":{"Andrew":"Andrews Achane Penix Hurts","Jake":"Mr.Burrow's Naberhood","Jordan":"Jed York's Gooey Bellies","Nissan":"The Executioner","Connie":"Carry and the Hendersons","Curt":"Two Dragons","Skills":"Sweatpants Boner","Dewitt":"Christian Chaplains","Logan":"Hunter's Wives","Robert":"NoMartyNoProblem"}};
  // This season's regular season games, one row per game.
  const seasonGames = () => { const reg = data.regularSeasonWeeks || 13, wk = {}, out = []; for (const w of data.weekly || []) if (Number(w.week) <= reg) (wk[w.week] ||= {})[w.owner] = w; for (const [n, ws] of Object.entries(wk)) for (const w of Object.values(ws)) { const o = ws[w.opponent]; if (!o || w.owner > w.opponent || w.points === o.points) continue; const [W, L] = w.points > o.points ? [w, o] : [o, w]; out.push({ week: Number(n), winner: W.owner, w: Number(W.points), loser: L.owner, l: Number(L.points) }); } return out; };
  // The draft against the season: each pick's points (0 if no one rosters him now).
  const draftRows = () => { const pts0 = {}; for (const list of Object.values(data.rosters || {})) for (const p of list || []) pts0[p.name] = p.season; const rows = (data.draft || []).filter((d) => !/D\/ST|^K$/.test(d.pos)).map((d) => ({ ...d, v: pts0[d.name] ?? 0, gone: !(d.name in pts0) })); const byPts = [...rows].sort((a, b) => b.v - a.v); byPts.forEach((r, i) => { r.prank = i + 1; }); rows.forEach((r, i) => { r.drank = i + 1; }); return rows; };
  // Head to head for every pair of owners: the archive plus this season.
  const rivalsAll = () => { const yr = Number(data.year), reg = data.regularSeasonWeeks || 13, by = {}, wk = {}; for (const w of data.weekly || []) if (Number(w.week) <= reg) (wk[w.week] ||= {})[w.owner] = w; const add = {}; for (const ws of Object.values(wk)) for (const w of Object.values(ws)) { const o = ws[w.opponent]; if (!o || w.owner > w.opponent || w.points === o.points) continue; const k = `${w.owner}|${w.opponent}`, c = (add[k] ||= { a: 0, b: 0 }); if (w.points > o.points) c.a++; else c.b++; } return (data.rivals || []).map((r) => { const [x, y] = [r.a, r.b].sort(), flip = x !== r.a, c = add[`${x}|${y}`] || { a: 0, b: 0 }; let w = (flip ? r.l : r.w) + c.a, l = (flip ? r.w : r.l) + c.b; let a = x, b = y; if (l > w) { [a, b, w, l] = [y, x, l, w]; } return { a, b, w, l, n: w + l, lead: w + l ? w / (w + l) : 0.5 }; }); };
  // Tap a history card: the full all-time list behind it, this season lit.
  const openBoard = (k) => {
    const h = data.history || {}, B = h.boards || {}, yr = Number(data.year) || new Date().getFullYear(), reg = data.regularSeasonWeeks || 13;
    const tn = (o, y) => (Number(y) === yr ? data.teams?.[o]?.name : TEAMS[y]?.[o]) || ""; const row = (i, o, sub, v, me0) => { const y = String(sub).slice(0, 4), wk = (String(sub).match(/wk (\d+)/) || [])[1]; return `<li style="animation-delay:${Math.min(i, 12) * 60}ms" class="${me0 ? "now" : ""}${o === me() ? " me" : ""}"><b>${i + 1}</b><i>${esc(y)}${wk ? `<small>W${esc(wk)}</small>` : ""}</i><span><strong>${esc(o)}</strong><small>${esc(tn(o, y).replace(/\s+/g, " "))}</small></span><em>${v}</em></li>`; };
    let title = "", list = [];
    if (k === "pf") { title = "📈 MOST POINTS IN A SEASON"; list = [...(B.pf || []).map((x) => ({ o: x.owner, s: String(x.year), v: x.v })), ...(h.pace || []).filter((x) => !(B.pf || []).some((y) => y.year === yr && y.owner === x.owner)).map((x) => ({ o: x.owner, s: `${yr}${inPO() ? "" : " pace"}`, v: x.pf, now: true }))].sort((a, b) => b.v - a.v).slice(0, 25).map((x, i) => row(i, x.o, x.s, Math.round(x.v).toLocaleString("en-US"), x.now)); }
    else if (k === "career") { title = "🏦 ALL-TIME POINTS"; const st = data.standings || [], has = new Set((B.pf || []).filter((x) => x.year === yr).map((x) => x.owner)); list = (B.career || []).map((c) => { const now = st.find((r) => r.owner === c.owner), add = now && !has.has(c.owner) ? Number(now.pointsFor) || 0 : 0; return { ...c, v: c.v + add, seasons: c.seasons + (add ? 1 : 0), wins: c.wins + (add ? now.wins || 0 : 0), losses: c.losses + (add ? now.losses || 0 : 0) }; }).sort((a, b) => b.v - a.v).map((c, i) => `<li style="animation-delay:${Math.min(i, 12) * 60}ms" class="${c.owner === me() ? "me now" : ""}"><b>${i + 1}</b><i>${c.seasons}<small>SEASONS</small></i><span><strong>${esc(c.owner)}</strong><small>${c.wins}-${c.losses} · ${Math.round(c.v / Math.max(1, c.seasons)).toLocaleString("en-US")} a season</small></span><em>${Math.round(c.v).toLocaleString("en-US")}</em></li>`); }
    else if (k === "heart" || k === "steal") { const hb = k === "heart"; title = hb ? "💔 HEARTBREAKS" : "🍀 STEALS"; const cur0 = seasonGames().map((g) => hb ? { owner: g.loser, opp: g.winner, year: yr, week: g.week, v: g.l, o: g.w, now: true } : { owner: g.winner, opp: g.loser, year: yr, week: g.week, v: g.w, o: g.l, now: true }); list = [...(B[k] || []), ...cur0].sort((a, b) => hb ? b.v - a.v : a.v - b.v).slice(0, 25).map((x, i) => `<li style="animation-delay:${Math.min(i, 12) * 60}ms" class="${x.now ? "now" : ""}${x.owner === me() ? " me" : ""}"><b>${i + 1}</b><i>${esc(x.year)}<small>W${esc(x.week)}</small></i><span><strong>${esc(x.owner)}</strong><small>${hb ? "lost to" : "beat"} ${esc(x.opp)} ${pts(x.o)}</small></span><em>${pts(x.v)}</em></li>`); }
    else if (k === "dhit" || k === "dbust") { const hit = k === "dhit"; title = hit ? "💎 DRAFT STEALS" : "🧨 DRAFT BUSTS"; const rows = draftRows(); list = (hit ? rows.filter((r) => r.v > 0).sort((a, b) => (b.drank - b.prank) - (a.drank - a.prank)) : rows.filter((r) => r.round <= 5).sort((a, b) => (b.prank - b.drank) - (a.prank - a.drank))).slice(0, 25).map((r, i) => `<li style="animation-delay:${Math.min(i, 12) * 60}ms" class="${r.owner === me() ? "me now" : ""}"><b>${i + 1}</b><i>R${r.round}<small>#${r.pick}</small></i><span><strong>${esc(r.name)}</strong><small>${esc(r.owner)} · ${esc(r.pos)} · ${r.gone ? "dropped" : `${ord(r.prank)} in points`}</small></span><em>${pts(r.v)}</em></li>`); }
    else if (k === "rivals" || k === "rivalsc") { title = "⚔️ RIVALRIES"; const rv = rivalsAll().filter((x) => x.n >= 6); list = (k === "rivals" ? rv.sort((a, b) => b.lead - a.lead || b.n - a.n) : rv.sort((a, b) => Math.abs(a.w - a.l) - Math.abs(b.w - b.l) || b.n - a.n)).slice(0, 25).map((x, i) => `<li style="animation-delay:${Math.min(i, 12) * 60}ms" class="${[x.a, x.b].includes(me()) ? "me now" : ""}"><b>${i + 1}</b><i>${x.n}<small>GAMES</small></i><span><strong>${esc(x.a)}</strong><small>over ${esc(x.b)} · ${Math.round(x.lead * 100)}%</small></span><em>${x.w}-${x.l}</em></li>`); }
    else if (k === "won" || k === "lost") { const w = k === "won"; title = w ? "🔥 LONGEST WIN STREAKS" : "🧊 LONGEST LOSING STREAKS"; list = [...(B[k] || []).map((x) => ({ o: x.owner, s: String(x.year), v: x.n })), ...(h.streaks || []).filter((x) => x.won === w).map((x) => ({ o: x.owner, s: `${yr} · active`, v: x.n, now: true }))].sort((a, b) => b.v - a.v).slice(0, 15).map((x, i) => row(i, x.o, x.s, `${w ? "W" : "L"}${x.v}`, x.now)); }
    else if (k === "weeks") { title = "💥 HIGHEST SCORING WEEKS"; const seen = new Set(), all = []; for (const t of B.weeks || []) { const m = String(t).match(/^(\S+) ([\d.]+) in (\d{4}) week (\d+)/); if (m) { seen.add(`${m[1]}|${m[3]}|${m[4]}`); all.push({ o: m[1], s: `${m[3]} · wk ${m[4]}`, v: Number(m[2]), now: Number(m[3]) === yr }); } } for (const w of data.weekly || []) if (Number(w.week) <= reg && !seen.has(`${w.owner}|${yr}|${w.week}`)) all.push({ o: w.owner, s: `${yr} · wk ${w.week}`, v: Number(w.points) || 0, now: true }); list = all.sort((a, b) => b.v - a.v).slice(0, 25).map((x, i) => row(i, x.o, x.s, pts(x.v), x.now)); }
    if (!list.length) return;
    pulseSheet(title, `${k === "pf" || k === "career" ? `<div class="fx-bdt" role="tablist"><button type="button" class="${k === "pf" ? "on" : ""}" data-fxbdt="pf">📈 Best seasons</button><button type="button" class="${k === "career" ? "on" : ""}" data-fxbdt="career">🏦 All-time totals</button></div>` : ""}${k === "heart" || k === "steal" ? `<div class="fx-bdt" role="tablist"><button type="button" class="${k === "heart" ? "on" : ""}" data-fxbdt="heart">💔 Heartbreaks</button><button type="button" class="${k === "steal" ? "on" : ""}" data-fxbdt="steal">🍀 Steals</button></div>` : ""}${k === "dhit" || k === "dbust" ? `<div class="fx-bdt" role="tablist"><button type="button" class="${k === "dhit" ? "on" : ""}" data-fxbdt="dhit">💎 Steals</button><button type="button" class="${k === "dbust" ? "on" : ""}" data-fxbdt="dbust">🧨 Busts</button></div>` : ""}${k === "rivals" || k === "rivalsc" ? `<div class="fx-bdt" role="tablist"><button type="button" class="${k === "rivals" ? "on" : ""}" data-fxbdt="rivals">😤 Most lopsided</button><button type="button" class="${k === "rivalsc" ? "on" : ""}" data-fxbdt="rivalsc">🤝 Closest</button></div>` : ""}${k === "won" || k === "lost" ? `<div class="fx-bdt" role="tablist"><button type="button" class="${k === "won" ? "on" : ""}" data-fxbdt="won">🔥 Win streaks</button><button type="button" class="${k === "lost" ? "on" : ""}" data-fxbdt="lost">🧊 Losing streaks</button></div>` : ""}<ol class="po-ch fx-bdl">${list.join("")}</ol><p class="fx-note">${k === "dhit" || k === "dbust" ? `${esc(yr)} draft, kickers and D/ST left out. Season points; "dropped" means no one rosters him now.` : `Regular seasons since 2014${k === "career" || k.startsWith("rivals") ? ", this season included" : ". This season in cyan"}.`}</p>`);
    const mp = document.getElementById("fx-mupop"); mp?.classList.add("fx-center");
    mp?.addEventListener("click", (e) => { const t = e.target.closest("[data-fxbdt]"); if (t && t.dataset.fxbdt !== k) openBoard(t.dataset.fxbdt); });
    try { window.noteUse?.("fantasy-board", k); } catch {}
  };
  const openChamps = () => {
    pulseSheet("🏆 PREVIOUS CHAMPIONS", `<ol class="po-ch">${CHAMPS.map(([y, o, t], i) => `<li style="animation-delay:${i * 90}ms" class="${o === me() ? "me" : ""}"><b>${y}</b><span>${esc(o)}</span><em>${esc(t)}</em></li>`).join("")}</ol>`);
    document.getElementById("fx-mupop")?.classList.add("fx-center");
    try { window.noteUse?.("fantasy-champs"); } catch {}
  };
  // Championship odds for the teams still alive: each semi from live points
  // and projections (the same model as the matchup meter), the final from
  // each team's season scoring (a normal curve, about 25 points of swing a side).
  const titleOdds = () => {
    const reg = regWk(), lv = Number(data.live?.week), line = data.stats?.playoffTeams || data.playoffTeams || 6;
    const sd = seeds(line).map((r) => r.owner), ms = (data.live?.matchups || []).filter((m) => m.away && m.home);
    let semis = ms.filter((m) => m.tier === "WINNERS_BRACKET");
    if (!semis.length) semis = ms.filter((m) => [m.away.owner, m.home.owner].some((o) => o === sd[0] || o === sd[1]));
    if (lv !== reg + 2 || semis.length !== 2) return "";
    // Once both semis are decided the final card says it all (Jake, Dec 22).
    if (semis.every((m) => m.final || [m.away, m.home].every((t) => (t?.starters || []).length && t.starters.every((q) => { try { return stOf(q) === "done"; } catch { return false; } })))) return "";
    const avg = {}; for (const r of stand()) avg[r.owner] = (Number(r.pointsFor) || 0) / Math.max(1, reg);
    const fin = (a, b) => ncdf((avg[a] - avg[b]) / (25 * Math.SQRT2));
    const rows = [];
    semis.forEach((m, i) => { const o = semis[1 - i], pA = winP(outlook(m.away), outlook(m.home)); const oA = winP(outlook(o.away), outlook(o.home));
      for (const [t, p] of [[m.away.owner, pA], [m.home.owner, 1 - pA]]) { const title = p * (oA * fin(t, o.away.owner) + (1 - oA) * fin(t, o.home.owner)); rows.push({ o: t, semi: p, title, seed: sd.indexOf(t) + 1 }); } });
    rows.sort((a, b) => b.title - a.title);
    return `<div class="fx-sec fx-odds"><span class="fx-k2">🏆 CHAMPIONSHIP ODDS</span><div class="fx-od-t"><div class="fx-od-h"><span>TEAM</span><span>WIN SEMI</span><span>TITLE</span></div>${rows.map((r) => `<div class="fx-od-r${r.o === me() ? " me" : ""}" data-fxteam="${esc(r.o)}" role="button" tabindex="0"><span><i>${r.seed || ""}</i><b>${esc(r.o)}</b></span><span>${pct(r.semi)}</span><span><u style="--w:${Math.max(3, r.title * 100).toFixed(0)}%"></u><em>${pct(r.title)}</em></span></div>`).join("")}</div><p class="fx-note">Semis from live points and projections; the final from season scoring.</p></div>`;
  };
  // A drama headline in full: the Chief's story, the numbers, and the way to the owners in it.
  const openDrama = (it, owners) => {
    if (!it) return;
    // Players named in the headline: whose they are and their season, from the rosters.
    const txt = `${it.h} ${it.d || ""} ${it.s || ""}`, facts = [...(it.f || [])];
    for (const [o, list] of Object.entries(data.rosters || {})) for (const p of list || []) {
      const last = String(p.name || "").replace(/\s+(jr\.?|sr\.?|ii|iii|iv)$/i, "").split(/\s+/).pop();
      // The full name (or initial and last name), never the last name alone:
      // "Taylor Swift" in a story is not D'Andre Swift.
      const rx = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), first = String(p.name || "").split(/\s+/)[0] || "";
      if (!last || last.length < 3 || !new RegExp(`\\b(${rx(first)}|${rx(first[0] || "")}\\.)\\s+${rx(last)}\\b`, "i").test(txt) || facts.some((y) => y.k.includes(last))) continue;
      facts.push({ k: `${p.name} (${p.pos || p.slot || ""})`, v: `${o}'s · ${pts(p.season)} season · ${pts(p.avg)} a game` });
      if (!owners.includes(o)) owners.push(o);
      if (facts.length >= 5) break;
    }
    it = { ...it, f: facts };
    const mm = (o) => (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(o));
    const body = `<div class="fx-dr"><div class="fx-dr-h"><i aria-hidden="true">${esc(it.e)}</i><b>${esc(it.h)}</b></div>${it.s ? `<p>${esc(it.s)}</p>` : it.d ? `<p>${esc(it.d)}</p>` : ""}${(it.f || []).length ? `<dl class="fx-dr-f">${it.f.map((y) => `<div><dt>${esc(y.k)}</dt><dd>${esc(y.v)}</dd></div>`).join("")}</dl>` : ""}${owners.length ? `<div class="fx-dr-go">${owners.slice(0, 2).map((o) => { const m = mm(o); return m ? `<button type="button" class="fx-dr-b" data-fxmu="${m.id}">${esc(o)}'s matchup ▸</button>` : `<button type="button" class="fx-dr-b" data-fxteam="${esc(o)}">${esc(o)}'s team ▸</button>`; }).join("")}</div>` : ""}</div>`;
    pulseSheet("🎭 PLAYOFF DRAMA", body);
    const mp = document.getElementById("fx-mupop"); mp?.classList.add("fx-center");
    mp?.addEventListener("click", (e) => { const b = e.target.closest("[data-fxmu]"); if (b) { mp.remove(); openMu(Number(b.dataset.fxmu)); } });
  };
  // PLAYOFF DRAMA: the Chief's tabloid headlines on the playoff week just played.
  const dramaHtml = () => { const d = data.drama; if (!d?.items?.length) return ""; return `<div class="fx-sec fx-drama"><span class="fx-k2">🎭 PLAYOFF DRAMA <small>· ${(() => { const r = Number(data.live?.week) - regWk(); return r === 2 ? "SEMIFINAL PREVIEW" : r === 3 ? "CHAMPIONSHIP PREVIEW" : r === 1 ? "ROUND 1 PREVIEW" : `WEEK ${esc(d.week)}`; })()}</small></span><ul>${d.items.map((x, i) => `<li data-fxdrama="${i}" role="button" tabindex="0"><i aria-hidden="true">${esc(x.e)}</i><span><b>${esc(x.h)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ""}</span></li>`).join("")}</ul></div>`; };
  // A Lombardi-style trophy: a football tilted on a slim, tapered stand.
  const LOMBARDI = `<svg class="fxf-lomb" viewBox="0 0 12 22" aria-hidden="true"><ellipse cx="6" cy="5" rx="3.2" ry="4.6" transform="rotate(-28 6 5)" fill="currentColor"/><path d="M5.4 8.6h1.2l.7 8.4H4.7z" fill="currentColor"/><rect x="3.2" y="17" width="5.6" height="1.6" rx=".4" fill="currentColor"/><rect x="2.4" y="18.8" width="7.2" height="2.2" rx=".5" fill="currentColor"/></svg>`;
  // The championship headline (Jake, Dec 22): two lines in an engraved serif
  // with a sun glint. The font loads only here, cut down to these letters.
  const fxfHeadline = () => {
    if (!document.getElementById("fxf-font")) { const l = document.createElement("link"); l.id = "fxf-font"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@900&display=swap&text=0123456789BROCHIEFSFANTASYMP"; document.head.appendChild(l); }
    const l1 = `${data.year || new Date().getFullYear()} BROCHIEFS`, l2 = "FANTASY CHAMPIONSHIP";
    let n = 0;
    const row = (t, c) => `<span class="${c}" aria-hidden="true">${[...t].map((ch) => ch === " " ? `<span class="sp"></span>` : `<span class="lt" style="--i:${n++}">${esc(ch)}</span>`).join("")}</span>`;
    return `<div class="fxf-hl pro-keep" role="heading" aria-level="2" aria-label="${esc(`${l1} Fantasy Championship`)}">${row(l1, "l1")}${row(l2, "l2")}</div>`;
  };
  function finalsCard({ r1a, r1b, sfa, sfb, fin, reg, lv, seedOf, sd }) {
    const a = fin.a, b = fin.b, o = me(), wk = reg + 3, live = lv === wk;
    const mm = live ? (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(a) && [m.away?.owner, m.home?.owner].includes(b)) : null;
    const sideOf = (x) => (mm ? (mm.away?.owner === x ? mm.away : mm.home) : null);
    // Projection: live, from the matchup (points so far plus what is left);
    // before kickoff, the best lineup by season average.
    const projOf = (x) => { const t = sideOf(x); if (t) { try { return outlook(t).exp; } catch {} } const r = data.rosters?.[x] || []; if (!r.length) return null; try { return optimal(r).lineup.reduce((n, l) => n + (Number(l.p?.avg) || 0), 0); } catch { return null; } };
    const short = (n) => { const w = String(n || "").split(" "); return w.length > 1 ? `${w[0][0]}. ${w.slice(1).join(" ")}` : n; };
    const won = fin.w, pts2 = (v) => (v == null ? "–" : pts(v));
    const side = (x) => { const tm = data.teams?.[x] || {}, pj = projOf(x), t = sideOf(x), cur = t ? Number(t.points) || 0 : null;
      return `<div class="fxf-side${x === o ? " me" : ""}${won ? (won === x ? " won" : " lost") : ""}" data-fxteam="${esc(x)}" role="button" tabindex="0" aria-label="Open ${esc(x)}'s team">
        <div class="fxf-who"><i>${seedOf(x)}</i><b>${esc(x)}</b></div><small class="fxf-tm">${esc(tm.name || "")}</small>
        ${(() => { const ys = CHAMPS.filter(([, w]) => w === x).map(([y]) => y).sort((p, q) => p - q); return `<div class="fxf-rings" aria-label="${ys.length ? `Champion in ${ys.join(", ")}` : "No titles yet"}">${ys.length ? ys.map((y) => `<span>${LOMBARDI}${y}</span>`).join("") : `<em>No titles yet</em>`}</div>`; })()}
        <div class="fxf-pts">${won || cur != null ? `<b>${pts2(won ? (x === fin.a ? fin.pa : fin.pb) : cur)}</b><span>${won ? (won === x ? "CHAMPION" : "FINAL") : `PROJ ${pts2(pj)}`}</span>` : `<b>${pts2(pj)}</b><span>PROJECTED</span>`}</div>
      </div>`; };
    // How each got here: a bye or the first-round win, then the semifinal.
    const step = (tag, g, x) => { if (!g) return `<li><i>${tag}</i><span><b>Bye</b><small>top-2 seed</small></span></li>`; const opp = g.a === x ? g.b : g.a, me2 = g.a === x ? g.pa : g.pb, them = g.a === x ? g.pb : g.pa; return `<li><i>${tag}</i><span><b>beat ${esc(opp)}</b><small>${pts(me2)}–${pts(them)}</small></span></li>`; };
    const pathOf = (x) => { const r1 = [r1a, r1b].find((g) => g.a === x || g.b === x), sf = [sfa, sfb].find((g) => g.a === x || g.b === x); return `<ul class="fxf-path">${step("R1", r1, x)}${step("SF", sf, x)}</ul>`; };
    // The full matchup (Jake, Dec 25): every starter slot by slot, live from
    // the matchup once the week is on (the set lineups before it). A big
    // player (a team's top 3 by projection, or 15+ projected or scored) on
    // the field right now glows gold.
    const ORD = ["QB", "RB", "WR", "TE", "FLEX", "D/ST", "K"];
    const set = (x) => ({ owner: x, points: 0, starters: (data.rosters?.[x] || []).filter((p) => p.slot !== "BE" && p.slot !== "IR").sort((p, q) => ORD.indexOf(p.slot) - ORD.indexOf(q.slot)).map((p) => ({ ...p, pts: 0, proj: p.proj ?? p.avg ?? null })) });
    const fullMatchup = () => {
      const L = sideOf(a) || set(a), R = sideOf(b) || set(b);
      if (!L.starters?.length || !R.starters?.length) return "";
      // Gold only for a standout game (Dec 27: a team's top 3 by projection
      // made too much gold): 20+ points, or 12+ and 25% past his projection.
      const big = new Set();
      for (const t of [L, R]) for (const p of t.starters) { const v = Number(p.pts ?? p.points) || 0, pj = Number(p.proj) || 0; if (v >= 20 || (v >= 12 && pj > 0 && v >= pj * 1.25)) big.add(p); }
      const all = [L, R].flatMap((t) => t.starters), onNow = all.filter((p) => stOf(p) === "live").length, bigOn = all.filter((p) => big.has(p) && stOf(p) === "live").length;
      const over = !!won, left = all.filter((p) => stOf(p) === "pre").length; rcNote(all);
      return `<div class="fx-k2 fxf-k fxf-mk"><span>${won ? "FINAL MATCHUP" : mm ? "LIVE MATCHUP" : "THE LINEUPS"}</span>${onNow ? `<em class="fxf-on"><i></i>${onNow} active${bigOn ? ` · ${bigOn} standout` : ""}</em>` : `<em>${won ? "every starter" : mm ? "" : "set lineups"}</em>`}</div><div class="fxf-mu">${mirror(L, R, over, big)}</div>`;
    };
    const head = won ? `🏆 ${esc(won)} IS CHAMPION` : live ? `<u></u>LIVE` : `WEEK ${wk}`;
    return `<div class="po fxf">${fxfHeadline()}<div class="po-h"><span class="po-hl"><span class="po-wk${live && !won ? " on" : ""}">${head}</span></span><button type="button" class="po-chb" data-fxchamps="1">Previous Champions</button></div>
      <div class="fxf-vs">${side(a)}<span class="fxf-v">VS</span>${side(b)}</div>
      ${(() => { if (won) return ""; const pa = projOf(a), pb = projOf(b); if (pa == null || pb == null) return "";
        // Each side's chance from the one model every matchup meter uses
        // (winP on outlook): points so far plus each starter's ESPN projection
        // for what is left of his game, with about 7 points of swing per
        // player per full game still to play (about 21 a team before kickoff).
        // Before the week starts, the same model on the set lineups.
        let w = null; try { w = winP(outlook(sideOf(a) || set(a)), outlook(sideOf(b) || set(b))); } catch {}
        if (w == null || !Number.isFinite(w)) return "";
        const d = pa - pb, lead = d >= 0 ? a : b, la = Math.round(w * 100), lb = 100 - la, fa = Math.min(97, Math.max(3, w * 100));
        // CHAMPIONSHIP OUTLOOK (Dec 27): the chance big, the projected
        // finish, who still has players to come, and one line on why the
        // score now and the chance disagree.
        const oa = outlook(sideOf(a) || set(a)), ob = outlook(sideOf(b) || set(b)), now0 = oa.pts - ob.pts, trail = now0 < 0 ? a : b, lead0 = now0 < 0 ? b : a, oT = trail === a ? oa : ob, oL = trail === a ? ob : oa;
        const nm = (x) => esc(x), pl = (n) => `${n} player${n === 1 ? "" : "s"}`;
        const why = !mm || Math.abs(now0) < 0.5 || oT.left + oT.now === 0 ? "" : `${nm(trail)} trails by ${pts(Math.abs(now0))} with ${pl(oT.left + oT.now)} to go (${pts(oT.exp - oT.pts)} projected) ${oL.left + oL.now ? ` to ${nm(lead0)}'s ${oL.left + oL.now} (${pts(oL.exp - oL.pts)})` : `; ${nm(lead0)} is done`}: ${Math.abs(d) < 0.5 ? "dead even on projection." : (trail === a ? d > 0 : d < 0) ? "enough to pass on projection." : Math.abs(d) < 8 ? "close enough to swing either way." : `${nm(lead0)} stays ahead on projection.`}`;
        const togo = (x, o) => `<small>${o.left + o.now ? `${o.left + o.now} to go` : "all done"}</small>`;
        return `<div class="fxf-pm fxf-ol"><div class="fxf-ol-k">CHAMPIONSHIP OUTLOOK</div><div class="fxf-ol-r"><span class="fxf-ol-s${la >= lb ? " on" : ""}"><b>${la}%</b>${togo(a, oa)}</span><span class="fxf-ol-m"><em>${Math.abs(d) < 0.5 ? "Dead even" : `${nm(lead)} by ${pts(Math.abs(d))}`}</em><small>projected finish</small></span><span class="fxf-ol-s r${lb > la ? " on" : ""}"><b>${lb}%</b>${togo(b, ob)}</span></div><div class="fxf-pm-r"><em class="${la >= lb ? "on" : ""}">${la}%</em><i class="fxf-pmb" role="img" aria-label="${esc(a)} ${la}%, ${esc(b)} ${lb}% to win" title="Chance to win: points so far plus each starter's ESPN projection for what is left, about 7 points of swing per player per game left"><span class="h a"><s class="${la >= lb ? "on" : ""}" style="width:${fa.toFixed(1)}%"></s></span><span class="h b"><s class="${lb > la ? "on" : ""}" style="width:${(100 - fa).toFixed(1)}%"></s></span></i><em class="${lb > la ? "on" : ""}">${lb}%</em></div>${why ? `<p class="fxf-ol-why">${why}</p>` : ""}</div>`; })()}
      ${fullMatchup()}
      <div class="fx-k2 fxf-k">HOW THEY GOT HERE</div><div class="fxf-paths">${pathOf(a)}<span></span>${pathOf(b)}</div></div>`;
  }
  const playoffCard = () => {
    const line = data.stats?.playoffTeams || data.playoffTeams || 6, sd = seeds(line).map((r) => r.owner); if (sd.length < 6) return "";
    const reg = regWk(), wk = data.weekly || [], lv = data.live?.week, o = me();
    const ptsOf = (owner, week) => { const x = wk.find((r) => r.week === week && r.owner === owner); if (x) return { p: x.points, fin: true }; if (lv === week) { const mm = (data.live?.matchups || []).find((m) => m.away?.owner === owner || m.home?.owner === owner); const t = mm && (mm.away?.owner === owner ? mm.away : mm.home); if (t) { const on = (t.starters || []).some((q) => { const st = stOf(q); return st === "live" || st === "done"; });
        // Decided once ESPN says so, or once every starter on both sides has played (ESPN can take a day to flag it).
        const done = !!mm.final || [mm.away, mm.home].every((s2) => (s2?.starters || []).length && s2.starters.every((q) => stOf(q) === "done"));
        return { p: Number(t.points) || 0, fin: done, live: on && !done }; } } return null; };
    const game = (a, b, week) => { if (!a || !b) return { a, b, week }; const pa = ptsOf(a, week), pb = ptsOf(b, week); const fin = pa?.fin && pb?.fin; return { a, b, week, pa: pa?.p, pb: pb?.p, live: !fin && (pa?.live || pb?.live), w: fin ? (pa.p >= pb.p ? a : b) : null }; };
    const seedOf = (x) => sd.indexOf(x) + 1;
    const r1a = game(sd[3], sd[4], reg + 1), r1b = game(sd[2], sd[5], reg + 1);
    const sfa = game(sd[0], r1a.w, reg + 2), sfb = game(sd[1], r1b.w, reg + 2);
    const fin = game(sfa.w, sfb.w, reg + 3);
    const lead = (g, x) => g.w ? g.w === x : g.live && g.pa != null && g.pb != null && g.pa !== g.pb ? (x === g.a ? g.pa > g.pb : g.pb > g.pa) : false;
    const trail = (g, x) => (g.w && g.w !== x) || (g.live && !lead(g, x) && g.pa !== g.pb);
    // Win chance for a game on this week's board (live points + projections).
    const chanceOf = (g, x) => { if (g.w || !g.a || !g.b || g.week !== lv) return null; const mm = (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(g.a) && [m.away?.owner, m.home?.owner].includes(g.b)); if (!mm || !mm.away || !mm.home) return null; try { const a = outlook(mm.away), h = outlook(mm.home), pa = winP(a, h); return mm.away.owner === x ? pa : 1 - pa; } catch { return null; } };
    const fav = (g, x) => { const c = chanceOf(g, x); return c != null && c >= 0.5 ? `<small class="po-wp">${c >= 0.995 ? "99%" : `${Math.round(c * 100)}%`}</small>` : ""; };
    // Before kickoff this week's boxes show each side's projection; once live, points and the favorite's win %.
    const projOf = (g, x) => { if (g.w || g.live || g.week !== lv || !g.a || !g.b) return null; const mm = (data.live?.matchups || []).find((m) => m.away?.owner === x || m.home?.owner === x); const t = mm && (mm.away?.owner === x ? mm.away : mm.home); if (!t) return null; try { return outlook(t).exp; } catch { return null; } };
    const row = (x, p, g) => x ? `<div class="po-r${x === o ? " me" : ""}${lead(g, x) ? " lead" : ""}${trail(g, x) ? " trail" : ""}${g.w && g.w !== x ? " out" : ""}"><i>${seedOf(x)}</i><b>${esc(x)}${fav(g, x)}</b><em>${(() => { const pj = projOf(g, x); return pj != null ? `${p ? pts(p) : ""}<small class="po-pj">proj ${pts(pj)}</small>` : p != null ? pts(p) : ""; })()}</em></div>` : `<div class="po-r tbd"><i></i><b>TBD</b><em></em></div>`;
    // A box opens its matchup when that week's games are on the board.
    const muId = (g) => { if (!g.a || !g.b || g.week !== lv) return null; const mm = (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(g.a) && [m.away?.owner, m.home?.owner].includes(g.b)); return mm ? mm.id : null; };
    const box = (g, cls) => `<div class="po-m ${cls}${g.live ? " live" : ""}${g.a === o || g.b === o ? " mine" : ""}${muId(g) != null ? " tap" : ""}"${muId(g) != null ? ` data-fxmu="${muId(g)}" role="button" tabindex="0"` : ""}>${g.live ? `<span class="po-lv"><u></u>LIVE</span>` : ""}${row(g.a, g.pa, g)}${row(g.b, g.pb, g)}</div>`;
    const champ = fin.w;
    // Both semis decided: the card is the final (Jake, Dec 22): head to head,
    // each side with its owner, team, projection and top four scorers, and
    // how each got here, in place of the whole bracket and the odds table.
    if (sfa.w && sfb.w) return finalsCard({ r1a, r1b, sfa, sfb, fin, reg, lv, seedOf, sd });
    const all = [r1a, r1b, sfa, sfb, fin], lost = all.find((g) => g.w && (g.a === o || g.b === o) && g.w !== o), inSd = sd.includes(o);
    const next = all.find((g) => !g.w && (g.a === o || g.b === o));
    const rnd = (g) => (g === fin ? "the final" : g === sfa || g === sfb ? "the semis" : "round 1");
    const status = !o ? "" : champ === o ? `🏆 Champion` : !inSd ? `Missed the playoffs · ${ord(orderRec(stand()).findIndex((r) => r.owner === o) + 1)} by record` : lost ? `Out in ${rnd(lost)}` : next ? `#${seedOf(o)} seed · ${next.live ? "playing now" : "next"}: ${rnd(next)}${next.a && next.b ? ` vs ${esc(next.a === o ? next.b : next.a)}` : ""}` : `#${seedOf(o)} seed · first-round bye`;
    const anyLive = all.some((g) => g.live);
    return `<div class="po"><div class="po-h"><span class="po-hl"><span class="po-k">🏆 PLAYOFFS</span><span class="po-wk${anyLive ? " on" : ""}">${anyLive ? "<u></u>" : ""}${champ ? "FINAL" : `WEEK ${esc(lv || reg + 1)}`}</span></span><button type="button" class="po-chb" data-fxchamps="1">Previous Champions</button></div>
      <p class="po-st">${status}</p>
      ${(() => { const cur = champ || (sfa.w && sfb.w) || lv >= reg + 3 ? 3 : (r1a.w && r1b.w) || lv >= reg + 2 ? 2 : 1; /* the round still to play, from results (Dec 22: semis decided, still showed SEMIS) */ return `<div class="po-stage">${["ROUND 1", "SEMIS", "FINAL"].map((t, i) => `<span class="${i + 1 === cur ? "on" : i + 1 < cur ? "done" : ""}">${t}</span>`).join("<i>›</i>")}</div>`; })()}
      <div class="po-g">
        <div class="po-c">ROUND 1 · WK ${reg + 1}</div><div class="po-c">SEMIS · WK ${reg + 2}</div>
        ${box(r1a, "r1 ra")}${box(sfa, "sf ra")}
        ${box(r1b, "r1 rb")}${box(sfb, "sf rb")}
      </div>
      <div class="po-fin${fin.live ? " live" : ""}${muId(fin) != null ? " tap" : ""}"${muId(fin) != null ? ` data-fxmu="${muId(fin)}" role="button" tabindex="0"` : ""}><span class="po-fk"><span class="po-ft">🏆</span>FINAL · WK ${reg + 3}</span>${champ ? `<b class="po-cw">${esc(champ)} · CHAMPION</b>` : fin.a || fin.b ? `<span class="po-fm">${fin.a ? `<b class="${lead(fin, fin.a) ? "lead" : ""}">${esc(fin.a)}${fin.pa != null ? ` <em>${pts(fin.pa)}</em>` : ""}</b>` : "<i>TBD</i>"}<small>vs</small>${fin.b ? `<b class="${lead(fin, fin.b) ? "lead" : ""}">${esc(fin.b)}${fin.pb != null ? ` <em>${pts(fin.pb)}</em>` : ""}</b>` : "<i>TBD</i>"}</span>` : ""}</div></div>`;
  };
  const myPicture = () => {
    if (inPO()) return playoffCard();
    const o = me(); if (!o || !(data.standings || []).some((r) => r.owner === o)) return "";
    const line = data.stats?.playoffTeams || data.playoffTeams || 6, hd = holdCalc();
    // Seed (division leaders first, the playoff order) is not the same as
    // rank by record; show both, the seed big.
    const base = hd ? stand().map((r) => ({ ...r })) : stand();
    if (hd) for (const r of base) { const k = hd.after.indexOf(r.owner); r._k = k; }
    const projList = hd ? (() => { const L = stand().map((r) => ({ ...r })); for (const m of data.live?.matchups || []) { const a = Number(m.away?.points) || 0, h = Number(m.home?.points) || 0; if (!(a + h)) continue; for (const [t, x, y] of [[m.away, a, h], [m.home, h, a]]) { const r = L.find((q) => q.owner === t?.owner); if (!r) continue; r.pointsFor = (r.pointsFor || 0) + x; if (x > y) r.wins++; else if (x < y) r.losses++; } } return L; })() : stand();
    const sd = seeds(line, projList).map((r) => r.owner), rest = orderRec(projList.filter((r) => !sd.includes(r.owner))).map((r) => r.owner), seedOrder = [...sd, ...rest];
    const seed = seedOrder.indexOf(o) + 1, rank = orderRec(projList).map((r) => r.owner).indexOf(o) + 1; if (!seed) return "";
    const inn = seed <= line, dv = data.divisionOf || {}, dn = (data.divisions || []).find((d) => d.id === dv[o])?.name || "";
    const lead = hd ? hd.divLead(o) : divWinners().has(o);
    const odds = liveOdds()?.[o]?.playoffs ?? data.stats?.odds?.[o]?.playoffs;
    const ri = races(line).findIndex((r) => r.a === o || r.b === o);
    const go = `data-fxsimopen="1"`;
    const ordx = (k) => `${k}${["th", "st", "nd", "rd"][(k % 100 > 10 && k % 100 < 14) ? 0 : k % 10 < 4 ? k % 10 : 0]}`;
    const n = seedOrder.length, cells = seedOrder.map((x, i) => `<i class="${i < line ? "in" : "out"}${x === o ? " me" : ""}" title="${esc(x)}">${i + 1}</i>`).join("");
    const note = lead && dn ? `${esc(dn)} division leader · ${ordx(rank)} by record` : inn ? `${ordx(rank)} by record` : (() => { const lastIn = projList.find((r) => r.owner === sd[sd.length - 1]), mine = projList.find((r) => r.owner === o), gb = lastIn && mine ? lastIn.wins - mine.wins : 0; return gb > 0 ? `${gb} game${gb === 1 ? "" : "s"} back of the last spot` : "On the bubble"; })();
    return `<div class="fx-road ${inn ? "in" : "out"}"><div class="fx-road-h"><span>ROAD TO THE PLAYOFFS</span><em><i></i>${hd ? "IF SCORES HOLD · " : ""}${inn ? "IN" : "OUT"}</em></div>
      <div class="fx-road-nums"><span><b>${odds == null ? "–" : pct(odds)}</b><small>Playoff odds${liveOdds() ? " · live" : ""}</small></span><span class="r"><b>#${seed}</b><small>${inn ? "Projected seed" : "Projected place"}</small></span></div>
      <div class="fx-road-lad" style="--n:${n};--line:${line}">${cells}</div><div class="fx-road-zn" style="--n:${n};--line:${line}"><span>PLAYOFF ZONE</span><span>OUT</span></div>
      <div class="fx-road-f"><span>${note}</span><button type="button" ${go}>SIMULATE OUTCOMES →</button></div></div>`;
  };

  // League pulse: one featured storyline, the rest as compact tiles, each
  // colored by what it is (green lead, gold close, cyan star, pink last,
  // purple playoffs). Every tile opens its sheet or game.
  // An owner's avatar (team logo, else initials) for the live rows.
  const avOf = (o) => { let t = null; for (const m of data.live?.matchups || []) for (const x of [m.away, m.home]) if (x?.owner === o) t = x; return `<span class="fx-av">${badge(t || { owner: o, logo: data.teams?.[o]?.logo })}</span>`; };
  // Live NFL games: a 2x2 grid under the fantasy matchups; tap for the gamecast.
  const nflGrid = () => {
    const seen = new Set(), gs = [];
    for (const g of Object.values(nfl)) { if (g.state !== "in" || seen.has(g.eid) || !g.away) continue; seen.add(g.eid); gs.push(g); }
    if (!gs.length) return "";
    const cnt = (g) => { let n = 0; for (const mm of data?.live?.matchups || []) for (const t of [mm.away, mm.home]) for (const p of t?.starters || []) if ([g.tm.abbr, g.om.abbr].includes(String(p.nfl || "").toUpperCase())) n++; return n; };
    const side = (t, sc, lead) => `<span class="fx-ng-t${lead ? " lead" : ""}">${nflLogo(t.abbr)}<b>${esc(t.abbr)}</b><em>${sc}</em></span>`;
    return `<div class="fx-sechd"><span>NFL LIVE</span><em class="fx-livep"><i class="fx-dot"></i>${gs.length}</em></div><div class="fx-ng">${gs.map((g) => { const n = cnt(g); return `<button type="button" class="fx-ng-g" data-fxng="${esc(g.tm.abbr)}">${side(g.tm, g.my, g.my > g.their)}${side(g.om, g.their, g.their > g.my)}<small>${g.rz ? '<i class="fx-rz">RZ</i>' : ""}${esc(g.detail)}${n ? ` · ${n} started` : ""}</small></button>`; }).join("")}</div>`;
  };
  const pulseHtml = () => {
    const ms = (data.live?.matchups || []).filter((m) => !m.final && m.home && m.away), tiles = [];
    const sc = (t) => Number(t?.points) || 0, live = ms.filter((m) => sc(m.home) + sc(m.away) > 0 && !muDone(m));
    const big = live.length && [...live].sort((a, b) => Math.abs(sc(b.home) - sc(b.away)) - Math.abs(sc(a.home) - sc(a.away)))[0];
    // In the playoffs the bracket already shows these games: no blowout / closest tiles.
    if (big && !inPO()) { const [w, l] = sc(big.home) >= sc(big.away) ? [big.home, big.away] : [big.away, big.home]; tiles.push({ tone: "up", k: "BLOWOUT WATCH", v: `${avOf(w.owner)}${esc(w.owner)} <i class="fx-vs2">vs</i> ${avOf(l.owner)}${esc(l.owner)} <em>+${pts(sc(w) - sc(l))}</em>`, s: `${pts(sc(w))} – ${pts(sc(l))}`, a: `data-fxmu="${big.id}"` }); }
    const wpOf = (m) => { const a = outlook(m.away), h = outlook(m.home); return winP(a, h); };
    const close = [...live].sort((a, b) => Math.abs(wpOf(a) - 0.5) - Math.abs(wpOf(b) - 0.5))[0];
    if (!inPO() && close && close !== big && Math.abs(wpOf(close) - 0.5) <= 0.25) { const p0 = wpOf(close); tiles.push({ tone: "gd", k: "CLOSEST BATTLE", v: `${avOf(close.away.owner)}${esc(close.away.owner)} <i class="fx-vs2">vs</i> ${avOf(close.home.owner)}${esc(close.home.owner)} <em>${pct(Math.max(p0, 1 - p0))}</em>`, s: `${esc(p0 >= 0.5 ? close.away.owner : close.home.owner)} the slight favorite`, a: `data-fxmu="${close.id}"` }); }
    const all = []; for (const m of data.live?.matchups || []) for (const t of [m.away, m.home]) for (const p of t?.starters || []) all.push({ ...p, owner: t.owner, mu: m.id });
    const top3 = all.sort((a, b) => (b.pts || 0) - (a.pts || 0)).filter((p) => (p.pts || 0) > 0).slice(0, 3);
    // Top performers: the week's three best starters, each a line.
    if (top3.length) tiles.push({ tone: "cy", html: `<span class="fx-bc-k">TOP PERFORMERS</span><span class="fx-top3">${top3.map((p, i) => `<span class="fx-t3"><i>${i + 1}</i>${p.id ? `<img class="fx-hs" src="https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${esc(p.id)}.png&w=200&h=146" alt="" loading="lazy" onerror="this.remove()">` : ""}<b>${esc(p.name)}</b><u class="fx-own${p.owner === me() ? " me" : ""}">${esc(String(p.owner).toUpperCase())}</u><em>${pts(p.pts)}</em></span>`).join("")}</span>`, a: `data-fxpulse="top"` });
    const hd = inPO() ? null : holdCalc();
    if (hd) { const { ins, outs, after, before, seedTxt } = hd; if (ins.length) tiles.push({ tone: "pu", a: `data-fxpulse="hold"`, html: `<span class="fx-bc-k">PLAYOFF SHAKEUP · IF IT HOLDS</span><div class="fx-shk"><span class="in">${avOf(ins[0])}<b>↗ ${esc(ins[0])}</b><small>Enters playoffs · ${String(seedTxt(ins[0])).replace(/ \(.*\)$/, "")}</small></span>${outs.length ? `<i>⇆</i><span class="out"><b>${esc(outs[0])} ↘</b>${avOf(outs[0])}<small>Falls out</small></span>` : ""}</div>` }); else { const mv = after.map((o, i) => ({ o, d: before.indexOf(o) - i })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0]; if (mv && mv.d) tiles.push({ tone: "pu", k: "IF SCORES HOLD", v: `${esc(mv.o)} <em>${mv.d > 0 ? "▲" : "▼"}${Math.abs(mv.d)}</em>`, s: `${mv.d > 0 ? "Up" : "Down"} to ${seedTxt(mv.o)}`, a: `data-fxpulse="hold"` }); } }
    const lo = inPO() ? [] : [...(data.standings || [])].sort((x, y) => (x.wins + (x.ties || 0) / 2) - (y.wins + (y.ties || 0) / 2) || (x.pointsFor || 0) - (y.pointsFor || 0)).slice(0, 3);
    if (lo.length === 3) tiles.push({ tone: "dn", k: "RACE TO LAST", v: `${esc(lo[0].owner)} <em>${lo[0].wins}-${lo[0].losses}</em>`, s: `${esc(lo[1].owner)} ${lo[1].wins}-${lo[1].losses} · ${esc(lo[2].owner)} ${lo[2].wins}-${lo[2].losses}`, a: `data-fxpulse="last"` });
    // Featured: whoever is chasing history, with his weekly scores as bars.
    const pace = {}; for (const r of data.history?.record || []) { const t = String(r.text || ""); if (!/^on pace for/.test(t) || /fewest/.test(t)) continue; const mp = t.match(/on pace for ([\d.]+) points/), mw = t.match(/on pace for (\d+) wins/); const x = pace[r.owner] = pace[r.owner] || {}; if (mp) { x.pf = Number(mp[1]); x.pfRec = /past the record/.test(t); } if (mw) { x.w = Number(mw[1]); x.wRec = /past the record/.test(t); } }
    const [ho, hx] = Object.entries(pace)[0] || [];
    const hs = ho && (data.standings || []).find((r) => r.owner === ho);
    const wks = ho ? (data.weekly || []).filter((w) => w.owner === ho).sort((x, y) => x.week - y.week).map((w) => Number(w.points) || 0) : [];
    // The chase: the points record (from the history line), what he needs a
    // week to beat it, and this week's score so far as a live bar.
    const recTxt = ho ? (data.history?.record || []).find((r) => r.owner === ho && /on pace for [\d.]+ points/.test(r.text))?.text || "" : "";
    const rm = recTxt.match(/\((?:record: )?(\w+), ([\d.]+) in (\d{4})\)/), recPts = rm ? Number(rm[2]) : null, recWho = rm ? rm[1] : "";
    const reg = data.regularSeasonWeeks || 13, scored = Number(hs?.pointsFor) || 0;
    const lm = ho && Number(data.live?.week) > (data.weeksPlayed || 0) ? (data.live?.matchups || []).find((m) => m.away?.owner === ho || m.home?.owner === ho) : null;
    const liveT = lm ? (lm.away?.owner === ho ? lm.away : lm.home) : null, livePts = liveT ? Number(liveT.points) || 0 : null;
    const left = Math.max(0, reg - (data.weeksPlayed || 0)), need = recPts != null && left ? (recPts - scored) / left : null;
    const mx = Math.max(1, ...wks, need || 0, livePts || 0);
    const bars = wks.map((v) => `<i style="height:${Math.max(6, (v / mx) * 100).toFixed(0)}%"${v >= (need ?? Infinity) ? ' class="on"' : ""}></i>`).join("") + (livePts != null ? `<i class="live" style="--h:${Math.max(6, (livePts / mx) * 100).toFixed(0)}%;--goal:${need ? Math.min(100, (need / mx) * 100).toFixed(0) : 0}%" title="This week so far: ${pts(livePts)}"><s></s></i>` : "");
    const line = need != null && need > 0 ? `<b class="fx-bc-need" style="bottom:${Math.min(100, (need / mx) * 100).toFixed(0)}%"><span>${Math.round(need)}</span></b>` : "";
    const say = !hx ? "" : recPts == null ? `${hx.pf ? "Projected season points" : "Projected wins"}` : scored + (livePts || 0) > recPts ? `Past ${esc(recWho)}'s ${Math.round(recPts).toLocaleString("en-US")} already` : `${Math.round(recPts - scored).toLocaleString("en-US")} to pass ${esc(recWho)}'s ${Math.round(recPts).toLocaleString("en-US")}`;
    // Season Watch is a regular season chase: gone once the playoffs start.
    const feat = ho && hs && !inPO() ? `<div class="fx-bc-f" data-fxhist="${esc(ho)}" role="button" tabindex="0"><div><span class="fx-bc-k gd">SEASON WATCH · ${esc(ho.toUpperCase())}</span><b class="fx-bc-big">${hx.pf ? Math.round(hx.pf).toLocaleString("en-US") : hx.w}<i>${(hx.pfRec || hx.wRec) ? "PROJ · RECORD" : "PROJ"}</i></b><small>${say}</small><small class="dim">${hs.wins}-${hs.losses} · ${Math.round(scored).toLocaleString("en-US")} pts${left ? ` · ${left} wk${left === 1 ? "" : "s"} left` : ""}${livePts != null ? ` · ${pts(livePts)} live` : ""}</small></div>${wks.length ? `<div class="fx-bc-bars">${bars}${line}</div>` : ""}</div>` : "";
    const rowsH = tiles.filter((t) => t.k !== "RACE TO LAST").map((t) => t.html ? `<div class="fx-bc-r ${t.tone} fx-bc-x" ${t.a} role="button" tabindex="0">${t.html}</div>` : `<div class="fx-bc-r ${t.tone}" ${t.a} role="button" tabindex="0"><span><span class="fx-bc-k">${t.k}</span><b>${t.v.replace(/ <em>.*<\/em>/, "")}</b><small>${t.s}</small></span><em>${(t.v.match(/<em>(.*)<\/em>/) || [])[1] || ""}</em></div>`).join("");
    const mw = Math.max(1, ...(data.standings || []).map((r) => r.wins));
    const bottom = lo.length === 3 ? `<div class="fx-bc-r dn fx-bc-lo" data-fxpulse="last" role="button" tabindex="0"><span class="fx-bc-k">RACE TO THE BOTTOM</span>${lo.map((r) => `<span class="fx-bc-bar"><b>${esc(r.owner)}</b><i><u style="width:${Math.max(4, (r.wins / mw) * 100).toFixed(0)}%"></u></i><small>${r.wins}-${r.losses}</small></span>`).join("")}</div>` : "";
    if (!feat && !rowsH && !bottom) return "";
    return `<div class="fx-sechd"><span>LEAGUE LIVE</span>${live.length ? '<em class="fx-livep"><i class="fx-dot"></i>LIVE</em>' : ""}</div><div class="fx-bc">${feat}${rowsH}${bottom}</div>`;
  };
  // Tap a player in the live lineup: his card opens under that row (tap
  // again to close): game, points against projection, season numbers.
  const playerCard = (pc) => {
    const row = pc.closest(".fx-mr"), side = pc.classList.contains("l") ? "l" : "r";
    const owner = side === "l" ? row.dataset.fxl : row.dataset.fxr, mm = (data.live?.matchups || []).find((m) => m.away?.owner === owner || m.home?.owner === owner), t = mm?.away?.owner === owner ? mm.away : mm?.home;
    const p = (row.dataset.fxbn ? t?.bench : t?.starters)?.[Number(row.dataset.fxbn && side === "r" ? row.dataset.fxpr : row.dataset.fxpi)]; if (!p) return;
    const r = (data.rosters?.[owner] || []).find((x) => x.name === p.name) || {}, st = stOf(p), left = remaining(p), g = gameLine(p, true);
    const n = (teamNews?.players || []).find((x) => x.name === p.name)?.news?.find((x) => x.headline);
    const html = `<div class="fx-pc-h">${nflLogo(p.nfl)}<b>${esc(p.name)}</b><small>${esc(p.pos || "")} · ${esc(p.nfl || "")} · ${esc(owner)}</small>${p.injury ? `<u class="sev">${esc(statusTxt(p.injury))}</u>` : ""}</div>
      ${g ? `<div class="fx-pc-g ${st}"${(() => { const gg = gameOf(p); return gg?.eid && gg.state !== "pre" ? ` data-fxgc="${esc(String(p.nfl || "").toUpperCase())}" data-fxpl="${esc(p.name)}" role="button" tabindex="0" style="cursor:pointer"` : ""; })()}>${st === "live" ? '<i>LIVE</i>' : st === "done" ? "<i>FINAL</i>" : "<i>UP NEXT</i>"}<span>${g}</span>${r.season != null ? `<b class="fx-pc-ss">${pts(r.season)} <small>SEASON</small> · ${pts(r.avg)} <small>AVG</small></b>` : ""}</div>` : ""}
      ${(() => { const P = p.pts || 0, J = p.proj, d = J != null ? P - J : null, cls = st === "pre" || d == null ? "" : st === "done" ? (d >= 0 ? "up" : "dn") : "", fill = J ? Math.min(100, (P / J) * 100) : 0;
        return `<div class="fx-pc-hero"${(() => { const gg = gameOf(p); return gg?.eid ? ` data-fxgc="${esc(String(p.nfl || "").toUpperCase())}" data-fxpl="${esc(p.name)}" role="button" tabindex="0" style="cursor:pointer"` : ""; })()}><div class="fx-pc-big ${cls}"><b>${st === "pre" ? (J != null ? pts(J) : "–") : pts(P)}</b><small>${st === "pre" ? "PROJECTED" : st === "live" ? "PTS SO FAR" : "PTS"}</small></div>
        <div class="fx-pc-mid">${st === "pre" ? (J != null && r.avg ? `<span class="fx-pc-bar"><i style="width:${Math.min(100, (J / Math.max(J, r.avg)) * 100).toFixed(0)}%"></i></span><span class="fx-pc-vs">avg ${pts(r.avg)} · proj <em class="${J >= r.avg ? "up" : "dn"}">${J >= r.avg ? "above" : "below"} avg</em></span>` : "") : `<span class="fx-pc-bar"><i class="${cls}" style="width:${fill.toFixed(0)}%"></i></span><span class="fx-pc-vs">${J != null ? `proj ${pts(J)}` : "no proj"}${d == null ? "" : st === "done" ? ` <em class="${cls}">${d >= 0 ? "+" : "−"}${pts(Math.abs(d))}</em>` : ` <em>+${pts(left)} left</em>`}</span>`}</div></div>${st === "done" && p.line ? `<div class="fx-pc-bx">${p.line.split(" · ").map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}`; })()}
      ${(() => { const gg = gameOf(p); return gg?.eid && gg.state !== "pre" && typeof window.openNflGamecast === "function" ? `<button type="button" class="fx-pc-gc" data-fxgc="${esc(String(p.nfl || "").toUpperCase())}" data-fxpl="${esc(p.name)}">${nflLogo(gg.away ? gg.tm?.abbr : gg.om?.abbr)}<span>${esc(gg.away ? gg.tm?.abbr : gg.om?.abbr)} ${gg.away ? gg.my : gg.their} · ${esc(gg.away ? gg.om?.abbr : gg.tm?.abbr)} ${gg.away ? gg.their : gg.my}</span>${nflLogo(gg.away ? gg.om?.abbr : gg.tm?.abbr)}<b>${gg.state === "in" ? "GAMECAST" : "GAME LOG"} ›</b></button>` : ""; })()}
      ${n ? `<p class="fx-pc-n${n.note ? " tap" : ""}"${n.note ? ' role="button" tabindex="0" data-fxpcn="1"' : ""}>${kindPill(`${n.headline} ${n.note || ""}`)}${esc(n.headline)}${n.note ? `<span class="fx-pc-nm">${esc(n.note)}</span><u>More ▾</u>` : ""}</p>` : ""}`;
    document.getElementById("fx-plpop")?.remove();
    const m = document.createElement("div");
    m.id = "fx-plpop"; m.className = "fx-team fx-plpop"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", p.name);
    const cut = html.indexOf("</div>") + 6;
    m.innerHTML = `<div class="fx-tcard"><i class="fx-grab"></i><div class="fx-thead">${html.slice(0, cut)}<button type="button" class="fx-x" data-fxx="1" aria-label="Close">✕</button></div><div class="fx-pc">${html.slice(cut)}</div></div>`;
    const card = m.querySelector(".fx-tcard"), close = () => { m.remove(); };
    let sy = null, sx = 0;
    m.addEventListener("touchstart", (e) => { e.stopPropagation(); if (e.touches.length === 1) { sy = e.touches[0].clientY; sx = e.touches[0].clientX; } }, { passive: true });
    m.addEventListener("touchmove", (e) => { if (sy == null) return; const dy = e.touches[0].clientY - sy; if (dy > 0) { card.style.transition = "none"; card.style.transform = `translateY(${dy}px)`; } }, { passive: true });
    m.addEventListener("touchend", (e) => { e.stopPropagation(); if (sy == null) return; const t2 = e.changedTouches[0], dy = t2.clientY - sy, dx = t2.clientX - sx; sy = null; card.style.transition = ""; if (dy > 70 || Math.abs(dx) > 90) close(); else card.style.transform = ""; });
    m.addEventListener("click", (e) => { e.stopPropagation(); if (e.target === m || e.target.closest("[data-fxx]")) close(); const nn = e.target.closest("[data-fxpcn]"); if (nn) nn.classList.toggle("open");
      const ng = e.target.closest("[data-fxng]"); if (ng) { const g = nfl[ng.dataset.fxng]; if (g) { const a = { ...g.tm, score: g.my }, b = { ...g.om, score: g.their }; window.openNflGamecast({ all: true, eventId: g.eid, date: g.date, state: g.state, detail: g.detail, away: g.away ? a : b, home: g.away ? b : a }); } return; }
      const gc = e.target.closest("[data-fxgc]"); if (gc) { const g = nfl[gc.dataset.fxgc]; if (g) { const me0 = { ...g.tm, score: g.my }, op = { ...g.om, score: g.their }; const pl = (() => { for (const mm of data?.live?.matchups || []) for (const t of [mm.away, mm.home]) for (const x of t?.starters || []) if (x.name === gc.dataset.fxpl) return { ...x, owner: t.owner }; return null; })(); window.openNflGamecast({ player: pl ? { name: pl.name, pos: pl.pos, team: pl.nfl, owner: pl.owner, mine: pl.owner === me(), pts: pl.pts, proj: pl.proj, line: pl.line } : null, eventId: g.eid, date: g.date, state: g.state, detail: g.detail, away: g.away ? me0 : op, home: g.away ? op : me0 }); } } });
    m.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    document.body.appendChild(m);
    try { window.noteUse?.("fantasy-player", p.name); } catch {}
  };
  const fxSeen = {}; // matchup id -> last painted leader and scores
  // End of week recap: once every starter in every matchup has played, the
  // week's results, awards and the Chief's take in one sheet.
  const weekOver = () => { const ms = data.live?.matchups || []; return ms.length > 0 && ms.every((m) => m.final || [...(m.away?.starters || []), ...(m.home?.starters || [])].every((p) => { const st = stOf(p); return st === "done" || (!st && (p.pts || p.proj == null)); })); };
  const recapHtml = () => {
    const ms = data.live?.matchups || [], wk = data.live?.week, teams = ms.flatMap((m) => [{ t: m.away, o: m.home }, { t: m.home, o: m.away }]);
    const P = (t) => Number(t?.points) || 0, res = ms.map((m) => { const a = P(m.away), b = P(m.home), w = a >= b ? m.away : m.home, l = a >= b ? m.home : m.away; return { w, l, ws: Math.max(a, b), ls: Math.min(a, b), d: Math.abs(a - b) }; });
    const hi = [...teams].sort((x, y) => P(y.t) - P(x.t))[0], lo = [...teams].sort((x, y) => P(x.t) - P(y.t))[0];
    const close = [...res].sort((x, y) => x.d - y.d)[0], blow = [...res].sort((x, y) => y.d - x.d)[0];
    const starters = teams.flatMap(({ t }) => (t?.starters || []).map((p) => ({ p, o: t.owner })));
    const mvp = [...starters].sort((x, y) => (y.p.pts || 0) - (x.p.pts || 0))[0];
    const bust = [...starters].filter((x) => x.p.proj != null && x.p.pos !== "D/ST" && x.p.pos !== "K").sort((x, y) => ((x.p.pts || 0) - x.p.proj) - ((y.p.pts || 0) - y.p.proj))[0];
    const regret = [...teams].filter(({ t }) => Number.isFinite(t?.best)).map(({ t }) => ({ o: t.owner, v: t.best - P(t) })).sort((x, y) => y.v - x.v)[0];
    const perfect = teams.filter(({ t }) => Number.isFinite(t?.best) && t.best - P(t) < 0.05).map(({ t }) => t.owner);
    const tile = (k, cls, big, who, sub) => `<div class="fx-wr-t ${cls}"><span class="fx-wr-k">${k}</span><b>${big}</b><span class="fx-wr-w">${who}</span>${sub ? `<small>${sub}</small>` : ""}</div>`;
    const tiles = [
      hi && tile("TOP SCORE", "gold", pts(P(hi.t)), esc(hi.t.owner), `beat ${esc(hi.o?.owner || "")}${rankIn(P(hi.t), data.history?.allTime?.hi) ? ` · ${rankIn(P(hi.t), data.history?.allTime?.hi)}` : ""}`),
      lo && tile("LOW SCORE", "pink", pts(P(lo.t)), esc(lo.t.owner), `vs ${esc(lo.o?.owner || "")}${rankIn(P(lo.t), data.history?.allTime?.lo, true) ? ` · ${rankIn(P(lo.t), data.history?.allTime?.lo, true)}` : ""}`),
      close && tile("CLOSEST", "cyan", `${pts(close.d)}`, `${esc(close.w.owner)} over ${esc(close.l.owner)}`, `${pts(close.ws)}–${pts(close.ls)}`),
      blow && tile("BLOWOUT", "purple", `${pts(blow.d)}`, `${esc(blow.w.owner)} over ${esc(blow.l.owner)}`, `${pts(blow.ws)}–${pts(blow.ls)}${blowRank(blow.d) ? ` · ${blowRank(blow.d)}` : ""}`),
      mvp && tile("MVP", "green", pts(mvp.p.pts), `${esc(short(mvp.p.name))}`, `${esc(mvp.o)}${mvp.p.line ? ` · ${esc(mvp.p.line)}` : ""}`),
      bust && tile("BIGGEST BUST", "pink", `${pts(bust.p.pts)}`, `${esc(short(bust.p.name))}`, `${esc(bust.o)} · proj ${pts(bust.p.proj)}`),
      regret && regret.v > 0.05 && tile("BENCH BLUNDER", "pink", `−${pts(regret.v)}`, esc(regret.o), "left on the bench"),
      perfect.length && tile("PERFECT LINEUP", "green", "✓", perfect.map(esc).join(", "), "best possible lineup started"),
    ].filter(Boolean);
    const take = data.take?.week === wk && data.take?.text ? `<div class="fx-wr-chief"><img src="assets/images/chief/chief2-96.webp" alt=""><p>${esc(data.take.text)}</p></div>` : "";
    return `<p class="fx-wr-sub">Every starter has played. Scores can still shift a little with ESPN's stat corrections.</p>
      <ul class="fx-wr-res">${res.map((r) => `<li${r.w?.owner === me() || r.l?.owner === me() ? ' class="me"' : ""}><span class="w">${badge(r.w)}<b>${esc(r.w?.owner || "")}</b><em>${pts(r.ws)}</em></span><i>def.</i><span class="l"><em>${pts(r.ls)}</em><b>${esc(r.l?.owner || "")}</b>${badge(r.l)}</span></li>`).join("")}</ul>
      <div class="fx-wr-g">${tiles.join("")}</div>${take}`;
  };
  const openRecap = () => {
    if (!window.__liveView) try { localStorage.setItem(`brochiefs_fx_rc_${data.live?.week}`, "1"); } catch {}
    pulseSheet(`WEEK ${data.live?.week} RECAP`, recapHtml());
    try { window.noteUse?.("fantasy-week-recap"); } catch {}
  };
  // Desktop only: the matchup as a full page, with both benches, what each
  // lineup left on the bench and points by position beside the lineups.
  const wideMu = () => !document.documentElement.classList.contains("phone") && innerWidth >= 1100;
  const muSide = (mid) => {
    const mm = (data.live?.matchups || []).find((x) => x.id === mid); if (!mm) return "";
    const fl = mm.home?.owner === me(), L = fl ? mm.home : mm.away, Rt = fl ? mm.away : mm.home;
    const grp = (t) => { const o = {}; for (const p of t?.starters || []) o[p.slot] = (o[p.slot] || 0) + (p.pts || 0); return o; };
    const ga = grp(L), gb = grp(Rt), slots = [...new Set([...(L?.starters || []), ...(Rt?.starters || [])].map((p) => p.slot))];
    const pos = `<div class="fx-pg-box"><h4>POINTS BY POSITION</h4><div class="fx-pg-pos">${slots.map((k) => { const a = ga[k] || 0, b = gb[k] || 0, t = a + b || 1; return `<div class="fx-pg-pr"><b class="${a > b ? "w" : ""}">${pts(a)}</b><span class="fx-pg-pb"><i class="a" style="width:${((a / t) * 100).toFixed(0)}%"></i><i class="b" style="width:${((b / t) * 100).toFixed(0)}%"></i></span><b class="${b > a ? "w" : ""}">${pts(b)}</b><small>${esc(k)}</small></div>`; }).join("")}</div></div>`;
    const bench = (t, k) => { const b = (t?.bench || []).slice().sort((x, y) => (y.pts || 0) - (x.pts || 0)), tot = b.reduce((n, p) => n + (p.pts || 0), 0), left = Number.isFinite(t?.best) ? Math.max(0, t.best - (t.points || 0)) : null;
      return `<div class="fx-pg-bn ${k}"><div class="fx-pg-bh"><b>${esc(t?.owner || "")}</b><small>BENCH ${pts(tot)}</small></div>${left != null ? `<p class="fx-pg-best">Best lineup <b>${pts(t.best)}</b> · ${left > 0.05 ? `<em>${pts(left)} left on bench</em>` : "<em class=\"ok\">set perfectly</em>"}</p>` : ""}<ul>${b.map((p) => `<li class="${stOf(p)}">${nflLogo(p.nfl) || "<span></span>"}<span class="fx-pg-bp"><b>${esc(short(p.name))}</b><small>${esc(p.slot === "IR" ? "IR" : p.pos || "")}${stOf(p) === "done" && p.line ? ` · ${esc(p.line)}` : gameLine(p, true) ? ` · ${gameLine(p, true)}` : ""}</small></span><em>${stOf(p) === "pre" ? "–" : pts(p.pts)}</em></li>`).join("") || "<li class=\"none\">No bench</li>"}</ul></div>`; };
    return `${pos}<div class="fx-pg-box"><h4>BENCH</h4><div class="fx-pg-bns">${bench(L, "a")}${bench(Rt, "b")}</div></div>`;
  };
  // Phone: both benches under the lineups, mirrored like the starters
  // (best bench first), with what each lineup left on the bench.
  const benchMirror = (id) => {
    const mm = (data.live?.matchups || []).find((x) => x.id === id); if (!mm) return "";
    const fl = mm.home?.owner === me(), L = fl ? mm.home : mm.away, Rt = fl ? mm.away : mm.home;
    const bl = (t) => (t?.bench || []).map((p, i) => ({ p, i })).filter((x) => x.p.slot !== "IR").sort((x, y) => (y.p.pts || 0) - (x.p.pts || 0));
    const a = bl(L), b = bl(Rt), n = Math.max(a.length, b.length); if (!n) return "";
    const left = (t) => (Number.isFinite(t?.best) ? Math.max(0, t.best - (Number(t.points) || 0)) : null), la = left(L), lb = left(Rt);
    const lt = (v) => (v == null ? "" : v > 0.05 ? `${pts(v)} left on bench` : "best lineup ✓");
    let rows = ""; for (let i = 0; i < n; i++) { const x = a[i], y = b[i]; rows += `<div class="fx-mr fx-bnr" data-fxbn="1" data-fxpi="${x ? x.i : -1}" data-fxl="${esc(L?.owner || "")}" data-fxr="${esc(Rt?.owner || "")}">${cell(x?.p, "l")}<i class="fx-ms">BN</i>${cell(y?.p, "r")}</div>`.replace('data-fxpi="' + (x ? x.i : -1) + '"', `data-fxpi="${x ? x.i : -1}" data-fxpr="${y ? y.i : -1}"`); }
    return `<div class="fx-bnh"><span>${esc(lt(la))}</span><b>BENCH</b><span>${esc(lt(lb))}</span></div><div class="fx-mir fx-bnm">${rows}</div>`;
  };
  const muBody = (id) => wideMu() ? `<div class="fx-pg"><div class="fx-pg-main">${fullById[id] || ""}</div><aside class="fx-pg-side">${muSide(id)}</aside></div>` : (() => { const f = fullById[id] || "", bn = benchMirror(id), k = f.lastIndexOf('<p class="fx-note fx-sdkey"'); return k >= 0 ? f.slice(0, k) + bn + f.slice(k) : f + bn; })();
  const openMu = (id) => {
    document.getElementById("fx-mupop")?.remove();
    const m = document.createElement("div");
    m.id = "fx-mupop"; m.className = "fx-team"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Matchup");
    // Swipe sideways (or tap the dots) for the other matchups, yours first.
    const ids = (data.live?.matchups || []).map((x) => x.id).sort((x, y) => { const mx = (k) => { const mm = data.live.matchups.find((z) => z.id === k); return mm && (mm.home?.owner === me() || mm.away?.owner === me()) ? 0 : 1; }; return mx(x) - mx(y); });
    const at = Math.max(0, ids.indexOf(id)), go = (d) => { const n = ids[(at + d + ids.length) % ids.length]; if (n != null && n !== id) { openMu(n); try { window.noteUse?.("fantasy-matchup-swipe"); } catch {} } };
    m.innerHTML = `<div class="fx-tcard fx-mucard" data-id="${id}"><div class="fx-thead"><span class="fx-k2">WEEK ${esc(data.live?.week || "")} MATCHUP</span>${ids.length > 1 ? `<span class="fx-mudots">${ids.map((k, i) => `<i class="${i === at ? "on" : ""}" data-fxgo="${k}"></i>`).join("")}</span>` : ""}<small class="fx-swhint">swipe down to close</small><button type="button" class="fx-x" data-fxx="1" aria-label="Close">✕</button></div><div class="fx-popbody">${muBody(id)}</div></div>`;
    if (wideMu()) m.classList.add("fx-page");
    let sx = null, sy = 0;
    m.addEventListener("touchstart", (e) => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
    m.addEventListener("touchend", (e) => { if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); }, { passive: true });
    m.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); });
    m.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-fxgo]"); if (dot) return openMu(Number(dot.dataset.fxgo));
      const kb = e.target.closest("[data-fxkbi]"); if (kb) { const [sd, i] = kb.dataset.fxkbi.split(":"); let box = kb.parentElement; while (box && !box.querySelector(".fx-mr")) box = box.parentElement; const c = box?.querySelector(`.fx-mr[data-fxpi="${i}"] .fx-mc.${sd}:not(.empty)`); if (c) return playerCard(c); }
      const pc = e.target.closest(".fx-mr .fx-mc:not(.empty)"); if (pc) return playerCard(pc);
      if (e.target === m || e.target.closest("[data-fxx]")) { chipOpen = null; return m.remove(); }
      const ch = e.target.closest("[data-fxchip]");
      if (ch) { const k = ch.dataset.fxchip, mid = Number(ch.dataset.mid); chipOpen = chipOpen?.mid === mid && chipOpen.k === k ? null : { mid, k }; try { window.noteUse?.("fantasy-h2h", k); } catch {} return paint(); }
      const side = e.target.closest("[data-fxteam]");
      if (side) { m.remove(); insOpen = null; openTeam(side.dataset.fxteam); }
    });
    document.body.appendChild(m);
  };
  function paint() {
    if (!data) { root.innerHTML = `<div class="fx-head"><span class="fx-k">FANTASY</span></div><p class="fx-note">Loading the league…</p>`; return; }
    const lw = data.live, week = lw?.week || data.weeksPlayed + 1;
    const anyLive = Object.values(nfl).some((g) => g.state === "in");
    // The signed-in owner's matchup first, marked as theirs.
    const mine = (m) => m.home?.owner === me() || m.away?.owner === me();
    rivUsed = new Set();
    const cards = [...(lw?.matchups || [])].sort((a, b) => mine(b) - mine(a)).map((m) => {
      const isOpen = true, oa = outlook(m.away), oh = outlook(m.home);
      const wp = m.final ? null : winP(oa, oh);
      const h = data.h2h?.[`${m.away?.owner}|${m.home?.owner}`];
      // Closed: a small scorebug card, two owners and their scores, the
      // leader bright, a thin win-chance bar. Open: the full matchup.
      {
        // Yours on the left; each row shows the projected final beside the
        // live score; the bar splits in the two owners' colors.
        const flip = m.home?.owner === me(), A = flip ? m.home : m.away, B = flip ? m.away : m.home, pa = flip ? oh : oa, pb = flip ? oa : oh, w = wp == null ? null : flip ? 1 - wp : wp;
        // The card's state sets how loud it is: nothing scored yet stays
        // quiet, a tie stays neutral, a close one gets a little more
        // contrast, a clear leader a little emphasis on their side.
        const sa = Number(A?.points) || 0, sb = Number(B?.points) || 0, tot = sa + sb;
        const state = tot <= 0 ? "zero" : sa === sb ? "tie" : Math.abs(sa - sb) <= Math.max(8, tot * 0.08) ? "close" : "clear";
        const lead = sa > sb ? "a" : sb > sa ? "b" : "";
        // A brief flash when the lead changes hands, and a pop on a score
        // that moved, compared with the last paint.
        const prev = fxSeen[m.id], took = prev && prev.lead && lead && prev.lead !== lead, bump = (k, v) => prev && prev[k] !== v ? " bump" : "";
        fxSeen[m.id] = { lead, a: sa, b: sb };
        const row = (t, o, side, v) => `<span class="fx-cr s-${side}${lead === side ? " lead" : ""}${t?.owner === me() ? " me" : ""}">${badge(t)}<b>${esc(t?.owner || "")}${mine(m) && (t?.name || data.teams?.[t?.owner]?.name) ? `<small class="fx-tmn" title="${esc(t?.name || data.teams?.[t?.owner]?.name)}">${esc(t?.name || data.teams?.[t?.owner]?.name)}</small>` : ""}${!mine(m) ? (muDone(m) ? "" : `<small class="fx-tmn fx-cpj">proj ${pts(outlook(t).exp)}</small>`) : ""}</b><em class="fx-sc${bump(side, v)}">${pts(t?.points)}</em>${mine(m) && !m.final ? (() => { const o = outlook(t), n = (o.left || 0) + (o.now || 0); return `<small class="fx-lft">${n ? `${n} left · proj ${pts(o.exp)}` : "all played"}</small>`; })() : ""}</span>`;
        // Battle meter: each side's chance to win, a crisp
        // divider where they meet; empty and neutral before anyone scores.
        // The bar is the chance to win: live odds while it is on, settled once final, score share only when no odds exist.
        const odds = m.final ? (sa > sb ? 1 : sa < sb ? 0 : 0.5) : w != null ? w : tot > 0 ? sa / tot : null;
        const share = odds == null ? 50 : m.final ? odds * 100 : Math.min(97, Math.max(3, odds * 100));
        const mstate = odds == null ? "zero" : Math.abs(odds - 0.5) < 0.12 ? "close" : "clear";
        const meter = `<span class="fx-meter ${mstate}" title="${odds == null ? "No odds yet" : `Win chance: ${esc(A?.owner)} ${pct(odds)} · ${esc(B?.owner)} ${pct(1 - odds)}`}" aria-label="${odds == null ? "" : `Win chance ${esc(A?.owner)} ${pct(odds)}`}">${odds != null ? `<i class="a" style="width:${share.toFixed(1)}%"></i><i class="b" style="width:${(100 - share).toFixed(1)}%"></i><s style="left:${share.toFixed(1)}%"></s>` : ""}</span>`;
        var card = `<div class="fx-card-mu ${state}${mine(m) ? " mine" : ""}${m.final ? " final" : ""}${took ? " took" : ""}" data-fxmu="${m.id}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${esc(A?.owner)} ${pts(sa)} against ${esc(B?.owner)} ${pts(sb)}">
          ${mine(m) ? `<span class="fx-cmk">YOUR MATCHUP</span>` : muDone(m) ? "" : storyTag(sa, sb, odds)}${muDone(m) ? `<span class="fx-cfin">FINAL</span>` : ""}${row(A, B, "a", sa)}${mine(m) ? `<span class="fx-vs" aria-hidden="true">VS</span>` : ""}${row(B, A, "b", sb)}
          ${h ? `<span class="fx-riv${mine(m) ? " mine" : ""}">${mine(m) && h?.regularSeason ? `<span class="fx-riv-h2h">H2H ${(() => { const w = {}; for (const t of [h.regularSeason, h.playoffs]) { const mm = String(t || "").match(/^(\S+) (\d+)-(\d+) (\S+)$/); if (mm) { w[mm[1]] = (w[mm[1]] || 0) + +mm[2]; w[mm[4]] = (w[mm[4]] || 0) + +mm[3]; } } return `${w[A?.owner] || 0}-${w[B?.owner] || 0}`; })()}</span>` : ""}${rivalry(h, A?.owner, B?.owner, sa, sb, muDone(m))}</span>` : ""}${meter}
        </div>`;
      }
      if (!isOpen) return { card, full: "", mine: mine(m) };
      const fl = m.home?.owner === me(), L = fl ? m.home : m.away, Rt = fl ? m.away : m.home, oL = fl ? oh : oa, oR = fl ? oa : oh, wL = wp == null ? null : fl ? 1 - wp : wp;
      if (m.final) { oL.final = oR.final = true; }
      const over = m.final || (!(oL.left || oL.now) && !(oR.left || oR.now)), anyOn = [...(L?.starters || []), ...(Rt?.starters || [])].some((x) => stOf(x) === "live");
      return { id: m.id, card, mine: mine(m), full: `<div class="fx-mu open${m.final ? " final" : ""}${mine(m) ? " mine" : ""}" data-fxmu="${m.id}">
        ${(() => { const g = h?.games || [], on = chipOpen?.mid === m.id && chipOpen.k === "all", mid = h?.regularSeason ? `<span class="fx-bh-h2h${g.length ? " tap" : ""}${on ? " on" : ""}"${g.length ? ` data-fxchip="all" data-mid="${m.id}" role="button" tabindex="0" aria-expanded="${on}" aria-label="All-time head to head, tap for every meeting"` : ""}>${allTime(h, L?.owner || true)}</span>` : ""; return `${vsHead(L, Rt, oL, oR, over, mid)}${on ? `<div class="fx-chipt">${tbl(["Year", "Wk", "Winner", "Score"], g.map((x) => ({ me: x.winner === me(), c: [x.year, `${x.week}${x.playoff ? " P" : ""}`, esc(x.winner), `${pts(x.w)}–${pts(x.l)}`] })))}<p class="fx-whyn">All time, playoffs included${g.some((x) => x.playoff) ? " · P = playoff week" : ""}.</p></div>` : ""}`; })()}${over ? finalMeter(L, Rt) : wL != null ? battleMeter(L, Rt, wL) : ""}${over ? "" : keyBattle(L, Rt)}
        ${mirror(L, Rt, over)}${over ? "" : `<p class="fx-note fx-sdkey"><span>points / projection</span>${anyOn ? '<span class="fx-k-live">LIVE: playing</span><span><s class="fx-ball"></s>has the ball</span>' : ""}</p>`}
      </div>` };
    });
    // Tap a card: the full breakdown opens in a pop-up.
    const myMu = wideMu() ? cards.find((g) => g.mine) : null;
    const games = cards.filter((g) => g !== myMu).map((g) => g.card).join("");
    fullById = Object.fromEntries(cards.map((g) => [g.id, g.full]));
    const pop = document.querySelector("#fx-mupop .fx-tcard");
    if (pop && fullById[pop.dataset.id]) pop.querySelector(".fx-popbody").innerHTML = muBody(Number(pop.dataset.id));
    const prevVals = Object.fromEntries([...root.querySelectorAll(".fx-road-nums b, .fx-bc-big, .fx-bc-r > em")].map((el, i) => [`${el.className.replace(" bump", "")}|${el.parentElement?.className}|${i}`, el.textContent]));
    // Once the final is set, its headline names the page: no FANTASY · year row (Jake, Dec 22).
    const poHtml = inPO() ? playoffCard() : "", isFinal = poHtml.includes('class="po fxf"');
    root.innerHTML = `<div class="fx-l${isFinal ? " fx-final" : ""}">
      ${isFinal ? "" : `<div class="fx-head"><span class="fx-k">FANTASY · ${esc(data.year)}</span><span class="fx-wk">${anyLive ? `<i class="fx-dot"></i>LIVE · ` : ""}WEEK ${esc(week)}</span></div>`}
      ${inPO() ? poHtml + titleOdds() + dramaHtml() : ""}
      ${weekOver() ? `<button type="button" class="fx-take-btn fx-rc-btn${(() => { try { return localStorage.getItem(`brochiefs_fx_rc_${data.live?.week}`) ? " read" : ""; } catch { return ""; } })()}" data-fxrecap="1"><img src="assets/images/chief/chief2-96.webp" alt=""><span class="fx-k2">WEEK ${esc(data.live?.week)} RECAP</span><em>results, awards${data.take?.week === data.live?.week ? " and the Chief" : ""}</em><i>▸</i></button>` : data.take?.text ? `<button type="button" class="fx-take-btn${(() => { try { return localStorage.getItem(`brochiefs_fx_take_${data.take.week}`) ? " read" : ""; } catch { return ""; } })()}" data-fxtake="1"><img src="assets/images/chief/chief2-96.webp" alt=""><span class="fx-k2">WEEK ${esc(data.take.week)} RECAP</span><em>from the Chief</em><i>▸</i></button>` : ""}
      ${myMu ? `<div class="fx-sechd"><span>YOUR MATCHUP</span></div><div class="fx-mine-pg" data-id="${myMu.id}">${muBody(myMu.id)}</div><div class="fx-sechd"><span>AROUND THE LEAGUE</span></div>` : ""}
      ${games ? `<div class="fx-mus${myMu ? " fx-mus4" : ""}">${games}</div>` : `<p class="fx-note">This week's matchups show once ESPN posts them.</p>`}
      ${nflGrid()}
      ${!wideMu() && !inPO() ? myPicture() : ""}
      </div><aside class="fx-rail">${wideMu() && !inPO() ? myPicture() : ""}${pulseHtml()}</aside><div class="fx-l2">
      ${tables()}
      ${historyHtml()}
      ${teamNewsHtml()}
      ${awards()}
      <p class="fx-note">From ESPN · updated ${esc(new Date(data.exportedAt).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" }))}</p></div>`;
    // A number that changed since the last paint (a seed, a lead, a pace) pops once.
    [...root.querySelectorAll(".fx-road-nums b, .fx-bc-big, .fx-bc-r > em")].forEach((el, k) => { const was = prevVals[`${el.className}|${el.parentElement?.className}|${k}`]; if (was != null && was !== el.textContent) el.classList.add("bump"); });
  }

  // Any owner's name on the Fantasy page or its sheets opens that owner's
  // team, wherever it sits (a bare name was a dead tap).
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!data || !(t instanceof Element) || !t.closest("#fx, .fx-team")) return;
    if (t.closest("button, a, summary, input, select, [role='button'], .fx-mc, .fx-why, .fx-mine-pg")) return;
    // Anything already wired (every data-fx* hook) keeps its own tap.
    for (let el = t; el && el !== document.body; el = el.parentElement) if ([...el.attributes].some((a) => a.name.startsWith("data-fx"))) return;
    const name = (t.textContent || "").trim();
    if (!name || t.children.length > 1) return;
    const o = (data.standings || []).map((r) => r.owner).find((x) => x === name || x.toUpperCase() === name.toUpperCase());
    if (!o) return;
    document.querySelectorAll("#fx-mupop, #fx-plpop").forEach((x) => x.remove());
    try { window.noteUse?.("fantasy-name-tap"); } catch {}
    openTeam(o);
  });
  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-fxrecap]")) return openRecap();
    if (e.target.closest("[data-fxtake]")) {
      // The Chief's recap in a pop-up, so it never pushes the matchups down.
      if (!window.__liveView) try { localStorage.setItem(`brochiefs_fx_take_${data.take.week}`, "1"); } catch {}
      document.getElementById("fx-team")?.remove();
      const m = document.createElement("div");
      m.id = "fx-team"; m.className = "fx-team"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "The Chief's recap");
      m.innerHTML = `<div class="fx-tcard"><div class="fx-thead"><img class="fx-badge" src="assets/images/chief/chief2-96.webp" alt=""><span class="fx-nm"><b>Week ${esc(data.take.week)} recap</b><small>from the Chief</small></span><button type="button" class="fx-x" data-fxx="1" aria-label="Close">✕</button></div><p class="fx-take-p">${esc(data.take.text)}</p></div>`;
      m.addEventListener("click", (ev) => { if (ev.target === m || ev.target.closest("[data-fxx]")) m.remove(); });
      document.body.appendChild(m);
      try { window.noteUse?.("fantasy-recap"); } catch {}
      return;
    }
    const t = e.target.closest("[data-fxtab]");
    if (t) { tab = t.dataset.fxtab; card = null; if (tab === "both") loadPickem(); try { window.noteUse?.("fantasy-tab", tab); } catch {} return paint(); }
    const o = e.target.closest("[data-fxo]");
    if (o) { insOpen = null; return openTeam(o.dataset.fxo); }
    const side = e.target.closest("[data-fxteam]");
    if (side) { e.stopPropagation(); return openTeam(side.dataset.fxteam); }
    if (e.target.closest("[data-fxlink]")) { try { window.noteUse?.("fantasy-news-link"); } catch {} return; }
    const nw = e.target.closest("[data-fxnp]");
    if (nw) { const id = nw.dataset.fxnp; newsOpen = newsOpen === id ? null : id; if (newsOpen) { try { window.noteUse?.("fantasy-news"); } catch {} } return paint(); }
    if (e.target.closest("[data-fxnewsall]")) { newsAll = !newsAll; return paint(); }
    const ng = e.target.closest("[data-fxng]"); if (ng) { const g = nfl[ng.dataset.fxng]; if (g) { const a = { ...g.tm, score: g.my }, b = { ...g.om, score: g.their }; window.openNflGamecast({ all: true, eventId: g.eid, date: g.date, state: g.state, detail: g.detail, away: g.away ? a : b, home: g.away ? b : a }); } return; }
    const bd = e.target.closest("[data-fxbd]"); if (bd) { e.stopPropagation(); return openBoard(bd.dataset.fxbd); }
    // A drama headline: the owner it names, their matchup if it is on the board, else their team.
    const dr = e.target.closest("[data-fxdrama]"); if (dr) { const it = data.drama?.items?.[Number(dr.dataset.fxdrama)]; const txt = `${it?.h || ""} ${it?.d || ""}`; const owners = (data.standings || []).map((r) => r.owner).filter((o) => new RegExp(`\\b${o}\\b`, "i").test(txt)).sort((a, b) => txt.toLowerCase().indexOf(a.toLowerCase()) - txt.toLowerCase().indexOf(b.toLowerCase())); try { window.noteUse?.("fantasy-drama", it?.h || ""); } catch {} return openDrama(it, [...new Set([...(it?.o || []).filter((o) => (data.standings || []).some((r) => r.owner === o)), ...owners])]); }
    if (e.target.closest(".fx-mine-pg")) {
      const kb = e.target.closest("[data-fxkbi]"); if (kb) { const [sd, i] = kb.dataset.fxkbi.split(":"); let box = kb.parentElement; while (box && !box.querySelector(".fx-mr")) box = box.parentElement; const c = box?.querySelector(`.fx-mr[data-fxpi="${i}"] .fx-mc.${sd}:not(.empty)`); if (c) return playerCard(c); }
      const pc = e.target.closest(".fx-mr .fx-mc:not(.empty)"); if (pc) return playerCard(pc);
      const ch = e.target.closest("[data-fxchip]"); if (ch) { const k = ch.dataset.fxchip, mid = Number(ch.dataset.mid); chipOpen = chipOpen?.mid === mid && chipOpen.k === k ? null : { mid, k }; return paint(); }
      const tm = e.target.closest("[data-fxteam]"); if (tm) return openTeam(tm.dataset.fxteam);
      return;
    }
    const hx = e.target.closest("[data-fxh]");
    if (hx && !e.target.closest(".fx-why")) { histOpen = histOpen === hx.dataset.fxh ? null : hx.dataset.fxh; try { window.noteUse?.("fantasy-history", hx.dataset.fxh.split("|")[0]); } catch {} return paint(); }
    if (e.target.closest("[data-fxrace]")) { try { window.noteUse?.("fantasy-race"); } catch {} return openRace(Number(e.target.closest("[data-fxrace]").dataset.fxrace) || 0); }
    if (e.target.closest("[data-fxchamps]")) return openChamps();
    if (e.target.closest("[data-fxsimopen]")) return openSim();
    const fp = e.target.closest("[data-fxpulse]");
    if (fp && fp.dataset.fxpulse === "top") { try { window.noteUse?.("fantasy-top-players"); } catch {} return openTop(); }
    if (fp && fp.dataset.fxpulse === "hold") { if (!holdView) return; try { window.noteUse?.("fantasy-if-holds"); } catch {} const hv = holdView;
      return pulseSheet("📈 IF SCORES HOLD", `<p class="fx-whyn">The standings by record if every score this week ends where it is now.</p>${tbl(["#", "Owner", "Record", "Move"], hv.rows.map((r) => ({ me: r.o === me(), c: [`${r.seed}`, `${esc(r.o)}${r.div ? " ★" : ""}${r.inn ? ' <b class="up">✓</b>' : ""}`, `${r.rec0} → ${r.rec}`, r.was === r.seed ? "–" : r.was > r.seed ? `<b class="up">▲${r.was - r.seed}</b>` : `<b class="dn">▼${r.seed - r.was}</b>`] })))}<p class="fx-whyn">✓ in the playoffs (${hv.line} teams; each division leader gets in)${hv.rows.some((r) => r.div) ? " · ★ division leader" : ""}.</p>`); }
    if (fp) return openLast();
    const hs = e.target.closest("[data-fxhist]"); if (hs) return openHist(hs.dataset.fxhist);
    const mu = e.target.closest("[data-fxmu]");
    if (mu) { const id = Number(mu.dataset.fxmu); openMu(id);
      // The top starter line opens his own card on top of his matchup.
      if (mu.dataset.fxtop) { const el = [...document.querySelectorAll("#fx-mupop .fx-mr .fx-mc:not(.empty)")].find((x) => x.querySelector(".fx-mc-n b")?.textContent === short(mu.dataset.fxtop)); if (el) playerCard(el); } try { const mm = data.live?.matchups?.find((x) => x.id === id); window.noteUse?.("fantasy-matchup", mm ? `${mm.away?.owner} vs ${mm.home?.owner}` : ""); } catch {} paint(); }
  });
  root.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-fxmu],[data-fxo],[data-fxh],[data-fxrace],[data-fxpulse],[data-fxhist]")) { e.preventDefault(); e.target.click(); } });

  // Swipe a fantasy pop-up down to close it: from the top of its scroll,
  // the card follows the finger and closes past 90px (as its ✕ would).
  let sw = null;
  document.addEventListener("touchstart", (e) => {
    // From the header always; from anywhere else only at the top of the scroll
    // (iOS can leave a fraction of a pixel, so allow a little).
    const card = e.target.closest?.(".fx-team .fx-tcard"), head = e.target.closest?.(".fx-thead");
    if (!card || (!head && card.scrollTop > 4)) { sw = null; return; }
    sw = { card, y: e.touches[0].clientY, dy: 0, top: card.scrollTop, head: !!head };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!sw) return; sw.dy = e.touches[0].clientY - sw.y;
    if (sw.dy > 0 && (sw.head || sw.card.scrollTop <= 4)) { sw.card.style.transition = "none"; sw.card.style.transform = `translateY(${sw.dy}px)`; sw.card.parentElement.style.opacity = String(Math.max(0.35, 1 - sw.dy / 400)); }
  }, { passive: true });
  document.addEventListener("touchend", () => {
    if (!sw) return; const { card, dy } = sw; sw = null;
    if (dy > 90) { const x = card.querySelector("[data-fxx]"); if (x) x.click(); else card.parentElement.remove(); try { window.noteUse?.("fantasy-swipe-close"); } catch {} return; }
    card.style.transition = "transform .2s ease-out"; card.style.transform = ""; card.parentElement.style.opacity = "";
  });

  const visible = () => !document.getElementById("history-screen")?.classList.contains("hidden") && !document.hidden;
  // Live's preview: open the sheet or tab a member opened.
  window.fantasyOpen = (f, x) => {
    if (!data) return;
    if (f === "matchup") { const [a, b] = String(x || "").split(/\s+vs\s+/); const mm = (data.live?.matchups || []).find((m) => [m.away?.owner, m.home?.owner].includes(a) && [m.away?.owner, m.home?.owner].includes(b)); if (mm) { paint(); openMu(mm.id); } }
    else if (f === "team" && x) openTeam(x);
    else if (f === "tab" && x) { tab = x; paint(); document.querySelector(".fx-tabs")?.scrollIntoView({ block: "start" }); }
    else if (f === "race") { tab = "standings"; paint(); try { openRace(0); } catch {} }
    else if (f === "recap") (document.querySelector("[data-fxrecap]") || document.querySelector("[data-fxtake]"))?.click();
  };
  window.fantasyOpen.ready = () => !!data;
  // The gamecast asks for a fantasy player's latest points while it is open.
  // The gamecast marks the asker's own starters in an NFL game (by team).
  // Which owner has this player in his starting lineup this week (gamecast tags).
  window.fxOwnerOf = (name) => { const n = String(name || "").toLowerCase(); for (const mm of data?.live?.matchups || []) for (const t of [mm.away, mm.home]) for (const p of t?.starters || []) if (String(p.name).toLowerCase() === n) return { owner: t.owner, mine: t.owner === me() }; return null; };
  // A league player row in an NFL gamecast: close it, open that owner's matchup.
  document.addEventListener("click", (e) => { const r = e.target.closest(".gc-fxr[data-fxown]"); if (!r || !r.dataset.fxown) return; const mm = (data?.live?.matchups || []).find((m) => m.away?.owner === r.dataset.fxown || m.home?.owner === r.dataset.fxown); if (!mm) return; document.getElementById("insights-close")?.click(); try { window.noteUse?.("fantasy-gc-owner", r.dataset.fxown); } catch {} setTimeout(() => openMu(mm.id), 60); });
  window.fxLeagueIn = (abbrs) => { const set = new Set((abbrs || []).map((x) => String(x || "").toUpperCase())), out = []; for (const mm of data?.live?.matchups || []) for (const t of [mm.away, mm.home]) for (const p of t?.starters || []) if (set.has(String(p.nfl || "").toUpperCase())) out.push({ name: p.name, pos: p.slot || p.pos, nfl: p.nfl, owner: t.owner, mine: t.owner === me(), pts: p.pts, proj: p.proj }); return out.sort((a, b) => (b.pts || 0) - (a.pts || 0)); };
  window.fxMyPlayersIn = (abbrs) => { const set = new Set((abbrs || []).map((x) => String(x || "").toUpperCase())); for (const mm of data?.live?.matchups || []) for (const t of [mm.away, mm.home]) if (t?.owner === me()) return (t.starters || []).filter((p) => set.has(String(p.nfl || "").toUpperCase()) && !/D\/ST/.test(p.slot || p.pos || "")).map((p) => p.name); return []; };
  window.fxPlayerNow = (name, owner) => { for (const mm of data?.live?.matchups || []) for (const t of [mm.away, mm.home]) if (!owner || t?.owner === owner) for (const x of t?.starters || []) if (x.name === name) return { pts: x.pts, proj: x.proj, line: x.line }; return null; };
  window.fantasyMeChanged = () => { teamNews = null; teamNewsAt = 0; newsOpen = null; newsAll = false; card = null; chipOpen = null; document.getElementById("fx-mupop")?.remove(); document.getElementById("fx-team")?.remove(); paint(); };
  window.paintFantasy = async (force) => { paint(); await load(force); paint(); };
  if (visible()) window.paintFantasy();
  // Every 30 seconds while an NFL game is on (a score shows fast), else every minute.
  setInterval(() => { if (!visible()) return; const on = Object.values(nfl).some((g) => g?.state === "in"); if (on || Date.now() - at > 55000) load().then(paint); }, 30000);
  document.addEventListener("visibilitychange", () => { if (visible()) load().then(paint); });
})();
