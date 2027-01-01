// Bowl Blitz: the postseason pick'em (14 bowls + every CFP game, four pick
// windows, round multipliers, a Title Ticket). Kept apart from the weekly
// league: its own KV keys under bb26:, its own routes under /bb/. The rules
// are in handoffs/2026-12-06-bowl-blitz-plan.md (lock: the season rule,
// pick + 3 on a hit, -3 on a miss, times the round multiplier; payouts top
// three only).
//
// A pick is the season's shape: { team, mode: "SU" | "ATS", lock }. SU on
// the favorite is FAV_ML (1), SU on the dog DOG_ML (3), ATS either side 2.

export const BB = "bb26";
export const K = { config: `${BB}:config`, games: `${BB}:games`, picks: (m) => `${BB}:picks:${m}`, standings: `${BB}:standings`, log: `${BB}:log` };

const ET = (s) => new Date(s).toISOString(); // pass "2026-12-18T20:00:00-05:00"

// The default season; the commissioner edits it in admin (stored config wins).
export const DEFAULT_CONFIG = {
  season: "2026-27",
  windows: [
    { id: "W1", name: "Kickoff", opensAt: ET("2026-12-07T09:00:00-05:00") },
    { id: "W2", name: "New Year's", opensAt: ET("2026-12-20T09:00:00-05:00") },
    { id: "W3", name: "Semis", opensAt: ET("2027-01-02T09:00:00-05:00") },
    { id: "W4", name: "Title", opensAt: ET("2027-01-16T09:00:00-05:00") },
  ],
  titleTicket: { locksAt: ET("2026-12-18T20:00:00-05:00"), finalistPts: 5, championPts: 10, perfectPts: 20, halves: { A: [], B: [] }, seeds: [] },
  // Top 3 overall, plus the best score in each of the first two windows.
  // 7 entries x $200 = $1,400 (Jordan, Connie and Skills opted out, Dec 18).
  payouts: { overall: [700, 300, 200], windows: { W1: 100, W2: 100 } },
  entryFee: 200,
  optOut: ["Jordan", "Conlan", "Skills"],
  // Late lock (a no-lock member locks an ATS pick after the window locks): on for
  // Robert on Dec 18, off again once he was in. true turns it back on.
  lateLock: false,
  // A one-time late pass (Jake, Dec 28): this member may make, change and
  // lock picks, and set the tiebreaker, on every game in this window after
  // it locked, started games included (Jake's call). It ends when they tap
  // Submit (KV pass key), or once every game in the window is final.
  // Robert added the same day.
  latePass: { managers: ["Curt", "Robert"], window: "W2" },
  lock: { hit: 3, miss: -3 },
  // Locks only in the first two windows (none on the semis or the title game).
  lockWindows: ["W1", "W2"],
  tiebreakerGameId: "NC",
  // While it is being built only these members can save; open: true lets everyone in.
  open: true,
  testers: ["Jake"],
};

// CFP games with their official slots; teams filled in by the commissioner
// (or ESPN) once known. Bowls are added in admin.
export const DEFAULT_GAMES = [
  ["R1a", "W1", "R1", "CFP First Round", "2026-12-18T20:00:00-05:00"],
  ["R1b", "W1", "R1", "CFP First Round", "2026-12-19T12:00:00-05:00"],
  ["R1c", "W1", "R1", "CFP First Round", "2026-12-19T15:30:00-05:00"],
  ["R1d", "W1", "R1", "CFP First Round", "2026-12-19T19:30:00-05:00"],
  ["QFa", "W2", "QF", "Fiesta Bowl (CFP QF)", "2026-12-30T19:30:00-05:00"],
  ["QFb", "W2", "QF", "CFP Quarterfinal", "2027-01-01T12:00:00-05:00"],
  ["QFc", "W2", "QF", "CFP Quarterfinal", "2027-01-01T16:00:00-05:00"],
  ["QFd", "W2", "QF", "CFP Quarterfinal", "2027-01-01T20:00:00-05:00"],
  ["SFa", "W3", "SF", "Orange Bowl (CFP SF)", "2027-01-14T19:30:00-05:00"],
  ["SFb", "W3", "SF", "Sugar Bowl (CFP SF)", "2027-01-15T19:30:00-05:00"],
  ["NC", "W4", "NC", "National Championship", "2027-01-25T19:30:00-05:00"],
].map(([id, windowId, round, name, k]) => ({ id, windowId, round, name, kickoff: ET(k), away: "", home: "", favorite: "", spread: null, frozenSpread: null, status: "SCHEDULED", awayScore: null, homeScore: null }));

export const MULT = { BOWL: 1, R1: 1, QF: 2, SF: 2, NC: 3 };
export const multOf = (g) => g.multiplier || MULT[g.round] || 1;
export const isCfp = (g) => g.round !== "BOWL";
const line = (g) => (Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number.isFinite(g.spread) ? g.spread : 0);
export const dogOf = (g) => (g.favorite === g.home ? g.away : g.home);

// WIN / LOSS / PUSH for a pick on a final game, or null (not final, void, bad).
export function outcome(pick, g) {
  if (!pick || g.status !== "FINAL" || !Number.isFinite(g.awayScore) || !Number.isFinite(g.homeScore)) return null;
  // A tied final can't happen (college has overtime): flag it, never score.
  // A tied game still on (live points, liveTie) is a real state: a spread
  // pick is covering or not, only a winner pick has no answer yet (Dec 28:
  // Jake's lock read 0 live while tied, not −3).
  if (g.awayScore === g.homeScore && (!g.liveTie || pick.mode === "SU")) return null;
  const favScore = g.favorite === g.home ? g.homeScore : g.awayScore, dogScore = g.favorite === g.home ? g.awayScore : g.homeScore;
  const margin = favScore - dogScore, ats = margin - line(g), onFav = pick.team === g.favorite;
  if (pick.mode === "SU") return (margin > 0) === onFav ? "WIN" : "LOSS";
  if (ats === 0) return "PUSH";
  return (ats > 0) === onFav ? "WIN" : "LOSS";
}
export const baseOf = (pick, g) => (pick.mode === "ATS" ? 2 : pick.team === g.favorite ? 1 : 3);

export function scorePick(pick, g, lock = DEFAULT_CONFIG.lock) {
  if (!pick || g.status === "VOID") return 0;
  const r = outcome(pick, g);
  if (!r || r === "PUSH") return 0;
  const m = multOf(g), base = baseOf(pick, g);
  // The lock is a flat +3 / −3 on top of the pick, never multiplied by the
  // round (Jake, Dec 21: a ×2 lock let one game swing W2 by 12).
  if (pick.lock && pick.mode === "ATS") return r === "WIN" ? base * m + lock.hit : lock.miss;
  return r === "WIN" ? base * m : 0;
}

// The pick that counts: the member's own. No pick, no points (there is no AUTO).
// (was: or AUTO (SU favorite, no lock) once
// the game has kicked off with nothing picked.
export function effectivePick(picks, g, now) {
  const p = picks?.[g.id];
  if (p && p.team) return p;
  return null;
}

// Validates a member's pick submission against the clock and the rules.
// Each window locks as a whole when its first game kicks off; the bracket
// when the first game of all does.
// A game ESPN has live or final counts as kicked off whatever its listed
// time says, so a kickoff ESPN moves later never reopens a locked window.
const kicked = (g) => (g.status === "LIVE" || g.status === "FINAL" ? 0 : Date.parse(g.kickoff));
export const windowLockAt = (games, wid) => Math.min(...games.filter((g) => g.windowId === wid && g.status !== "VOID" && g.kickoff).map(kicked), Infinity);
// A pick is public once nobody can change it: its window has locked (the
// window's first kickoff) or its own game has kicked off.
export const isPublic = (games, g, now) => now >= kicked(g) || (!!games && now >= windowLockAt(games, g.windowId));
// The bracket stays open until the first playoff game kicks off (bowls before it do not lock it).
export const firstKickoff = (games, fallback) => { const t = Math.min(...games.filter((g) => g.status !== "VOID" && g.kickoff && g.round && g.round !== "BOWL").map((g) => Date.parse(g.kickoff)), Infinity); return Number.isFinite(t) ? new Date(t).toISOString() : fallback; };
// A member's entry with nothing anyone could not see yet: picks only on games
// whose window has locked (or that kicked off), each window's tiebreaker
// guess only once it has locked, the bracket only once brackets lock.
export function maskEntry(e, games, cfg, now) {
  const byId = new Map(games.map((g) => [g.id, g])), out = { ...(e || {}), masked: true };
  out.picks = Object.fromEntries(Object.entries(e?.picks || {}).filter(([id]) => byId.has(id) && isPublic(games, byId.get(id), now)));
  out.tbs = Object.fromEntries(Object.entries(e?.tbs || {}).filter(([w]) => now >= windowLockAt(games, w)));
  if (!(now >= windowLockAt(games, "W4"))) delete out.tiebreaker;
  if (!(now >= Date.parse(firstKickoff(games, cfg.titleTicket?.locksAt)))) delete out.ticket;
  return out;
}
// Win chances and paths never read a pick nobody can see yet: picks in a
// window that hasn't locked count as not made (drawn from habits like any
// pick not made), so no number hints at one.
export const publicEntries = (entries, games, now) => Object.fromEntries(Object.entries(entries || {}).map(([m, e]) => [m, { ...(e || {}), picks: Object.fromEntries(Object.entries(e?.picks || {}).filter(([id]) => { const g = games.find((x) => x.id === id); return g && isPublic(games, g, now); })) }]));
// pass: the window id a late pass reopens for this member (or null).
export function checkPicks(next, prev, games, cfg, now, pass = null) {
  const byId = new Map(games.map((g) => [g.id, g]));
  const win = new Map(cfg.windows.map((w) => [w.id, w]));
  const out = { ...(prev || {}) };
  for (const [id, p] of Object.entries(next || {})) {
    const g = byId.get(id);
    if (!g) return { error: `Unknown game ${id}` };
    const w = win.get(g.windowId);
    if (!w || now < Date.parse(w.opensAt)) return { error: `${g.name}: picks are not open yet` };
    // A late pass reopens its whole window (Jake, Dec 28: every game).
    const passOpen = pass === g.windowId && g.status !== "VOID";
    if (now >= windowLockAt(games, g.windowId) && !passOpen) {
      const was = prev?.[id];
      // Late lock (Jake, Dec 18): after the window locks, a member with no
      // lock in it may still add one to an ATS pick they already made, on a
      // game not yet kicked off. The side never changes; a lock never moves.
      const addLock = !!cfg.lateLock && was && p && p.lock && !was.lock && p.team === was.team && p.mode === was.mode && was.mode === "ATS" && now < Date.parse(g.kickoff) && g.status !== "VOID"
        && (cfg.lockWindows || DEFAULT_CONFIG.lockWindows).includes(g.windowId) && !Object.entries(prev || {}).some(([k, q]) => q?.lock && byId.get(k)?.windowId === g.windowId);
      if (addLock) { out[id] = { ...was, lock: true, lockAt: now }; continue; }
      if (JSON.stringify(was || null) !== JSON.stringify(p || null)) return { error: `${w.name} picks locked at its first kickoff${p?.lock && !was?.lock ? " (a late lock needs your own ATS pick on a game not yet started, and no lock yet this window)" : ""}` };
      continue;
    }
    if (g.status === "VOID") return { error: `${g.name} is off` };
    if (p === null) { delete out[id]; continue; }
    if (!p || ![g.home, g.away].includes(p.team) || !["SU", "ATS"].includes(p.mode)) return { error: `${g.name}: pick a team and SU or ATS` };
    if (p.lock && p.mode !== "ATS") return { error: "The lock goes on an ATS pick" };
    if (p.lock && !(cfg.lockWindows || DEFAULT_CONFIG.lockWindows).includes(g.windowId)) return { error: "Locks are only in W1 and W2" };
    out[id] = { team: p.team, mode: p.mode, ...(p.lock ? { lock: true } : {}), at: now };
  }
  // One lock a window.
  for (const w of cfg.windows) {
    const n = Object.entries(out).filter(([id, p]) => p?.lock && byId.get(id)?.windowId === w.id).length;
    if (n > 1) return { error: `One lock per window (${w.name})` };
  }
  return { picks: out };
}

// The 12-team bracket's halves: 1 and 4 (with 5, 8, 9, 12) on one side,
// 2 and 3 (with 6, 7, 10, 11) on the other. From titleTicket.bracket
// ([{ seed, team, id }]) when set, else the stored halves lists.
export const HALF_SEEDS = { A: [1, 8, 9, 4, 5, 12], B: [2, 7, 10, 3, 6, 11] };
export function halvesOf(tt) {
  const br = tt?.bracket || [];
  if (br.length >= 12) { const by = (ss) => ss.map((n) => br.find((x) => x.seed === n)?.team).filter(Boolean); return { A: by(HALF_SEEDS.A), B: by(HALF_SEEDS.B) }; }
  return { A: tt?.halves?.A || [], B: tt?.halves?.B || [] };
}
export function checkTicket(t, cfg, now) {
  const tt = cfg.titleTicket;
  if (now >= Date.parse(tt.locksAt)) return { error: "The Title Ticket is locked" };
  const { finalistA, finalistB, champion } = t || {};
  // The full bracket path the member picked (shown back to them); only the
  // finalists and champion score.
  const path = {};
  for (const [k, v] of Object.entries(t?.path || {})) if (/^(g[1-4]|q[1-4]|s[12]|f)$/.test(k) && typeof v === "string") path[k] = v.slice(0, 60);
  // A bracket still being filled in saves as it goes (autosave); until both
  // finalists are in it scores like a missed ticket.
  if (!finalistA || !finalistB) return { ticket: { path, at: now } }; // a partial (or empty) bracket just saves
  const { A, B } = halvesOf(tt);
  // Mid-edit (not confirming), a bracket that is briefly out of step (a
  // champion left over from an old finalist) saves its path and scores like
  // a partial until it is whole; only CONFIRM insists it is complete.
  const halvesBad = A.length && B.length && !(A.includes(finalistA) && B.includes(finalistB)), champBad = ![finalistA, finalistB].includes(champion);
  if (!t?.confirmed && (halvesBad || champBad)) { if (champBad && !halvesBad) { delete path.f; } return { ticket: { path, at: now } }; }
  if (halvesBad) return { error: "One finalist from each half of the bracket" };
  if (champBad) return { error: "The champion must be one of your finalists" };
  return { ticket: { finalistA, finalistB, champion, ...(Object.keys(path).length ? { path } : {}), ...(t?.confirmed ? { confirmed: true } : {}), at: now } };
}

export function ticketOf(entry, cfg) {
  // No bracket by the lock (or no finalists picked) scores zero.
  return entry?.ticket?.finalistA && entry.ticket.finalistB && entry.ticket.champion ? entry.ticket : null;
}

// Each bracket pick's fate from the playoff results: "hit" (that team won
// its game in that round), "miss" (it lost by then), or "open".
const RNDK = { g: "R1", q: "QF", s: "SF", f: "NC" }, ORDR = ["R1", "QF", "SF", "NC"];
export function pathFates(path, games) {
  const fin = games.filter((g) => g.round && g.round !== "BOWL" && g.status === "FINAL" && g.home && g.away);
  const won = (team, rd) => fin.some((g) => g.round === rd && (g.homeScore > g.awayScore ? g.home : g.away) === team);
  const lostBy = (team, rd) => fin.some((g) => ORDR.indexOf(g.round) <= ORDR.indexOf(rd) && (g.home === team || g.away === team) && (g.homeScore > g.awayScore ? g.away : g.home) === team);
  return Object.entries(path || {}).filter(([, t]) => t).map(([k, t]) => { const rd = RNDK[k[0]]; return won(t, rd) ? "hit" : lostBy(t, rd) ? "miss" : "open"; });
}
export function scoreTicket(t, games, cfg) {
  const nc = games.find((g) => g.round === "NC");
  const tt = cfg.titleTicket, perfect = tt.perfectPts || 0;
  if (!t) return { pts: 0, left: 0 };
  if (!t || !nc || !nc.home || !nc.away) return { pts: 0, left: tt.finalistPts * 2 + tt.championPts + perfect };
  const inGame = [nc.home, nc.away];
  let pts = 0;
  for (const f of [t.finalistA, t.finalistB]) if (inGame.includes(f)) pts += tt.finalistPts;
  const done = nc.status === "FINAL";
  const winner = done ? (nc.homeScore > nc.awayScore ? nc.home : nc.away) : null;
  // Perfect bracket: all 11 picks in the path right (every game's winner).
  const fates = pathFates(t.path, games), full = fates.length === 11, miss = fates.includes("miss"), allHit = full && fates.every((f) => f === "hit");
  if (done && t.champion === winner) pts += tt.championPts;
  if (done && allHit) pts += perfect;
  const left = done ? 0 : (inGame.includes(t.champion) ? tt.championPts : 0) + (full && !miss && inGame.includes(t.champion) ? perfect : 0);
  return { pts, left };
}

// Bracket standings: each member's bracket with its points so far, the most it
// can still score (a finalist or champion already knocked out counts for
// nothing; the perfect bonus only while no pick has missed), and the fates of
// its eleven path picks. Ranked by points, then the most still possible.
export function bracketStandings(entries, games, cfg) {
  const tt = cfg.titleTicket, fin = games.filter((g) => g.round && g.round !== "BOWL" && g.status === "FINAL" && g.home && g.away);
  const out = (team) => fin.some((g) => (g.home === team || g.away === team) && (g.homeScore > g.awayScore ? g.away : g.home) === team);
  const nc = games.find((g) => g.round === "NC"), ncDone = nc?.status === "FINAL";
  const rows = Object.entries(entries).map(([m, e]) => {
    const t = ticketOf(e, cfg);
    if (!t) return { manager: m, ticket: null, pts: 0, max: 0, hits: 0, misses: 0, open: 0 };
    const s = scoreTicket(t, games, cfg), fates = pathFates(t.path, games);
    const inFinal = nc?.home && nc?.away ? [nc.home, nc.away] : null;
    const alive = (team) => (inFinal ? inFinal.includes(team) : !out(team));
    const left = ncDone ? 0 : (inFinal ? 0 : [t.finalistA, t.finalistB].filter(alive).length * tt.finalistPts) + (alive(t.champion) ? tt.championPts : 0) + (fates.length === 11 && !fates.includes("miss") ? tt.perfectPts || 0 : 0);
    // Each path pick and its fate, by slot (g1-g4, q1-q4, s1, s2, f), for the full bracket view.
    const keyed = Object.fromEntries(Object.entries(t.path || {}).filter(([, v]) => v).map(([k, v]) => [k, { team: v, fate: pathFates({ [k]: v }, games)[0] }]));
    return { manager: m, ticket: { finalistA: t.finalistA, finalistB: t.finalistB, champion: t.champion }, path: keyed, pts: s.pts, max: s.pts + left, hits: fates.filter((f) => f === "hit").length, misses: fates.filter((f) => f === "miss").length, open: fates.filter((f) => f === "open").length, champOut: !alive(t.champion), finalistsOut: [t.finalistA, t.finalistB].filter((x) => !alive(x)),
      // Perfect: all eleven path picks made and none missed so far (done once all hit).
      perfect: fates.length === 11 && !fates.includes("miss") ? (fates.every((f) => f === "hit") ? "done" : "alive") : null };
  });
  rows.sort((a, b) => b.pts - a.pts || b.max - a.max || b.hits - a.hits || a.manager.localeCompare(b.manager));
  return rows;
}

// Standings: overall (picks + ticket), each window, CFP picks right, most
// still possible and alive flags; ties broken by the title game total, then
// CFP picks right, then shared.
// Each window's tiebreaker game: its playoff game with the closest line
// (the tightest game, the likeliest to be close), the later kickoff on a
// tie; the title game for W4. Lines freeze when a window opens, so it holds.
export function tbGameFor(games, w) {
  if (w === "W4") return games.find((g) => g.round === "NC") || null;
  const ln = (g) => Math.abs(Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number.isFinite(g.spread) ? g.spread : 99);
  return games.filter((g) => g.windowId === w && g.round && g.round !== "BOWL" && g.home && g.away && g.status !== "VOID").sort((a, b) => ln(a) - ln(b) || Date.parse(b.kickoff) - Date.parse(a.kickoff))[0] || null;
}
export const tbGuessOf = (e, w) => { const v = e?.tbs?.[w] ?? (w === "W4" ? e?.tiebreaker : undefined); return Number.isFinite(v) ? v : null; };
export function standings(entries, games, cfg, now) {
  const lock = cfg.lock || DEFAULT_CONFIG.lock;
  const nc = games.find((g) => g.id === cfg.tiebreakerGameId);
  const total = nc && nc.status === "FINAL" ? nc.homeScore + nc.awayScore : null;
  const tbG = Object.fromEntries(cfg.windows.map((x) => [x.id, tbGameFor(games, x.id)]));
  const tbTot = (w) => { const g = tbG[w]; return g && g.status === "FINAL" ? g.homeScore + g.awayScore : null; };
  const rows = Object.entries(entries).map(([m, e]) => {
    const w = {}, rec = {}; let picksPts = 0, correctCfp = 0, left = 0;
    const lockFree = Object.fromEntries(cfg.windows.map((x) => [x.id, true])), lockM = {};
    for (const g of games) { const p = e?.picks?.[g.id]; if (p?.lock && (g.status === "FINAL" || now >= Date.parse(g.kickoff))) lockFree[g.windowId] = false; }
    for (const g of games) {
      const p = effectivePick(e?.picks, g, now);
      if (g.status === "FINAL" || g.status === "VOID") {
        const pts = scorePick(p, g, lock); picksPts += pts; w[g.windowId] = (w[g.windowId] || 0) + pts;
        // Record per window on final games (a push is neither), as the season shows a week's.
        { const o = p && g.status === "FINAL" ? outcome(p, g) : null; if (o === "WIN" || o === "LOSS") { const x = (rec[g.windowId] ||= [0, 0]); x[o === "WIN" ? 0 : 1]++; } }
        if (isCfp(g) && p && outcome(p, g) === "WIN") correctCfp++;
      } else { left += 3 * multOf(g); if (lockFree[g.windowId]) lockM[g.windowId] = Math.min(lockM[g.windowId] ?? Infinity, multOf(g)); }
    }
    // An unused lock: a locked spread pick (2×m + 3) against the underdog
    // (3×m), so it adds most on the window's smallest multiplier.
    for (const [wid, m] of Object.entries(lockM)) if ((cfg.lockWindows || DEFAULT_CONFIG.lockWindows).includes(wid)) left += Math.max(0, 2 * m + lock.hit - 3 * m);
    const tk = ticketOf(e, cfg), tt0 = cfg.titleTicket;
    // No bracket yet: before the lock it can still be filled (full points in play).
    const t = !tk && now < Date.parse(tt0.locksAt) ? { pts: 0, left: tt0.finalistPts * 2 + tt0.championPts + (tt0.perfectPts || 0) } : scoreTicket(tk, games, cfg);
    const tb = tbGuessOf(e, "W4");
    return { manager: m, overall: picksPts + t.pts, picks: picksPts, ticket: t.pts, windows: w, rec, correctCfp, maxRemaining: left + t.left, tbGuess: Number.isFinite(tb) ? tb : null, tbW: Object.fromEntries(cfg.windows.map((x) => { const v = tbGuessOf(e, x.id), t2 = tbTot(x.id); return [x.id, v == null || t2 == null ? null : Math.abs(v - t2)]; })), tbDiff: total != null && Number.isFinite(tb) ? Math.abs(tb - total) : null, paid: !!e?.paid, tbGuessW: Object.fromEntries(cfg.windows.map((x) => [x.id, now >= windowLockAt(games, x.id) ? tbGuessOf(e, x.id) ?? null : null])) };
  });
  rows.sort((a, b) => b.overall - a.overall || (a.tbDiff ?? 1e9) - (b.tbDiff ?? 1e9) || (a.tbW?.W3 ?? 1e9) - (b.tbW?.W3 ?? 1e9) || b.correctCfp - a.correctCfp || a.manager.localeCompare(b.manager));
  const third = rows[2]?.overall ?? -1e9, top = rows[0]?.overall ?? 0;
  for (const r of rows) r.alive = { first: r.overall + r.maxRemaining >= top, top3: r.overall + r.maxRemaining >= third };
  // Money shows once something has been decided.
  return { computedAt: now, rows, payouts: games.some((g) => g.status === "FINAL") ? payoutsFor(rows, cfg, games) : {} };
}

// The CFP bracket's paths (seeds and the games that feed each round).
const BKW = { g1: [8, 9], g2: [5, 12], g3: [7, 10], g4: [6, 11], q1: [1, "g1"], q2: [4, "g2"], q3: [2, "g3"], q4: [3, "g4"], s1: ["q1", "q2"], s2: ["q3", "q4"], f: ["s1", "s2"] };
const RNDW = { g: "R1", q: "QF", s: "SF", f: "NC" };
// Share of the game still to play, from ESPN's short clock ("12:32 - 4th",
// "Halftime", "End of 3rd", "OT"); 1 when it can't tell.
export function fracLeft(g) {
  const c = String(g?.clock || "");
  if (/half/i.test(c)) return 0.5;
  if (/OT/i.test(c)) return 0.04;
  const q = Number((c.match(/(\d)(?:st|nd|rd|th)/i) || [])[1]); if (!q) return 1;
  const t = c.match(/(\d+):(\d+)/), inQ = t ? Number(t[1]) + Number(t[2]) / 60 : /end/i.test(c) ? 0 : 15;
  return Math.max(0.01, Math.min(1, ((4 - q) * 15 + inQ) / 60));
}
// The odds model. A college football final margin around the betting line
// is close to normal with a standard deviation of about 15.5 points (Stern
// 1991 found just under 14 for the NFL; college games scatter more, about
// 15 to 16 for games with similar spreads: Sides & Harvill 2022). Its mean is
// the market line as quoted now (the best estimate of the margin), while the
// frozen line still decides covers. Live, the margin moves like Brownian
// motion (Stern 1994): the lead now plus the line's share of the time left,
// the spread shrinking with the square root of the time left.
export const MARGIN_SD = 15.5;
const frozenOf = (g) => (Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number.isFinite(g.spread) ? g.spread : 0);
// The market line from the scoring favorite's side (negative: the market now
// favors the other team).
export function marketLine(g) {
  const fav = g.favorite || g.home;
  if (Number.isFinite(g.mktSpread) && g.mktFav) return g.mktFav === fav ? g.mktSpread : -g.mktSpread;
  return frozenOf(g);
}
export function marginDist(g) {
  const ln = marketLine(g);
  const fav = g.favorite || g.home, as = Number(g.awayScore), hs = Number(g.homeScore);
  if (g.status !== "LIVE" || !Number.isFinite(as) || !Number.isFinite(hs) || g.awayScore == null) return { mu: ln, sd: MARGIN_SD };
  const f = fracLeft(g), lead = fav === g.home ? hs - as : as - hs;
  return { mu: lead + ln * f, sd: Math.max(1.5, MARGIN_SD * Math.sqrt(f)) };
}
// A seeded generator (mulberry32): the same inputs give the same chances,
// so the board doesn't jitter between refreshes.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hashStr = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// Playoff ratings for games whose teams or line aren't set yet: a seed curve
// (each seed worth k points) fit to the first-round lines, with each team
// nudged by its own line so the market's view of that team carries forward.
// First-round games are at the higher seed's stadium (about 2.5 points).
export function playoffRatings(games, bracket) {
  const seedOf = new Map((bracket || []).map((x) => [x.team, x.seed])), HFA = 2.5;
  const r1 = games.filter((g) => g.round === "R1" && g.home && g.away && seedOf.has(g.home) && seedOf.has(g.away) && Number.isFinite(marketLine(g)) && (g.favorite || g.mktFav));
  // Home team's expected margin from the line; seed gap (away seed minus home seed, positive = home better).
  const obs = r1.map((g) => { const fav = g.favorite || g.home, homeM = fav === g.home ? marketLine(g) : -marketLine(g); return { g, homeM, gap: seedOf.get(g.away) - seedOf.get(g.home) }; });
  const den = obs.reduce((t, o) => t + o.gap * o.gap, 0);
  const k = den ? Math.min(2, Math.max(0.3, obs.reduce((t, o) => t + (o.homeM - HFA) * o.gap, 0) / den)) : 0.9;
  const rating = new Map((bracket || []).map((x) => [x.team, -k * x.seed]));
  for (const o of obs) { const res = (o.homeM - HFA) - (rating.get(o.g.home) - rating.get(o.g.away)); rating.set(o.g.home, rating.get(o.g.home) + res / 2); rating.set(o.g.away, rating.get(o.g.away) - res / 2); }
  return { k, rating };
}

// Win chances: plays every open game out many times and scores each run with
// the league's own standings (picks, locks, the bracket, and every
// tiebreaker: title game total, then the W3 guess, then playoff picks right).
// - A game with teams: margin ~ Normal(market line, 15.5); live, as above.
//   Totals ~ Normal(52, 14) so the tiebreaker guesses mean something.
// - A playoff game still waiting on teams: its teams come from the simulated
//   bracket and its line from playoffRatings (a little wider: 16.5).
// - A pick not made yet in a window still open: drawn from that member's own
//   habits (share of spread, favorite and underdog picks, with a league prior),
//   a lock on one spread pick when the window allows one and they haven't
//   used it. A game that kicked off with no pick scores nothing, as it does.
// Also, per member, how each open game's result moves their chance.
// force (What If's future, Dec 31): { member, windows: ["W3", "W4"], bracket }
// plays the contest as if that member's picks in those weeks all hit (the
// covering side, against the spread) and, with bracket, as if every team in
// their bracket wins its game. Everyone else as usual.
export function simulate(entries0, games, cfg, now, n = 4000, rnd = Math.random, force = null) {
  const entries = publicEntries(entries0, games, now), members = Object.keys(entries); if (!members.length) return null;
  const br = cfg.titleTicket?.bracket || [], bySeed = new Map(br.map((x) => [x.seed, x.team]));
  const norm = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const open = (g) => g.status !== "FINAL" && g.status !== "VOID";
  const TOTAL = 52, TOTAL_SD = 14;
  const finalOf = (g, margin, total) => { let m = Math.round(margin); if (m === 0) m = rnd() < 0.5 ? 1 : -1; const tot = Math.max(Math.abs(m) + 3, Math.round(total)); const fav = Math.round((tot + Math.abs(m)) / 2), dog = fav - Math.abs(m); const favW = m > 0; const fh = (g.favorite || g.home) === g.home; const fs = favW ? fav : dog, ds = favW ? dog : fav; return { ...g, favorite: g.favorite || g.home, status: "FINAL", homeScore: fh ? fs : ds, awayScore: fh ? ds : fs }; };
  const { rating } = playoffRatings(games, br);
  // Pick habits: per member, how often they take the spread, the favorite
  // straight up, or the underdog straight up (a league prior worth 4 picks).
  const lockW = cfg.lockWindows || DEFAULT_CONFIG.lockWindows;
  const kinds = (e) => { const c = { ats: 0, fav: 0, dog: 0 }; for (const [id, p] of Object.entries(e?.picks || {})) { const g = games.find((x) => x.id === id); if (!p?.team || !g) continue; c[p.mode === "ATS" ? "ats" : p.team === g.favorite ? "fav" : "dog"]++; } return c; };
  const league = members.reduce((t, m) => { const c = kinds(entries[m]); return { ats: t.ats + c.ats, fav: t.fav + c.fav, dog: t.dog + c.dog }; }, { ats: 1, fav: 1, dog: 1 });
  const lt = league.ats + league.fav + league.dog;
  const habit = Object.fromEntries(members.map((m) => { const c = kinds(entries[m]), a = c.ats + 4 * league.ats / lt, f = c.fav + 4 * league.fav / lt, d = c.dog + 4 * league.dog / lt, t = a + f + d; return [m, [a / t, (a + f) / t]]; }));
  const usedLock = members.filter((m) => Object.values(entries[m]?.picks || {}).some((p) => p?.lock)).length, pLock = members.length ? Math.min(0.95, Math.max(0.5, usedLock / members.length)) : 0.8;
  // Windows still open for picks (none of its games kicked off).
  const winOpen = new Set((cfg.windows || []).map((w) => w.id).filter((w) => now < windowLockAt(games, w)));
  const live = games.filter((g) => g.home && g.away && open(g));
  const win = Object.fromEntries(members.map((m) => [m, 0])), top3 = { ...win };
  const sw = Object.fromEntries(members.map((m) => [m, Object.fromEntries(live.map((g) => [g.id, { hit: 0, hitWin: 0, miss: 0, missWin: 0 }]))]));
  const later = Date.parse("2099-01-01T00:00:00Z");
  const tbKey = (r) => [r.overall, -(r.tbDiff ?? 1e9), -(r.tbW?.W3 ?? 1e9), r.correctCfp].join("|");
  // Path to win, for the whole contest: every run keeps the results of the
  // games whose picks are public, the bracket's winners, each member's points
  // still to come in each window whose picks are hidden, and who finished first.
  const pub = live.filter((g) => isPublic(games, g, now)), hidW = [...winOpen], mIx = new Map(members.map((m, i) => [m, i]));
  const nowRows = standings(entries, games, cfg, now).rows, curW = Object.fromEntries(nowRows.map((r) => [r.manager, r.windows || {}])), curT = Object.fromEntries(nowRows.map((r) => [r.manager, r.ticket || 0]));
  const R = [], slotG = {};
  // The prize week being played (locked, games left): each run also keeps
  // who wins it (most points that week, then that week's tiebreaker).
  const prizeW = Object.keys(cfg.payouts?.windows || {}).find((w) => now >= windowLockAt(games, w) && games.some((g) => g.windowId === w && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID")) || null;
  for (let i = 0; i < n; i++) {
    const bkw = {};
    const done = new Map();
    for (const g of games) if (g.home && g.away && open(g)) { const d = marginDist(g); const liveTot = g.status === "LIVE" && Number.isFinite(Number(g.awayScore)) ? Number(g.awayScore) + Number(g.homeScore) : 0; const fl = g.status === "LIVE" ? fracLeft(g) : 1; done.set(g.id, finalOf(g, d.mu + d.sd * norm(), liveTot + (TOTAL - 0) * fl + TOTAL_SD * Math.sqrt(fl) * norm())); }
    // The bracket: playoff games still waiting on teams get them from the
    // simulated results, and a line from the playoff ratings.
    if (br.length >= 12) {
      const wins = {}, used = new Set();
      for (const k of ["g1", "g2", "g3", "g4", "q1", "q2", "q3", "q4", "s1", "s2", "f"]) {
        const sides = BKW[k].map((v) => (typeof v === "number" ? bySeed.get(v) : wins[v]));
        const rd = RNDW[k[0]], pool = games.filter((g) => g.round === rd && !used.has(g.id));
        let g = pool.find((x) => x.home && x.away && sides.includes(x.home) && sides.includes(x.away)) || pool.find((x) => (x.home && sides.includes(x.home)) || (x.away && sides.includes(x.away))) || pool.find((x) => !x.home && !x.away);
        if (g) used.add(g.id);
        let res = g && (done.get(g.id) || (g.status === "FINAL" ? g : null));
        if (g && !res) {
          const home = g.home || sides[1], away = g.away || sides[0], diff = (rating.get(home) ?? 0) - (rating.get(away) ?? 0);
          const fav = diff >= 0 ? home : away, ln = Math.round(Math.abs(diff) * 2) / 2;
          const t = { ...g, home, away, favorite: fav, frozenSpread: ln, spread: ln, mktFav: fav, mktSpread: ln };
          res = finalOf(t, ln + 16.5 * norm(), TOTAL + TOTAL_SD * norm()); done.set(g.id, res);
        }
        // Forced: their bracket's team for this slot wins it (scores swapped).
        const fT = force?.bracket && entries[force.member]?.ticket?.path?.[k];
        if (fT && sides.includes(fT) && res && res.status !== undefined) { const wn = res.homeScore > res.awayScore ? res.home : res.away; if (wn !== fT && g && g.status !== "FINAL") { res = { ...res, homeScore: res.awayScore, awayScore: res.homeScore }; done.set(g.id, res); } }
        else if (fT && sides.includes(fT) && !res) { wins[k] = fT; if (g && !slotG[k]) slotG[k] = g.id; continue; }
        wins[k] = res ? (res.homeScore > res.awayScore ? res.home : res.away) : sides[rnd() < 0.5 ? 0 : 1];
        if (g && !slotG[k]) slotG[k] = g.id;
      }
      Object.assign(bkw, wins);
    }
    const gs = games.map((g) => done.get(g.id) || g);
    // Picks not made yet, in windows still open: drawn from each member's habits.
    const ent = {};
    for (const m of members) {
      const e = entries[m], picks = { ...(e?.picks || {}) }, h = habit[m];
      const lockFree = new Set([...winOpen].filter((w) => lockW.includes(w) && !gs.some((g) => g.windowId === w && picks[g.id]?.lock)));
      const atsNew = {};
      for (const g of gs) {
        if (!winOpen.has(g.windowId) || picks[g.id]?.team || !g.home || !g.away || g.status === "VOID") continue;
        const u = rnd(), fav = g.favorite || g.home, dog = fav === g.home ? g.away : g.home;
        if (u < h[0]) { picks[g.id] = { team: rnd() < 0.5 ? fav : dog, mode: "ATS" }; (atsNew[g.windowId] ||= []).push(g.id); }
        else picks[g.id] = { team: u < h[1] ? fav : dog, mode: "SU" };
      }
      for (const w of lockFree) { const l = atsNew[w]; if (l?.length && rnd() < pLock) { const id = l[Math.floor(rnd() * l.length)]; picks[id] = { ...picks[id], lock: true }; } }
      // Forced: every pick of theirs in those weeks hits, on the covering side.
      if (force && m === force.member) for (const g of gs) { if (!(force.windows || []).includes(g.windowId) || !g.home || !g.away || g.status === "VOID") continue; const k = resultKey(g, g); if (!k) continue; const fav = g.favorite || g.home, dog = fav === g.home ? g.away : g.home; picks[g.id] = { team: k === "fc" || k === "push" ? fav : k === "hw" ? g.home : k === "aw" ? g.away : dog, mode: k === "hw" || k === "aw" ? "SU" : "ATS", ...(picks[g.id]?.lock ? { lock: true } : {}) }; }
      ent[m] = { ...e, picks };
    }
    const rows = standings(ent, gs, cfg, later).rows;
    // First place after every tiebreaker; a dead heat on all of them splits.
    const k0 = tbKey(rows[0]), firsts = rows.filter((r) => tbKey(r) === k0);
    for (const r of firsts) win[r.manager] += 1 / firsts.length;
    { const f = new Float32Array(members.length); for (const r of firsts) f[mIx.get(r.manager)] = 1 / firsts.length;
      const byM = new Map(rows.map((r) => [r.manager, r]));
      let fw = null; if (prizeW) { fw = new Float32Array(members.length); const wp = (r) => r.windows?.[prizeW] || 0, top = Math.max(...rows.map(wp)); let ws = rows.filter((r) => wp(r) === top); if (ws.length > 1) { const off = (r) => r.tbW?.[prizeW] ?? 1e9, b = Math.min(...ws.map(off)); ws = ws.filter((r) => off(r) === b); } for (const r of ws) fw[mIx.get(r.manager)] = 1 / ws.length; }
      R.push({ f, fw, bk: bkw, cat: pub.map((g) => resultKey(g, done.get(g.id))), wp: members.map((m) => hidW.map((w) => (byM.get(m)?.windows?.[w] || 0) - (curW[m]?.[w] || 0))), ov: members.map((m) => byM.get(m)?.overall ?? 0), tp: members.map((m) => byM.get(m)?.ticket ?? 0) }); }
    const third = rows[2]?.overall ?? -1e9;
    for (const r of rows) if (r.overall >= third) top3[r.manager]++;
    for (const g of live) {
      const fg = done.get(g.id);
      for (const m of members) {
        const p = effectivePick(entries[m]?.picks, g, now); if (!p) continue;
        const o = outcome(p, fg), t = sw[m][g.id], w1 = firsts.some((r) => r.manager === m) ? 1 / firsts.length : 0;
        if (o === "WIN") { t.hit++; t.hitWin += w1; } else if (o === "LOSS") { t.miss++; t.missWin += w1; }
      }
    }
  }
  const pct = (x) => Math.round((x / n) * 1000) / 10;
  const swing = {}, impact = {};
  for (const m of members) {
    impact[m] = {};
    for (const g of live) { const t = sw[m][g.id]; if (!t.hit || !t.miss) continue; impact[m][g.id] = [Math.round((t.hitWin / t.hit) * 1000) / 10, Math.round((t.missWin / t.miss) * 1000) / 10]; }
    let best = null;
    for (const g of live) { const t = sw[m][g.id]; if (!t.hit || !t.miss) continue; const a = t.hitWin / t.hit, b = t.missWin / t.miss; if (a - b < 0.02) continue; /* a hit must help: below 2 points is simulation noise */ if (!best || a - b > best.d) best = { d: a - b, id: g.id, ifHit: Math.round(a * 1000) / 10, ifMiss: Math.round(b * 1000) / 10 }; }
    if (best) swing[m] = { id: best.id, ifHit: best.ifHit, ifMiss: best.ifMiss };
  }
  const paths = pathsFrom(R, members, { pub, hidW, slotG, games, curT });
  // Per member, per public game, per result (underdog wins, favorite wins
  // without covering, covers, push): how likely it is and their chance of
  // first when it happens. The outlook reads it to find a member's real
  // swing, even a narrow one (Dec 29: Jake needed Miami to win by exactly 1
  // on a 1.5 line, which a pick hit/miss split can't see).
  // The same for the prize week: [likely, chance of first overall, chance to win the week].
  const byResult = Object.fromEntries(members.map((m) => [m, {}])), weekWin = prizeW ? Object.fromEntries(members.map((m, i) => [m, Math.round((R.reduce((t, r) => t + r.fw[i], 0) / R.length) * 1000) / 10])) : null;
  pub.forEach((g, k) => { const cnt = {}, fs = {}, ws = {}; for (const run of R) { const c = run.cat[k]; if (!c) continue; cnt[c] = (cnt[c] || 0) + 1; const a = (fs[c] ||= new Float64Array(members.length)), b = (ws[c] ||= new Float64Array(members.length)); for (let i = 0; i < members.length; i++) { a[i] += run.f[i]; if (run.fw) b[i] += run.fw[i]; } }
    members.forEach((m, i) => { byResult[m][g.id] = Object.fromEntries(Object.keys(cnt).map((c) => [c, [Math.round((cnt[c] / R.length) * 1000) / 10, Math.round((fs[c][i] / cnt[c]) * 1000) / 10, prizeW && g.windowId === prizeW ? Math.round((ws[c][i] / cnt[c]) * 1000) / 10 : null]])); }); });
  return { runs: n, paths, byResult, prizeW, weekWin, win: Object.fromEntries(members.map((m) => [m, pct(win[m])])), top3: Object.fromEntries(members.map((m) => [m, pct(top3[m])])), swing, impact };
}

// A game's result as What If and Path to win name it: the underdog wins
// (dw), the favorite wins without covering (fw), covers (fc) or pushes;
// aw / hw when there is no line.
export function resultKey(g, r) {
  if (!r) return null;
  const fav = g.favorite, ln = Number(Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread) || 0;
  if (!fav) return r.homeScore > r.awayScore ? "hw" : "aw";
  const m = fav === r.home ? r.homeScore - r.awayScore : r.awayScore - r.homeScore;
  return m < 0 ? "dw" : m > ln ? "fc" : m === ln ? "push" : "fw";
}
// Each member's likeliest way to finish first, from the runs they won.
// - Needed: greedily, the result that most raises their chance of first
//   (a public game's result, a bracket winner, or points from a window's
//   hidden picks: at least what they score in half their wins), while enough
//   won runs remain to trust it.
// - The story: one real run they won that meets every need and agrees most
//   with their other wins, so the bracket and the scores all fit together.
// - Chance of first after each step in time order (needs only), and every
//   member's points from each hidden window and the bracket in that run.
export function pathsFrom(R, members, { pub, hidW, slotG, games, curT = {} }) {
  const at = (id) => Date.parse(games.find((g) => g.id === id)?.kickoff || "2099-01-01T00:00:00Z");
  const varies = (k) => R.some((r) => r.bk[k] !== R[0]?.bk[k]);
  const tmpl = [
    ...pub.map((g, j) => ({ t: "game", id: g.id, j, at: Date.parse(g.kickoff), o: 0 })),
    ...hidW.map((w, j) => ({ t: "win", w, j, at: windowLockAt(games, w), o: 1 })),
    ...Object.keys(BKW).filter((k) => R.length && R[0].bk[k] && varies(k)).map((k) => ({ t: "slot", k, at: at(slotG[k]), o: 2 + "gqsf".indexOf(k[0]) })),
  ].sort((a, b) => a.at - b.at || a.o - b.o || String(a.k || "").localeCompare(String(b.k || "")));
  const wMed = (vals) => { const v = vals.filter(([, w]) => w > 0).sort((a, b) => a[0] - b[0]), tot = v.reduce((t, x) => t + x[1], 0); let c = 0; for (const [x, w] of v) { c += w; if (c >= tot / 2) return x; } return 0; };
  const out = {};
  members.forEach((m, mi) => {
    const won = R.reduce((t, r) => t + r.f[mi], 0); if (!won) { out[m] = null; return; }
    const val = (s, r) => (s.t === "game" ? r.cat[s.j] : s.t === "slot" ? r.bk[s.k] : r.wp[mi][s.j]);
    const meets = (s, c, r) => (s.t === "win" ? val(s, r) >= c : val(s, r) === c);
    const wOf = (rs) => rs.reduce((t, r) => t + r.f[mi], 0);
    // The likeliest value of a step among the wins left (a points floor for a window).
    const cand = (s, WC) => { if (s.t === "win") return wMed(WC.map((r) => [val(s, r), r.f[mi]])); const t = new Map(); for (const r of WC) t.set(val(s, r), (t.get(val(s, r)) || 0) + r.f[mi]); return [...t].sort((a, b) => b[1] - a[1])[0]?.[0]; };
    let C = R; const need = new Map();
    for (;;) {
      const WC = C.filter((r) => r.f[mi] > 0), base = wOf(WC) / C.length; let best = null;
      for (const s of tmpl) {
        if (need.has(s)) continue;
        const c = cand(s, WC); if (c == null) continue;
        const C2 = C.filter((r) => meets(s, c, r)), W2 = C2.filter((r) => r.f[mi] > 0); if (W2.length < 25) continue;
        const lift = wOf(W2) / C2.length / (base || 1);
        if (lift >= 1.15 && (!best || lift > best.lift)) best = { s, c, C2, lift };
      }
      if (!best) break;
      need.set(best.s, best.c); C = best.C2;
    }
    // The story run: meets every need, agrees most with the rest of their wins.
    const WC = C.filter((r) => r.f[mi] > 0), share = new Map();
    for (const s of tmpl) { const t = new Map(); for (const r of WC) t.set(val(s, r), (t.get(val(s, r)) || 0) + r.f[mi]); share.set(s, t); }
    const tw = wOf(WC) || 1, fit = (r) => tmpl.reduce((t, s) => t + (s.t === "win" ? 0 : (share.get(s).get(val(s, r)) || 0) / tw), 0);
    const story = WC.reduce((b, r) => { const f = fit(r); return !b || f > b.f ? { r, f } : b; }, null).r;
    let D = R; const steps = [];
    for (const s of tmpl) {
      const isNeed = need.has(s); if (isNeed) D = D.filter((r) => meets(s, need.get(s), r));
      const v = val(s, story), sh = (share.get(s).get(v) || 0) / tw;
      steps.push({ t: s.t, ...(s.t === "game" ? { id: s.id } : s.t === "slot" ? { k: s.k, id: slotG[s.k] || null } : { w: s.w, min: isNeed ? need.get(s) : null, typ: wMed(R.map((r) => [val(s, r), 1])), pts: Object.fromEntries(members.map((x, xi) => [x, story.wp[xi][s.j]])) }), v, need: isNeed, share: Math.round(sh * 100) / 100, pw: Math.round((D.length ? wOf(D) / D.length : 0) * 1000) / 1000 });
    }
    out[m] = { p: Math.round((won / R.length) * 1000) / 1000, steps, bracket: Object.fromEntries(members.map((x, xi) => [x, story.tp[xi] - (curT[x] || 0)])), final: Object.fromEntries(members.map((x, xi) => [x, story.ov[xi]])) };
  });
  return out;
}

// How full each member's card is (counts only, never which side): picks per
// window out of games with teams, the bracket and the tiebreaker.
export function fillCounts(entries, games, cfg) {
  return Object.fromEntries(Object.entries(entries).map(([m, e]) => {
    const w = {};
    for (const x of cfg.windows) { const gs = games.filter((g) => g.windowId === x.id && g.home && g.away && g.status !== "VOID"); w[x.id] = { picked: gs.filter((g) => e?.picks?.[g.id]?.team).length, of: gs.length, lock: gs.some((g) => e?.picks?.[g.id]?.lock), tb: tbGuessOf(e, x.id) != null }; }
    const t = e?.ticket || {};
    return [m, { windows: w, bracket: Object.values(t.path || {}).filter(Boolean).length, bracketDone: !!(t.finalistA && t.finalistB && t.champion), tiebreaker: Number.isFinite(e?.tiebreaker) }];
  }));
}

// What-if: once 6 or fewer games are left (with teams), every outcome of
// each (favorite covers, favorite wins without covering, underdog wins;
// 3^6 = 729 at most) is scored, title ticket included. Says, per player,
// whether 1st and top 3 are still possible and in how many outcomes.
export function whatIf(entries, games, cfg, now) {
  const left = games.filter((g) => g.home && g.away && g.status !== "FINAL" && g.status !== "VOID");
  if (!left.length || left.length > 6) return null;
  const opts = (g) => {
    const ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number.isFinite(g.spread) ? g.spread : 0, fh = g.favorite === g.home;
    const set = (fav, dog) => ({ ...g, status: "FINAL", homeScore: fh ? fav : dog, awayScore: fh ? dog : fav });
    const o = [set(30 + Math.floor(ln) + 1, 30), set(31, 30), set(30, 31)];
    return ln > 1 ? o : [o[0], o[2]];
  };
  const choices = left.map(opts), tally = {};
  for (const m of Object.keys(entries)) tally[m] = { first: 0, top3: 0 };
  let total = 0;
  const walk = (i, acc) => {
    if (i === left.length) {
      const byId = new Map(acc.map((g) => [g.id, g]));
      const gs = games.map((g) => byId.get(g.id) || g);
      const rows = standings(entries, gs, cfg, now).rows;
      total++;
      const top = rows[0]?.overall, third = rows[2]?.overall ?? -1e9;
      for (const r of rows) { if (r.overall === top) tally[r.manager].first++; if (r.overall >= third) tally[r.manager].top3++; }
      return;
    }
    for (const g of choices[i]) walk(i + 1, [...acc, g]);
  };
  walk(0, []);
  return { scenarios: total, games: left.map((g) => g.id), players: Object.fromEntries(Object.entries(tally).map(([m, t]) => [m, { first: t.first, top3: t.top3, canFirst: t.first > 0, canTop3: t.top3 > 0 }])) };
}

// What If (interactive): the member chooses a result for any game that has
// kicked off and is not final (its picks are public); games not yet started
// keep everyone's picks hidden, so they are left out. Outcomes: "cover"
// (favorite covers), "win" (favorite wins, no cover), "dog" (underdog wins).
export function whatIfPick(entries, games, cfg, now, outcomes) {
  const open = games.filter((g) => g.home && g.away && g.status !== "FINAL" && g.status !== "VOID" && isPublic(games, g, now)); // every game whose picks are public (its window has locked)
  const set = new Map();
  for (const g of open) {
    const o = outcomes?.[g.id]; if (!["cover", "win", "dog"].includes(o)) continue;
    const ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number.isFinite(g.spread) ? g.spread : 0, fh = g.favorite === g.home;
    const fav = o === "cover" ? 30 + Math.floor(ln) + 1 : o === "win" ? 31 : 30, dog = o === "dog" ? 31 : 30;
    set.set(g.id, { ...g, status: "FINAL", homeScore: fh ? fav : dog, awayScore: fh ? dog : fav });
  }
  const gs = games.map((g) => set.get(g.id) || g);
  return { open: open.map((g) => ({ id: g.id, name: g.name, away: g.away, home: g.home, awayId: g.awayId, homeId: g.homeId, favorite: g.favorite, spread: Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread })), rows: standings(entries, gs, cfg, now).rows.map((r) => ({ manager: r.manager, overall: r.overall })) };
}

// A member's card for others to see: picks on games that have kicked off,
// the bracket once it locks.
export function playerCard(entry, games, cfg, now) {
  const picks = games.filter((g) => g.home && g.away && isPublic(games, g, now)).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).map((g) => {
    const p = effectivePick(entry?.picks, g, now); return { id: g.id, name: g.name, away: g.away, home: g.home, awayId: g.awayId, homeId: g.homeId, favorite: g.favorite, spread: Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread, mult: multOf(g), status: g.status, pick: p, pts: g.status === "FINAL" || g.status === "VOID" ? scorePick(p, g, cfg.lock) : null };
  });
  const tk = now >= Date.parse(cfg.titleTicket.locksAt) ? ticketOf(entry, cfg) : null;
  return { picks, ticket: tk ? { finalistA: tk.finalistA, finalistB: tk.finalistB, champion: tk.champion, auto: !!tk.auto } : null };
}

// Who is in the money: places split evenly on a full tie (same points,
// same tiebreak, same CFP picks), whole dollars, remainder to the first.
export function payoutsFor(rows, cfg, games = null) {
  const pay = cfg.payouts.overall, out = {};
  const same = (a, b) => a.overall === b.overall && a.tbDiff === b.tbDiff && (a.tbW?.W3 ?? null) === (b.tbW?.W3 ?? null) && a.correctCfp === b.correctCfp;
  for (let i = 0; i < rows.length && i < pay.length;) {
    let j = i; while (j + 1 < rows.length && same(rows[j + 1], rows[i])) j++;
    const pot = pay.slice(i, j + 1).reduce((s, x) => s + x, 0), n = j - i + 1, each = Math.floor(pot / n);
    for (let k = i; k <= j; k++) out[rows[k].manager] = each + (k === i ? pot - each * n : 0);
    i = j + 1;
  }
  // Window prizes: the top score in that window once all its games are
  // decided; a tie on points splits it.
  for (const [w, prize] of Object.entries(cfg.payouts.windows || {})) {
    const wg = (games || []).filter((g) => g.windowId === w && g.home && g.away);
    if (!wg.length || wg.some((g) => g.status !== "FINAL" && g.status !== "VOID")) continue;
    const top = Math.max(...rows.map((r) => r.windows?.[w] || 0)), tied = rows.filter((r) => (r.windows?.[w] || 0) === top);
    // A tie on points goes to that window's tiebreaker (closest guess), then splits.
    const best = Math.min(...tied.map((r) => r.tbW?.[w] ?? 1e9)), win = tied.filter((r) => (r.tbW?.[w] ?? 1e9) === best);
    const each = Math.floor(prize / win.length);
    win.forEach((r, i) => { out[r.manager] = (out[r.manager] || 0) + each + (i === 0 ? prize - each * win.length : 0); });
  }
  return out;
}

export const payoutTotal = (cfg) => cfg.payouts.overall.reduce((s, x) => s + x, 0) + Object.values(cfg.payouts.windows || {}).reduce((s, x) => s + x, 0);

// Another member's picks for a game only once it has kicked off.
export function picksForGame(entries, g, now, games = null) {
  if (!isPublic(games, g, now)) return null;
  return Object.fromEntries(Object.entries(entries).map(([m, e]) => [m, effectivePick(e?.picks, g, now)]));
}

// ---- ESPN ----------------------------------------------------------------
// The postseason from ESPN's scoreboard: every bowl and CFP game with teams,
// line, score and status. CFP games fill the 11 slots by round and kickoff;
// bowls are whichever the commissioner (Jake) picked, by ESPN id.
// Who has the ball when ESPN leaves situation.possession out (between plays):
// from the last play, as the season's scoreboard does (app.js possFromLastPlay).
export function possFromLastPlay(lp, awayId, homeId, st) {
  if (!lp || st?.state !== "in" || st?.completed) return null;
  // A timeout names the team that called it as the "end" team, so for
  // stoppages the "start" team, the offense, is the one with the ball.
  const pause = /timeout|end period|end of (half|game)|two.?minute|official/i.test(String(lp.type?.text || ""));
  const endTeam = pause ? lp.start?.team?.id : lp.end?.team?.id;
  if (endTeam != null) return String(endTeam);
  if (pause) return null;
  const t = lp.team?.id != null ? String(lp.team.id) : null;
  if (t == null) return null;
  const flip = /punt|kickoff|interception|fumble recovery \(opp|turnover on downs|blocked (punt|field goal)|missed field goal|safety/i.test(String(lp.type?.text || ""));
  if (!flip) return t;
  return t === String(awayId) ? String(homeId) : t === String(homeId) ? String(awayId) : null;
}
export const ESPN_POST = "https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?seasontype=3&groups=80&limit=300&dates=20261213-20270131";
const roundOf = (h) => /national championship/i.test(h) ? "NC" : /semifinal/i.test(h) ? "SF" : /quarterfinal/i.test(h) ? "QF" : /playoff.*first round|first round.*playoff|cfp first round/i.test(h) ? "R1" : null;
export function parseEspnPost(j) {
  const out = [];
  for (const ev of j?.events || []) {
    const c = ev.competitions?.[0]; if (!c) continue;
    const head = c.notes?.[0]?.headline || ev.name || "";
    const side = (ha) => c.competitors?.find((x) => x.homeAway === ha) || {};
    const H = side("home"), A = side("away");
    const team = (x) => x.team?.location || x.team?.shortDisplayName || x.team?.displayName || "";
    const seed = (x) => Number(x.seed) || null;
    // CFP ranking (99 = unranked), for working out seeds when ESPN gives none.
    const rank = (x) => { const n = Number(x.curatedRank?.current); return n > 0 && n < 99 ? n : 99; };
    const o = c.odds?.[0] || {}, det = String(o.details || "");
    // "UGA -3.5": the favorite by abbreviation, the line as a positive number.
    const m = det.match(/^([A-Z&.' -]+?)\s*-(\d+(?:\.\d+)?)$/);
    const favAbbr = m ? m[1].trim() : null, spread = m ? Number(m[2]) : Number.isFinite(Math.abs(o.spread)) && o.spread ? Math.abs(o.spread) : null;
    // ESPN's line can name the favorite by a different code than the team's
    // own ("AF -7.5" for Air Force, AFA): then its favorite flags, then the
    // sign of its home spread (negative = home favored), then the shorter code match.
    const ab = (x) => [x.team?.abbreviation, x.team?.shortDisplayName, x.team?.location].filter(Boolean).map((v) => String(v).toUpperCase());
    const byAbbr = favAbbr ? (ab(H).includes(favAbbr.toUpperCase()) ? team(H) : ab(A).includes(favAbbr.toUpperCase()) ? team(A) : "") : "";
    const bySign = Number.isFinite(Number(o.spread)) && Number(o.spread) ? (Number(o.spread) < 0 ? team(H) : team(A)) : "";
    const byPrefix = favAbbr ? (ab(H).some((v) => v.startsWith(favAbbr.toUpperCase()) || favAbbr.toUpperCase().startsWith(v)) ? team(H) : ab(A).some((v) => v.startsWith(favAbbr.toUpperCase()) || favAbbr.toUpperCase().startsWith(v)) ? team(A) : "") : "";
    const fav = byAbbr || (o.homeTeamOdds?.favorite ? team(H) : o.awayTeamOdds?.favorite ? team(A) : "") || bySign || byPrefix;
    const st = c.status?.type || ev.status?.type || {};
    // Season record ("11-2"): the overall line ESPN lists first.
    const rec = (x) => { const r = (x.records || []).find((y) => /overall|total/i.test(y.type || y.name || "")) || (x.records || [])[0]; return /^\d+-\d+$/.test(r?.summary || "") ? r.summary : null; };
    const hasTeams = (x) => Number(x.team?.id) > 0 && !!team(x) && !/TBD/i.test(team(x));
    out.push({
      espnId: String(ev.id), name: head.replace(/^College Football Playoff\s*/i, "CFP ").replace(/ Presented By.*$/i, "").trim() || ev.name, round: roundOf(head), kickoff: new Date(ev.date).toISOString(),
      home: hasTeams(H) ? team(H) : "", away: hasTeams(A) ? team(A) : "", homeId: H.team?.id || null, awayId: A.team?.id || null, homeAbbr: H.team?.abbreviation || "", awayAbbr: A.team?.abbreviation || "", homeColor: H.team?.color || "", awayColor: A.team?.color || "",
      homeSeed: seed(H), awaySeed: seed(A), homeRank: rank(H), awayRank: rank(A), homeRecord: rec(H), awayRecord: rec(A), favorite: fav, spread,
      status: st.completed ? "FINAL" : st.state === "in" ? "LIVE" : /cancel|postpon/i.test(st.name || "") ? "VOID" : "SCHEDULED",
      homeScore: st.state === "pre" ? null : Number(H.score), awayScore: st.state === "pre" ? null : Number(A.score),
      clock: st.state === "in" ? String(st.shortDetail || st.detail || "").slice(0, 24) : "",
      possession: st.state === "in" ? (c.situation?.possession != null ? String(c.situation.possession) : possFromLastPlay(c.situation?.lastPlay, A.team?.id, H.team?.id, st)) : null, redZone: st.state === "in" && !!c.situation?.isRedZone,
      network: c.broadcasts?.[0]?.names?.[0] || c.geoBroadcasts?.[0]?.media?.shortName || "",
    });
  }
  return out;
}

const WIN_BY_ROUND = { R1: "W1", QF: "W2", SF: "W3", NC: "W4" };
const SLOTS = { R1: ["R1a", "R1b", "R1c", "R1d"], QF: ["QFa", "QFb", "QFc", "QFd"], SF: ["SFa", "SFb"], NC: ["NC"] };
// A bowl's window by kickoff: through Dec 26 W1, then W2 (the rest
// of the bowls all finish before the semis).
const bowlWindow = (k) => (Date.parse(k) < Date.parse("2026-12-27T05:00:00Z") ? "W1" : "W2");

// Merges ESPN into the games: CFP slots by round then kickoff, chosen bowls,
// lines frozen 24h before each window's first kickoff (never changed after).
// Jake's bowl slate (Dec 11), by bowl name: used once, when no bowls have
// been chosen yet; after that the picker's list rules.
export const DEFAULT_BOWLS = [/Independence/i, /Gasparilla/i, /Cactus/i, /Mayo/i, /Fenway/i, /Pinstripe/i, /Poinsettia/i, /New Orleans/i, /Armed Forces/i, /Las Vegas/i, /Alamo/i, /Citrus/i, /Holiday/i, /Music City/i];
export const defaultBowls = (espn) => espn.filter((e) => !e.round && DEFAULT_BOWLS.some((re) => re.test(e.name || ""))).map((e) => e.espnId);
export function buildGames(espn, prev, cfg, now) {
  const byPrev = new Map((prev || []).map((g) => [g.id, g]));
  const keep = (id, fresh) => {
    const p = byPrev.get(id) || {};
    const g = { ...p, ...fresh, id };
    // The market as ESPN quotes it now (the odds engine's best guess at the
    // margin), kept apart from the frozen line that scores the picks.
    g.mktFav = fresh.favorite || p.mktFav || ""; g.mktSpread = Number.isFinite(fresh.spread) ? fresh.spread : Number.isFinite(p.mktSpread) ? p.mktSpread : null;
    if (Number.isFinite(p.frozenSpread)) { g.frozenSpread = p.frozenSpread; g.favorite = p.favorite || g.favorite; }
    if (p.status === "VOID" && p.voidedBy) { g.status = "VOID"; g.voidedBy = p.voidedBy; }
    return g;
  };
  const out = [];
  for (const [round, ids] of Object.entries(SLOTS)) {
    const list = espn.filter((e) => e.round === round).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    ids.forEach((id, i) => { const e = list[i]; const base = DEFAULT_GAMES.find((g) => g.id === id); out.push(keep(id, e ? { ...e, windowId: WIN_BY_ROUND[round], round } : { ...base })); });
  }
  for (const eid of cfg.bowls || []) {
    const e = espn.find((x) => x.espnId === String(eid)); if (!e || e.round) continue;
    // A bowl keeps the round it was first put in: a kickoff ESPN moves
    // across the cutoff never carries its picks (and locks) to another round.
    out.push(keep(`B${eid}`, { ...e, round: "BOWL", windowId: byPrev.get(`B${eid}`)?.windowId || bowlWindow(e.kickoff) }));
  }
  // Lines freeze once the window is open and the game has both teams and a
  // line: the number you pick is the number you are scored on.
  for (const w of cfg.windows) {
    if (now < Date.parse(w.opensAt)) continue;
    for (const g of out) if (g.windowId === w.id && g.home && g.away && !Number.isFinite(g.frozenSpread) && Number.isFinite(g.spread)) g.frozenSpread = g.spread;
  }
  return out;
}

// The 12-team bracket from the CFP games: seeds 5-12 from the first round,
// 1-4 from the quarterfinals (the bye teams, there before their opponents).
export function bracketFrom(espn) {
  const seen = new Map();
  for (const e of espn.filter((x) => x.round === "R1" || x.round === "QF")) {
    for (const [t, id, ab, sd, co] of [[e.home, e.homeId, e.homeAbbr, e.homeSeed, e.homeColor], [e.away, e.awayId, e.awayAbbr, e.awaySeed, e.awayColor]]) {
      if (t && sd && sd <= 12 && !seen.has(sd)) seen.set(sd, { seed: sd, team: t, id, abbr: ab, color: co || "" });
    }
  }
  if (seen.size >= 12) return [...seen.values()].sort((a, b) => a.seed - b.seed);
  // No seeds on ESPN: from the games. The bye teams are the four already in
  // the quarterfinals before the first round (1-4, by CFP ranking); each
  // first-round home team is the higher seed, its game ranked by that team
  // (5v12, 6v11, 7v10, 8v9).
  const r1 = espn.filter((x) => x.round === "R1" && x.home && x.away);
  const r1Teams = new Set(r1.flatMap((g) => [g.home, g.away]));
  const byes = [];
  for (const g of espn.filter((x) => x.round === "QF")) for (const [t, id, ab, rk, co] of [[g.home, g.homeId, g.homeAbbr, g.homeRank, g.homeColor], [g.away, g.awayId, g.awayAbbr, g.awayRank, g.awayColor]]) if (t && !r1Teams.has(t) && !byes.some((b) => b.team === t)) byes.push({ team: t, id, abbr: ab, rank: rk ?? 99, color: co || "" });
  if (byes.length !== 4 || r1.length !== 4) return [];
  const out = byes.sort((a, b) => a.rank - b.rank).map((b, i) => ({ seed: i + 1, team: b.team, id: b.id, abbr: b.abbr, color: b.color }));
  r1.sort((a, b) => (a.homeRank ?? 99) - (b.homeRank ?? 99)).forEach((g, i) => {
    out.push({ seed: 5 + i, team: g.home, id: g.homeId, abbr: g.homeAbbr, color: g.homeColor || "" }, { seed: 12 - i, team: g.away, id: g.awayId, abbr: g.awayAbbr, color: g.awayColor || "" });
  });
  return out.sort((a, b) => a.seed - b.seed);
}

// ---- HTTP -----------------------------------------------------------------
// deps: { json, tokenOwner, authMode, isAdmin, managers }
let bbSyncing = 0, bbSimming = 0; // this instance's background ESPN refresh and win-chance run
export async function handleBowlBlitz(request, env, cors, url, deps) {
  const { json, managers } = deps, KV = env.LIFTR_KV, now = Date.now();
  if (!KV) return json({ error: "Sync not configured" }, 500, cors);
  const noStore = { ...cors, "Cache-Control": "no-store" };
  const cfg = { ...DEFAULT_CONFIG, ...((await KV.get(K.config, "json")) || {}) };
  // The rules live in code: the stored config only keeps the bracket field,
  // the chosen bowls and who can play.
  for (const k of ["payouts", "windows", "lock", "lockWindows", "entryFee", "optOut", "lateLock", "latePass", "tiebreakerGameId", "season", "open"]) cfg[k] = DEFAULT_CONFIG[k];
  cfg.titleTicket = { ...cfg.titleTicket, locksAt: DEFAULT_CONFIG.titleTicket.locksAt };
  cfg.titleTicket = { ...cfg.titleTicket, finalistPts: DEFAULT_CONFIG.titleTicket.finalistPts, championPts: DEFAULT_CONFIG.titleTicket.championPts, perfectPts: DEFAULT_CONFIG.titleTicket.perfectPts }; // bracket points too
  if (payoutTotal(cfg) !== cfg.entryFee * (10 - (cfg.optOut || []).length)) return json({ error: "Payouts do not add up to the pot" }, 500, cors);
  // One-time: Jake's test picks, bracket and tiebreakers cleared at launch (Dec 11).
  if (!(await KV.get(`${BB}:wiped:jake-1`))) { await KV.delete(K.picks("Jake")); await KV.put(`${BB}:wiped:jake-1`, String(now)); await KV.delete(`${BB}:sim`); await KV.delete(`${BB}:ranks`); }
  let games = (await KV.get(K.games, "json")) || DEFAULT_GAMES;
  // ESPN: refreshed at most every 5 minutes, on any read (no commissioner step).
  const sync = async (force) => {
    const meta = (await KV.get(`${BB}:espn-at`, "json")) || {};
    // Every 5 minutes, every 20 seconds while a game is on.
    const onNow = games.some((g) => g.status === "LIVE" || (g.status !== "FINAL" && g.status !== "VOID" && now >= Date.parse(g.kickoff) && now - Date.parse(g.kickoff) < 6 * 3600e3));
    if (!force && now - (meta.at || 0) < (onNow ? 20e3 : 5 * 60e3)) return (await KV.get(`${BB}:espn`, "json")) || [];
    try {
      // ESPN answers a Worker only with a browser's headers (as the rest of
      // the Worker's ESPN calls send). Bowl week first, the date range too;
      // merged by event id.
      const H = { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }, cf: { cacheTtl: 15 } }; // short: a 60-second edge copy left scores up to a minute behind
      const urls = ["https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?seasontype=3&week=1&groups=80&limit=300", ESPN_POST];
      const got = await Promise.all(urls.map((u) => fetch(u, H).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
      const seen = new Map(); for (const j of got) for (const e of parseEspnPost(j)) seen.set(e.espnId, e);
      const espn = [...seen.values()];
      await KV.put(`${BB}:espn-info`, JSON.stringify({ at: now, ok: got.map((j) => !!j), events: espn.length, cfp: espn.filter((e) => e.round).length, cfpTeams: espn.filter((e) => e.round && e.home && e.away).length, heads: [...new Set(espn.filter((e) => /playoff|cfp/i.test(e.name)).map((e) => e.name))].slice(0, 12) }));
      if (!espn.length) throw new Error("ESPN empty");
      await KV.put(`${BB}:espn`, JSON.stringify(espn)); await KV.put(`${BB}:espn-at`, JSON.stringify({ at: now }));
      if (!(cfg.bowls || []).length && !cfg.bowlsSet) { const d = defaultBowls(espn); if (d.length) { cfg.bowls = d; cfg.bowlsSet = true; await KV.put(K.config, JSON.stringify(cfg)); } }
      games = buildGames(espn, games, cfg, now); await KV.put(K.games, JSON.stringify(games));
      const br = bracketFrom(espn);
      if (br.length >= 12 && JSON.stringify(br) !== JSON.stringify(cfg.titleTicket.bracket || [])) { cfg.titleTicket = { ...cfg.titleTicket, bracket: br, seeds: br.slice(0, 2).map((x) => x.team) }; await KV.put(K.config, JSON.stringify(cfg)); }
      return espn;
    } catch (err) {
      // A failed sync used to be silent: log it for Live's health log once a
      // game is on (old data is what members are looking at).
      if (onNow) { deps.note?.("espn-fail", `Bowl Blitz ESPN sync failed: ${String(err?.message || err).slice(0, 60)}; data ${Math.round((now - (meta.at || 0)) / 60000)} min old`); await deps.flush?.(); }
      return (await KV.get(`${BB}:espn`, "json")) || [];
    }
  };
  // A read never waits on ESPN when there is data to serve: the refresh runs
  // after the response (claimed first, so parallel reads don't each fetch).
  if (request.method === "GET" && /^\/bb\/(config|games|standings)$/.test(url.pathname)) {
    const meta = (await KV.get(`${BB}:espn-at`, "json")) || {};
    const onNow = games.some((g) => g.status === "LIVE" || (g.status !== "FINAL" && g.status !== "VOID" && now >= Date.parse(g.kickoff) && now - Date.parse(g.kickoff) < 6 * 3600e3));
    const due = now - (meta.at || 0) >= (onNow ? 20e3 : 5 * 60e3), fresh = now - (meta.claim || 0) > 25e3;
    if (due && fresh && now - bbSyncing > 25e3) {
      // In this Worker instance first (parallel reads land together), then in
      // KV for the others.
      if (deps.waitUntil && meta.at) { bbSyncing = now; await KV.put(`${BB}:espn-at`, JSON.stringify({ ...meta, claim: now })); deps.waitUntil(sync(true).finally(() => { bbSyncing = 0; })); }
      else await sync(false);
    }
  }
  // The 5-minute Cloudflare check refreshes from ESPN before it checks. A
  // sync used to run only on an app read, so with nobody looking the scores
  // froze: Dec 22, Arizona State @ Washington sat at SCHEDULED for an hour
  // while ESPN had it 14-14. The GitHub check stays read only, an honest probe.
  if (request.method === "GET" && url.pathname === "/bb/health" && url.searchParams.get("src") === "cf") await sync(false);
  // The bracket locks when the first playoff game kicks off.
  cfg.titleTicket = { ...cfg.titleTicket, locksAt: firstKickoff(games, cfg.titleTicket.locksAt) };
  const path = url.pathname.slice(3); // after /bb
  const loadAll = async () => Object.fromEntries(await Promise.all(managers.map(async (m) => [m, await KV.get(K.picks(m), "json")])));
  const owns = async (m, token) => {
    if (token && deps.tokenOwner && (await deps.tokenOwner(env, token)) === m) return true;
    if ((await deps.authMode(env)) === "on") return false;
    return deps.isClaimed ? !(await deps.isClaimed(m)) : false;
  };
  // The late pass, while it is unused and its window still has a game to come.
  const passKey = (m, w) => `${BB}:pass:${m}:${w}`;
  const passFor = async (m) => { const lp = cfg.latePass; if (!lp || !(lp.managers || [lp.manager]).includes(m)) return null; const left = games.some((g) => g.windowId === lp.window && g.home && g.away && g.status !== "VOID" && g.status !== "FINAL"); if (!left) return null; return (await KV.get(passKey(m, lp.window))) ? null : lp.window; };
  const who = async (body) => {
    const m = body?.manager;
    if (!managers.includes(m)) return null;
    if (!cfg.open && !(cfg.testers || []).includes(m)) return null;
    if ((await deps.authMode(env)) === "on" && (await deps.tokenOwner(env, body?.token)) !== m) return null;
    return m;
  };

  if (request.method === "GET") {
    // Live (admin): how full every card is, paid, recent saves and errors, ESPN.
    if (path === "/admin/status") {
      if (!deps.liveOk || !(await deps.liveOk(url))) return json({ error: "Not authorized" }, 403, cors);
      const all = await loadAll();
      return json({ fill: fillCounts(all, games, cfg), paid: Object.fromEntries(Object.entries(all).map(([m, e]) => [m, !!e?.paid])), lastSave: Object.fromEntries(Object.entries(all).map(([m, e]) => [m, e?.at || null])), events: ((await KV.get(`${BB}:events`, "json")) || []).slice(-60), espn: await KV.get(`${BB}:espn-info`, "json"), open: !!cfg.open, optOut: cfg.optOut || [], lockWindows: cfg.lockWindows || DEFAULT_CONFIG.lockWindows, games: games.length, questions: ((await KV.get(`${BB}:questions`, "json")) || []).slice(-30).reverse() }, 200, noStore);
    }
    if (path === "/config") return json({ config: cfg, now }, 200, noStore);
    // The watchdog's check log: every check, passed or not (the last 300),
    // for Live's Score watch page. One KV write per entry.
    const watchLog = async (e) => { try { const L = (await KV.get(`${BB}:watchlog`, "json")) || []; L.unshift({ at: now, ...e }); await KV.put(`${BB}:watchlog`, JSON.stringify(L.slice(0, 300))); } catch {} };
    if (path === "/watchlog") {
      if (!deps.liveOk || !(await deps.liveOk(url))) return json({ error: "Not authorized" }, 403, cors);
      return json({ log: (await KV.get(`${BB}:watchlog`, "json")) || [] }, 200, noStore);
    }
    // A phone's watchdog summary (every 10 minutes while a game is on): how
    // many checks it ran and what it found. Members only; counts and games.
    if (path === "/watch" && request.method === "POST") {
      const b = await request.json().catch(() => null);
      if (!b || !managers.includes(b.manager)) return json({ error: "Who?" }, 400, cors);
      const n = (v) => Math.max(0, Math.min(999, Number(v) || 0)), names = (a) => (Array.isArray(a) ? a.slice(0, 8).map((x) => String(x).slice(0, 60)) : []);
      await watchLog({ src: "app", who: b.manager, ok: !n(b.behind) && !n(b.stuck), board: n(b.board), sheet: n(b.sheet), behind: n(b.behind), stuck: n(b.stuck), games: names(b.games), problems: names(b.problems), mins: n(b.mins) });
      return json({ ok: true }, 200, noStore);
    }
    // Score freshness, for a monitor (the GitHub score watch, or a Cloudflare
    // Health Check): 200 when every game on now matches ESPN and the sync is
    // fresh, 503 with the problems when not. Public game data only.
    if (path === "/health") {
      const at = ((await KV.get(`${BB}:espn-at`, "json")) || {}).at || 0, age = now - at;
      const on = games.filter((g) => g.espnId && (g.status === "LIVE" || (g.status !== "FINAL" && g.status !== "VOID" && now >= Date.parse(g.kickoff) && now - Date.parse(g.kickoff) < 6 * 3600e3)));
      const problems = [];
      // Stale past one 5-minute Cloudflare pull and its slack: with nobody in
      // the app that pull is what keeps the scores (Dec 31, 5:30 PM: this read
      // "4 min old" between two pulls, nothing broken).
      if (on.length && age > 6 * 60e3) problems.push(`ESPN sync ${Math.round(age / 60e3)} min old with ${on.length} game${on.length === 1 ? "" : "s"} on`);
      if (on.length) {
        const H = { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" } };
        const days = [...new Set(on.map((g) => new Date(g.kickoff).toLocaleDateString("en-CA", { timeZone: "America/New_York" }).replace(/-/g, "")))];
        const got = await Promise.all(days.map((d) => fetch(`https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?dates=${d}&groups=80&limit=300`, H).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
        const evs = new Map(got.flatMap((j) => j?.events || []).map((e) => [String(e.id), e]));
        for (const g of on) {
          const e = evs.get(String(g.espnId)); if (!e) continue;
          const c = e.competitions?.[0], st = c?.status?.type?.state, sc = (ha) => Number(c?.competitors?.find((x) => x.homeAway === ha)?.score);
          const ours = `${g.awayScore ?? "-"}-${g.homeScore ?? "-"} ${g.status}`, theirs = `${sc("away")}-${sc("home")} ${st}`;
          const behind = (st === "post" && g.status !== "FINAL") || (st === "in" && (g.status !== "LIVE" || sc("away") !== Number(g.awayScore) || sc("home") !== Number(g.homeScore)));
          // A score a few seconds old is normal: only a sync over 2 minutes old counts.
          if (behind && age > 2 * 60e3) problems.push(`${g.away} @ ${g.home}: ours ${ours}, ESPN ${theirs}`);
        }
      }
      if (problems.length) { for (const p of problems) deps.note?.("stale-data", `Bowl Blitz scores: ${p}`); await deps.flush?.(); }
      const src = String(url.searchParams.get("src") || "check").replace(/[^a-z]/g, "").slice(0, 10);
      // The 5-minute Cloudflare check logs every run while games are on (or
      // something is wrong), else once an hour: quiet days stay quiet.
      const quietSkip = src === "cf" && !on.length && !problems.length && new Date(now).getUTCMinutes() >= 5;
      if (src !== "live" && !quietSkip) await watchLog({ src, ok: !problems.length, on: on.length, sync: Math.round(age / 1000), games: on.map((g) => `${g.away} @ ${g.home}`).slice(0, 8), problems: problems.slice(0, 8) });
      return json({ ok: !problems.length, on: on.length, syncAgeSec: Math.round(age / 1000), problems }, problems.length ? 503 : 200, noStore);
    }
    if (path === "/games") { const w = url.searchParams.get("window"); return json({ games: w ? games.filter((g) => g.windowId === w) : games, espn: await KV.get(`${BB}:espn-info`, "json"), now }, 200, noStore); }
    // Your own entry. Picks nobody can see yet (a window not locked, the
    // bracket before it locks) come back only to their owner, proved by
    // their sign-in token; a name never claimed has no token to prove.
    if (path === "/picks/me") { const m = url.searchParams.get("manager"); if (!managers.includes(m)) return json({ error: "Who?" }, 400, cors); const e = (await KV.get(K.picks(m), "json")) || {}, mine = await owns(m, url.searchParams.get("token")); return json({ entry: mine ? e : maskEntry(e, games, cfg, now), now, ...(mine ? { pass: await passFor(m) } : {}) }, 200, noStore); }
    if (path === "/player") {
      const who = url.searchParams.get("who");
      if (!managers.includes(who)) return json({ error: "Who?" }, 400, cors);
      return json(playerCard(await KV.get(K.picks(who), "json"), games, cfg, now), 200, noStore);
    }
    // Everyone's picks on games that have kicked off (the all picks table).
    if (path === "/allpicks") {
      const all = await loadAll(), shown = games.filter((g) => g.home && g.away && isPublic(games, g, now));
      return json({ games: shown.map((g) => g.id), picks: Object.fromEntries(Object.entries(all).map(([m, e]) => [m, Object.fromEntries(shown.map((g) => [g.id, effectivePick(e?.picks, g, now)]))])) }, 200, noStore);
    }
    // Everyone's bracket and its standing, once brackets lock (the first
    // playoff kickoff). Everyone sees them, Andrew too (Jake, Dec 27).
    if (path === "/brackets") {
      const locks = Date.parse(firstKickoff(games, cfg.titleTicket.locksAt));
      if (now < locks) return json({ locked: false, locksAt: new Date(locks).toISOString() }, 200, noStore);
      const out = new Set(cfg.optOut || []), all = Object.fromEntries(Object.entries(await loadAll()).filter(([m]) => !out.has(m)));
      return json({ locked: true, rows: bracketStandings(all, games, cfg), scoring: { finalist: cfg.titleTicket.finalistPts, champion: cfg.titleTicket.championPts, perfect: cfg.titleTicket.perfectPts || 0 } }, 200, noStore);
    }
    if (path.startsWith("/picks/game/")) {
      const g = games.find((x) => x.id === decodeURIComponent(path.slice(12)));
      if (!g) return json({ error: "Unknown game" }, 404, cors);
      const p = picksForGame(await loadAll(), g, now, games);
      if (!p) return json({ error: "Picks show at kickoff" }, 403, cors);
      return json({ picks: p }, 200, noStore);
    }
    if (path === "/standings") {
      // Opted-out members have no entry: not ranked, not in the money, not simulated.
      const out = new Set(cfg.optOut || []), all = Object.fromEntries(Object.entries(await loadAll()).filter(([m]) => !out.has(m))), st = standings(all, games, cfg, now);
      st.optedOut = [...out];
      // Movement: places gained or lost since the last game went final.
      const finals = games.filter((g) => g.status === "FINAL").length, ranks = Object.fromEntries(st.rows.map((r, i) => [r.manager, i + 1]));
      const mv = (await KV.get(`${BB}:ranks`, "json")) || {};
      if (mv.finals !== finals) { mv.prev = mv.ranks || null; mv.ranks = ranks; mv.finals = finals; await KV.put(`${BB}:ranks`, JSON.stringify(mv)); }
      for (const r of st.rows) r.move = mv.prev && mv.prev[r.manager] ? mv.prev[r.manager] - ranks[r.manager] : 0;
      // Win chances: cached a minute (30 seconds while games are on).
      const sig = JSON.stringify([finals, games.map((g) => [g.id, g.status, g.homeScore, g.awayScore, g.home, g.away, g.clock || "", g.mktFav || "", g.mktSpread ?? null]), Object.values(all).map((e) => e?.at || 0)]);
      let sim = await KV.get(`${BB}:sim`, "json");
      // Win chances: served from the last run at once; a new run (3,000
      // simulations, about half a second) happens after the response when the
      // board changed. Only the very first run makes a request wait.
      const runSim = async () => { let r = null; try { r = simulate(all, games, cfg, now, 3000, seeded(hashStr(sig))); } catch {} const out = { sig, at: now, finals, ...(r || {}) }; await KV.put(`${BB}:sim`, JSON.stringify(out)); return out; };
      // Dec 26: /bb/standings took 4 to 5 seconds while games were on. The
      // "background" run was not: runSim() ran all 3,000 simulations before
      // waitUntil got its promise, inside the request, and the live clock is
      // in the signature, so nearly every 20-second refresh paid for one.
      // Now it starts after the response, and a clock tick alone waits 45
      // seconds; a game going final reruns at once.
      if (!sim?.win) sim = await runSim();
      else if ((sim.sig !== sig && (sim.finals !== finals || now - sim.at > 45e3) || now - sim.at > 120e3) && now - (sim.claim || 0) > 20e3 && now - bbSimming > 20e3) {
        if (deps.waitUntil) { bbSimming = now; await KV.put(`${BB}:sim`, JSON.stringify({ ...sim, claim: now })); deps.waitUntil(new Promise((ok) => setTimeout(ok, 0)).then(runSim).finally(() => { bbSimming = 0; })); } else sim = await runSim();
      }
      // Live points: what each card has if every game on now ended at its score.
      const liveG = games.filter((g) => g.status === "LIVE" && Number.isFinite(g.homeScore) && Number.isFinite(g.awayScore));
      if (liveG.length) { const ids = new Set(liveG.map((g) => g.id)), lr = standings(all, games.map((g) => (ids.has(g.id) ? { ...g, status: "FINAL", liveTie: true } : g)), cfg, now).rows; for (const r of st.rows) { const x = lr.find((y) => y.manager === r.manager); r.live = x ? x.overall - r.overall : 0; } }
      for (const r of st.rows) { r.chance = sim?.win?.[r.manager] ?? null; r.top3Chance = sim?.top3?.[r.manager] ?? null; r.swing = sim?.swing?.[r.manager] || null; r.impact = sim?.impact?.[r.manager] || null; r.byResult = sim?.byResult?.[r.manager] || null; r.weekChance = sim?.weekWin?.[r.manager] ?? null; r.prizeWeek = sim?.prizeW || null; r.path = sim?.paths?.[r.manager] ?? null; }
      // The what-if check runs only once every game left has public picks.
      const leftHidden = games.some((g) => g.home && g.away && g.status !== "FINAL" && g.status !== "VOID" && !isPublic(games, g, now));
      return json({ ...st, fill: fillCounts(all, games, cfg), whatif: leftHidden ? null : whatIf(all, games, cfg, now) }, 200, noStore);
    }
    // Every bowl on ESPN (not CFP), for choosing which count.
    if (path === "/bowls") { const espn = await sync(false); return json({ bowls: espn.filter((e) => !e.round).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)), chosen: cfg.bowls || [] }, 200, noStore); }
    return json({ error: "Not found" }, 404, cors);
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
  let body; try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400, cors); }

  // The bowl slate: a tester (Jake) chooses which ESPN bowls count.
  if (path === "/bowls") {
    const m = await who(body); if (!m || !(cfg.testers || []).includes(m)) return json({ error: "Not allowed" }, 403, cors);
    const ids = [...new Set((body.ids || []).map(String))].slice(0, 40);
    cfg.bowls = ids; cfg.bowlsSet = true; await KV.put(K.config, JSON.stringify(cfg));
    await sync(true);
    return json({ ok: true, chosen: ids, games }, 200, noStore);
  }
  // A question from the How it works page, for Jake on Live.
  if (path === "/question") {
    const m = await who(body); if (!m) return json({ error: "Sign in first." }, 401, cors);
    const text = String(body?.text || "").trim().slice(0, 600); if (!text) return json({ error: "Type a question" }, 400, cors);
    const l = (await KV.get(`${BB}:questions`, "json")) || []; l.push({ at: now, m, text }); await KV.put(`${BB}:questions`, JSON.stringify(l.slice(-200)));
    return json({ ok: true }, 200, noStore);
  }
  // What If's future (Dec 31): your chance if your picks in later weeks all
  // hit and/or your bracket comes in, against the board's chance now.
  if (path === "/whatif-future") {
    const m = String(body?.manager || ""); if (!managers.includes(m)) return json({ error: "Who?" }, 400, cors);
    const wins = (Array.isArray(body?.windows) ? body.windows : []).filter((w) => (cfg.windows || []).some((x) => x.id === w)).slice(0, 4), bracket = !!body?.bracket;
    const finals = games.filter((g) => g.status === "FINAL").length, ck = `${BB}:wf:${m}:${wins.join("+")}:${bracket ? 1 : 0}:${finals}`;
    const hit = await KV.get(ck, "json"); if (hit) return json(hit, 200, noStore);
    const out = new Set(cfg.optOut || []), all = Object.fromEntries(Object.entries(await loadAll()).filter(([x]) => !out.has(x)));
    if (!all[m]) return json({ error: "Not playing" }, 400, cors);
    const sim = await KV.get(`${BB}:sim`, "json"), r = simulate(all, games, cfg, now, 1500, seeded(hashStr(ck)), { member: m, windows: wins, bracket });
    const res = { manager: m, windows: wins, bracket, chance: r?.win?.[m] ?? null, top3: r?.top3?.[m] ?? null, base: sim?.win?.[m] ?? null, baseTop3: sim?.top3?.[m] ?? null };
    await KV.put(ck, JSON.stringify(res), { expirationTtl: 1800 });
    return json(res, 200, noStore);
  }
  if (path === "/whatif") {
    return json(whatIfPick(await loadAll(), games, cfg, now, body?.outcomes || {}), 200, noStore);
  }
  const note = async (m, kind, detail) => { try { const l = (await KV.get(`${BB}:events`, "json")) || []; l.push({ at: now, m, kind, detail: String(detail || "").slice(0, 160) }); await KV.put(`${BB}:events`, JSON.stringify(l.slice(-300))); } catch {} };
  // The late pass: a member submits, and their window locks again.
  if (path === "/pass-done") {
    const m = await who(body); if (!m) return json({ error: "Sign in first." }, 401, cors);
    const w = await passFor(m); if (!w) return json({ ok: true, pass: null }, 200, noStore);
    await KV.put(passKey(m, w), JSON.stringify({ at: now })); await note(m, "pass-done", w);
    return json({ ok: true, pass: null }, 200, noStore);
  }
  if (path === "/picks" || path === "/ticket") {
    const m = await who(body); if (!m) return json({ error: "Sign in first." }, 401, cors);
    const entry = (await KV.get(K.picks(m), "json")) || {};
    if (path === "/picks") {
      const pw = await passFor(m);
      const r = checkPicks(body.picks, entry.picks, games, cfg, now, pw); if (r.error) { await note(m, "pick-error", r.error); return json({ error: r.error }, 400, cors); }
      entry.picks = r.picks;
      if (body.tiebreaker != null) { const tb = Number(body.tiebreaker), w = body.tbWindow || "W4", tg = tbGameFor(games, w); if (!Number.isInteger(tb) || tb < 0 || tb > 200) return json({ error: "Tiebreaker: a whole number of points" }, 400, cors); if (!tg) return json({ error: "That week's tiebreaker game isn't set yet" }, 400, cors); if (now >= windowLockAt(games, w) && pw !== w) return json({ error: "That week has locked" }, 400, cors); entry.tbs = { ...(entry.tbs || {}), [w]: tb }; if (w === "W4") entry.tiebreaker = tb; }
    } else {
      const r = checkTicket(body.ticket, cfg, now); if (r.error) { await note(m, "bracket-error", r.error); return json({ error: r.error }, 400, cors); }
      entry.ticket = r.ticket;
    }
    entry.at = now;
    await KV.put(K.picks(m), JSON.stringify(entry));
    await note(m, path === "/picks" ? "picks" : "bracket", path === "/picks" ? `${Object.keys(body.picks || {}).length} pick(s)` : `${Object.values(entry.ticket?.path || {}).filter(Boolean).length}/11`);
    return json({ ok: true, entry: (await owns(m, body?.token)) ? entry : maskEntry(entry, games, cfg, now) }, 200, noStore);
  }

  if (path.startsWith("/admin/")) {
    if (!deps.isAdmin(env, url) && !(deps.liveOk && (await deps.liveOk(url)))) return json({ error: "Not authorized" }, 403, cors);
    const act = path.slice(7), log = (detail) => KV.get(K.log, "json").then((l) => KV.put(K.log, JSON.stringify([...(l || []), { at: now, action: act, detail }].slice(-500))));
    if (act === "config") { const next = { ...cfg, ...(body.config || {}) }; if (payoutTotal(next) !== next.entryFee * (10 - (next.optOut || []).length)) return json({ error: "Payouts must add up to the pot" }, 400, cors); await KV.put(K.config, JSON.stringify(next)); await log("config"); return json({ ok: true, config: next }, 200, noStore); }
    if (act === "games") { if (!Array.isArray(body.games)) return json({ error: "games[] needed" }, 400, cors); await KV.put(K.games, JSON.stringify(body.games)); await log(`${body.games.length} games`); return json({ ok: true }, 200, noStore); }
    if (act === "game") {
      // One game's fields: teams, line, score, status (FINAL / VOID).
      const i = games.findIndex((g) => g.id === body.id); if (i < 0) return json({ error: "Unknown game" }, 404, cors);
      const g = { ...games[i], ...(body.patch || {}) };
      if (g.status === "FINAL" && g.homeScore === g.awayScore) return json({ error: "A tied final: check the score" }, 400, cors);
      games[i] = g; await KV.put(K.games, JSON.stringify(games)); await log(`${g.id} ${JSON.stringify(body.patch)}`);
      return json({ ok: true, game: g }, 200, noStore);
    }
    if (act === "freeze") { const w = body.window; for (const g of games) if (g.windowId === w && Number.isFinite(g.spread)) g.frozenSpread = g.spread; await KV.put(K.games, JSON.stringify(games)); await log(`freeze ${w}`); return json({ ok: true }, 200, noStore); }
    if (act === "paid") { if (!managers.includes(body.manager)) return json({ error: "Who?" }, 400, cors); const e = (await KV.get(K.picks(body.manager), "json")) || {}; e.paid = !!body.paid; await KV.put(K.picks(body.manager), JSON.stringify(e)); await log(`${body.manager} paid ${!!body.paid}`); return json({ ok: true }, 200, noStore); }
    if (act === "log") return json({ log: (await KV.get(K.log, "json")) || [] }, 200, noStore);
    return json({ error: "Not found" }, 404, cors);
  }
  return json({ error: "Not found" }, 404, cors);
}
