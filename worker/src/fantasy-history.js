// The live fantasy season set against twelve years of BroChiefs history:
// what only this league's own archive can say. Pure, given the archive
// (MATCHUPS.everyGameByYear, MATCHUPS.leagueMatchupRecords, HISTORY.seasons).

const r1 = (x) => Math.round(x * 10) / 10;
const GAME = /^W(\d+)\s+(\S+)\s+([\d.]+)\s+d\.\s+(\S+)\s+([\d.]+)/;

// Every past regular-season game as { year, week, winner, w, loser, l }.
export function pastGames(everyGameByYear, regWeeks = 13) {
  const out = [];
  for (const [year, list] of Object.entries(everyGameByYear || {})) for (const line of list || []) {
    if (/playoff/i.test(line)) continue;
    const m = String(line).match(GAME); if (!m) continue;
    const week = Number(m[1]); if (week > regWeeks) continue;
    out.push({ year: Number(year), week, winner: m[2], w: Number(m[3]), loser: m[4], l: Number(m[5]) });
  }
  return out;
}

// Each owner's record and points after a given week, in every past season.
function seasonsAfter(games, week) {
  const by = {};
  for (const g of games) {
    if (g.week > week) continue;
    for (const [o, won, pts] of [[g.winner, 1, g.w], [g.loser, 0, g.l]]) {
      const k = `${g.year}|${o}`; by[k] = by[k] || { year: g.year, owner: o, wins: 0, losses: 0, pf: 0 };
      by[k][won ? "wins" : "losses"]++; by[k].pf += pts;
    }
  }
  return Object.values(by);
}

const ord = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

export function historyContext(cur, archive) {
  const standings = cur?.standings || [], wk = cur?.weeksPlayed || 0, reg = cur?.regularSeasonWeeks || 13;
  if (!standings.length || !wk) return null;
  const games = pastGames(archive.everyGameByYear, reg);
  const seasons = archive.seasons || {};
  const finish = (year, owner) => { const s = seasons[year]; if (!s) return null; return s.champion === owner ? "won the title" : s.runnerUp === owner ? "lost the final" : s.third === owner ? "finished third" : (() => { const f = (s.standings || []).find((x) => x.owner === owner)?.finish; return f ? `finished ${ord(f)}` : null; })(); };

  // "This has happened before": the same or better record after this many
  // weeks, and how those seasons ended.
  const then = seasonsAfter(games, wk);
  const before = [];
  for (const s of standings) {
    const like = then.filter((x) => x.wins === s.wins && x.losses === s.losses);
    if (s.wins >= wk - 2 || s.losses >= wk - 2) {
      // A hot or cold start: the best (or worst) comparable starts.
      const hot = s.wins >= wk - 2;
      const same = then.filter((x) => (hot ? x.wins >= s.wins : x.losses >= s.losses));
      if (same.length) {
        const ended = same.map((x) => ({ ...x, end: finish(x.year, x.owner) }));
        const titles = ended.filter((x) => x.end === "won the title").length;
        const ex = ended.sort((a, b) => b.year - a.year)[0];
        const why = { head: ["Year", "Owner", `After ${wk}`, "Finish"], rows: [{ me: true, c: ["Now", s.owner, `${s.wins}-${s.losses}`, "?"] }, ...[...ended].sort((a, b) => b.year - a.year).map((x) => ({ c: [x.year, x.owner, `${x.wins}-${x.losses}`, x.end || "–"] }))] };
        before.push({ why, owner: s.owner, kind: hot ? "hot" : "cold", record: `${s.wins}-${s.losses}`, times: same.length, titles,
          line: `${s.wins}-${s.losses} after ${wk}: ${same.length === 1 ? "done once before" : `done ${same.length} times before`}${hot ? `, ${titles ? `${titles} won the title` : "none won the title"}` : ""}. Last: ${ex.owner} in ${ex.year}${ex.end ? `, who ${ex.end}` : ""}.` });
      } else before.push({ owner: s.owner, kind: hot ? "hot" : "cold", record: `${s.wins}-${s.losses}`, times: 0, line: `${s.wins}-${s.losses} after ${wk}: never happened in BroChiefs history.` });
    } else if (like.length && like.length <= 3) {
      before.push({ why: { head: ["Year", "Owner", `After ${wk}`, "Finish"], rows: like.map((x) => ({ c: [x.year, x.owner, `${x.wins}-${x.losses}`, finish(x.year, x.owner) || "–"] })) }, owner: s.owner, kind: "rare", record: `${s.wins}-${s.losses}`, times: like.length, line: `${s.wins}-${s.losses} after ${wk}: only ${like.length} other${like.length === 1 ? "" : "s"} ever.` });
    }
  }

  // Pace: points for and wins over the full regular season, against every
  // past full season.
  const full = seasonsAfter(games, reg).filter((x) => x.wins + x.losses >= reg - 1);
  const pfRank = (pf) => 1 + full.filter((x) => x.pf > pf).length;
  const winRank = (w) => 1 + full.filter((x) => x.wins > w).length;
  // Ranked among every past season and this season's other teams, so two
  // owners never share a rank they did not tie for.
  const paceRaw = standings.map((s) => ({ owner: s.owner, pf: r1((s.pointsFor / wk) * reg), wins: Math.round((s.wins / wk) * reg) }));
  const pace = paceRaw.map((p) => ({ ...p, pfRank: pfRank(p.pf) + paceRaw.filter((q) => q.pf > p.pf).length, winRank: winRank(p.wins) + paceRaw.filter((q) => q.wins > p.wins).length, of: full.length + paceRaw.length }));
  const most = [...full].sort((a, b) => b.pf - a.pf)[0], least = [...full].sort((a, b) => a.pf - b.pf)[0];
  const record = [];
  // The all-time list a pace sits in: the top five past seasons with this
  // season's pace placed among them.
  const board = (key, label, p) => { const list = [...full].sort((a, b) => b[key] - a[key]).slice(0, 5).map((x) => ({ v: x[key], c: [x.owner, x.year] })); list.push({ v: key === "pf" ? p.pf : p.wins, me: true, c: [p.owner, "pace"] }); list.sort((a, b) => b.v - a.v); return { head: ["#", "Owner", "Year", label], rows: list.map((x, i) => ({ me: x.me, c: [i + 1, ...x.c, key === "pf" ? r1(x.v) : x.v] })) }; };
  const lowBoard = (p) => { const list = [...full].sort((a, b) => a.pf - b.pf).slice(0, 5).map((x) => ({ v: x.pf, c: [x.owner, x.year] })); list.push({ v: p.pf, me: true, c: [p.owner, "pace"] }); list.sort((a, b) => a.v - b.v); return { head: ["#", "Owner", "Year", "Points"], rows: list.map((x, i) => ({ me: x.me, c: [i + 1, ...x.c, r1(x.v)] })) }; };
  for (const p of pace) {
    if (p.pfRank <= 3) record.push({ why: board("pf", "Points", p), owner: p.owner, text: p.pfRank === 1 ? `on pace for ${p.pf} points, past the record${most ? ` (${most.owner}, ${r1(most.pf)} in ${most.year})` : ""}` : `on pace for ${p.pf} points, the ${ord(p.pfRank)} most ever${most ? ` (record: ${most.owner}, ${r1(most.pf)} in ${most.year})` : ""}` });
    if (p.pfRank >= p.of - 1) record.push({ why: lowBoard(p), owner: p.owner, text: `on pace for ${p.pf} points, the ${p.pfRank === p.of ? "fewest" : "2nd fewest"} ever${least ? ` (low: ${least.owner}, ${r1(least.pf)} in ${least.year})` : ""}` });
    if (p.winRank === 1) { const best = Math.max(0, ...full.map((x) => x.wins)), who = full.filter((x) => x.wins === best).sort((a, b) => b.year - a.year)[0]; record.push({ book: { kind: "wins", pace: p.wins, record: best, holder: who.owner, year: who.year, wins: (standings.find((x) => x.owner === p.owner) || {}).wins }, why: board("wins", "Wins", p), owner: p.owner, text: p.wins > best ? `on pace for ${p.wins} wins · a new record, past ${who.owner}'s ${best} in ${who.year}` : `on pace for ${p.wins} wins · ties ${who.owner}'s ${who.year} record` }); }
  }
  // This season's top weeks against the all-time top ten.
  const allTop = (archive.records?.highestWeeklyScores || []).map((t) => Number((String(t).match(/\s([\d.]+)\sin\s/) || [])[1])).filter(Number.isFinite);
  const cutoff = allTop.length ? Math.min(...allTop) : Infinity;
  const tops = archive.records?.highestWeeklyScores || [], top1 = allTop.length ? Math.max(...allTop) : Infinity;
  // The week in progress counts too (live scores, marked "so far"), so a
  // record week shows while it is happening, not a week later.
  const sealedWk = Math.max(0, ...(cur.weekly || []).map((x) => x.week));
  const liveWk = Number(cur.live?.week) || 0;
  const liveRows = liveWk > sealedWk ? (cur.live?.matchups || []).flatMap((m) => [[m.away, m.home], [m.home, m.away]].filter(([t]) => t?.owner).map(([t, o]) => ({ week: liveWk, owner: t.owner, points: r1(Number(t.points) || 0), opponent: o?.owner, live: !m.final }))) : [];
  const weeks = [...(cur.weekly || []), ...liveRows];
  for (const g of weeks) if (g.points >= cutoff) {
    // This season's other big weeks count too (Dewitt's 200 earlier this year).
    const mine = weeks.filter((x) => x.points >= cutoff && x.points > 0);
    const rank = 1 + allTop.filter((x) => x > g.points).length + mine.filter((x) => x.points > g.points).length;
    const wl = tops.map((t, i) => ({ v: allTop[i], c: [String(t).replace(/ \(\w\)$/, "")] })).concat(mine.map((x) => ({ v: x.points, me: x === g, c: [`${x.owner} ${x.points} in ${cur.year || "this season"} week ${x.week}`] }))).filter((x) => Number.isFinite(x.v)).sort((a, b) => b.v - a.v).slice(0, 11);
    // A week this season that took the record from another this-season
    // week: one row ("Jake surpasses Dewitt's mark"), and the passed week drops.
    const nx = mine.filter((x) => x !== g).sort((a, b) => b.points - a.points)[0];
    const took = g.points > top1 && rank === 1 && nx && nx.points > top1;
    if (!took && mine.some((x) => x !== g && x.points > g.points && x.points > top1 && rank === 2 && g.points > top1)) continue;
    const wkTxt = (x) => `${x.points} in week ${x.week}${x.live ? " so far" : ""}`;
    if (took) { record.push({ book: { kind: "week", value: g.points, prevOwner: nx.owner, prevValue: nx.points, live: !!g.live }, why: { head: ["#", "Week"], rows: wl.map((x, i) => ({ me: x.me, c: [i + 1, x.c[0]] })) }, owner: g.owner, text: `${g.points}, best week ever · tops ${nx.owner === g.owner ? "his own" : `${nx.owner}'s`} ${nx.points}` }); continue; }
    record.push({ book: g.points > top1 && rank === 1 ? { kind: "week", value: g.points, prevOwner: String(tops[0] || "").split(" ")[0], prevValue: top1, live: !!g.live } : null, why: { head: ["#", "Week"], rows: wl.map((x, i) => ({ me: x.me, c: [i + 1, x.c[0]] })) }, owner: g.owner, text: g.points > top1 && rank === 1 ? `${g.points} in week ${g.week}${g.live ? " so far" : ""} is the best week ever, past ${(() => { const nx = mine.filter((x) => x !== g).sort((a, b) => b.points - a.points)[0]; return nx && nx.points > top1 ? `${nx.owner} ${nx.points} in ${cur.year || "this season"} week ${nx.week}` : String(tops[0] || "").replace(/ \(\w\)$/, ""); })()}` : `${g.points} in week ${g.week}${g.live ? " so far" : ""} is the ${ord(rank)} best week ever` });
  }

  // Everyone gets a line: an owner nothing above mentions gets where his
  // points pace ranks among every season ever.
  const said = new Set([...before.map((x) => x.owner), ...record.map((x) => x.owner)]);
  for (const p of pace) if (!said.has(p.owner)) before.push({ owner: p.owner, kind: "pace", record: "", times: 0, why: board("pf", "Points", p), line: `on pace for ${p.pf} points: ${ord(p.pfRank)} of ${p.of} seasons ever` });
  // What each record has meant before: every past season at this exact
  // record after this many weeks, how many made the playoffs and won it all.
  const madeIt = (year, owner) => { const st = seasons[year]?.standings || []; const f = st.find((x) => x.owner === owner)?.finish; return Number.isFinite(f) ? f <= (seasons[year]?.playoffTeams || 6) : null; };
  const odds = standings.map((x) => {
    const like = then.filter((y) => y.wins === x.wins && y.losses === x.losses);
    const known = like.filter((y) => madeIt(y.year, y.owner) != null);
    return { owner: x.owner, record: `${x.wins}-${x.losses}`, n: like.length, playoffs: known.filter((y) => madeIt(y.year, y.owner)).length, of: known.length, titles: like.filter((y) => seasons[y.year]?.champion === y.owner).length,
      // Who sat here before and how each season ended (THE LONG SHOT list).
      past: like.map((y) => { const mi = madeIt(y.year, y.owner); return { owner: y.owner, year: y.year, end: seasons[y.year]?.champion === y.owner ? "champ" : mi ? "playoffs" : mi === false ? "out" : "" }; }).sort((a, b) => (a.end === "champ" ? 0 : 1) - (b.end === "champ" ? 0 : 1) || b.year - a.year) };
  });
  // Win and loss streaks: this season's current runs against the longest
  // in-season runs in league history.
  const runs = (list) => { let best = { n: 0 }, cur = { n: 0 }; for (const r of list) { if (cur.n && cur.won === r.won) cur.n++; else cur = { n: 1, won: r.won }; if (cur.n > best.n) best = { ...cur }; } return { best, cur }; };
  const pastRuns = { won: { n: 0 }, lost: { n: 0 } };
  const byYO = {}; for (const g of games) for (const [o, won] of [[g.winner, true], [g.loser, false]]) (byYO[`${g.year}|${o}`] ||= []).push({ week: g.week, won });
  for (const [k, l] of Object.entries(byYO)) { l.sort((a, b) => a.week - b.week); let c = { n: 0 }; for (const r of l) { c = c.n && c.won === r.won ? { ...c, n: c.n + 1 } : { n: 1, won: r.won }; const slot = r.won ? "won" : "lost"; if (c.n > pastRuns[slot].n) pastRuns[slot] = { n: c.n, owner: k.split("|")[1], year: Number(k.split("|")[0]) }; } }
  const opp = {}; for (const w of cur.weekly || []) (opp[w.week] ||= {})[w.owner] = w.points;
  const streaks = standings.map((x) => {
    const mine = (cur.weekly || []).filter((w) => w.owner === x.owner && opp[w.week]?.[w.opponent] != null).sort((a, b) => a.week - b.week).map((w) => ({ won: w.points > opp[w.week][w.opponent] }));
    const { cur: c } = runs(mine); return { owner: x.owner, n: c.n, won: !!c.won };
  }).filter((x) => x.n >= 3).sort((a, b) => b.n - a.n);
  const streakRec = { won: pastRuns.won, lost: pastRuns.lost };

  // The all-time single-season records (full regular seasons) for the pace sheet.
  const topW = [...full].sort((a, b) => b.wins - a.wins || b.year - a.year)[0];
  const records = { pf: most ? { owner: most.owner, year: most.year, v: r1(most.pf) } : null, wins: topW ? { owner: topW.owner, year: topW.year, v: topW.wins } : null };
  // All-time weekly marks for the week's awards: top and bottom scores,
  // biggest and closest margins (regular season, from the archive).
  const nums = (list, re) => (list || []).map((t) => Number((String(t).match(re) || [])[1])).filter(Number.isFinite);
  const R = archive.records || {};
  const allTime = { hi: nums(R.highestWeeklyScores, /\s([\d.]+)\sin\s/), lo: nums(R.lowestWeeklyScores, /\s([\d.]+)\sin\s/), blow: nums(R.biggestBlowouts, /margin ([\d.]+)/), hiTop: String((R.highestWeeklyScores || [])[0] || "").replace(/ \(\w\)$/, "") };
  // Full all-time lists for the tap-through sheets.
  const allRuns = []; for (const [k, l] of Object.entries(byYO)) { const [yr, o] = k.split("|"); let c = { n: 0 }; const best = { won: 0, lost: 0 }; for (const r of [...l].sort((a, b) => a.week - b.week)) { c = c.n && c.won === r.won ? { ...c, n: c.n + 1 } : { n: 1, won: r.won }; const sl = r.won ? "won" : "lost"; if (c.n > best[sl]) best[sl] = c.n; } for (const sl of ["won", "lost"]) if (best[sl] >= 3) allRuns.push({ owner: o, year: Number(yr), n: best[sl], won: sl === "won" }); }
  const boards = {
    pf: [...full].sort((a, b) => b.pf - a.pf).slice(0, 25).map((x) => ({ owner: x.owner, year: x.year, v: r1(x.pf) })),
    won: allRuns.filter((x) => x.won).sort((a, b) => b.n - a.n || b.year - a.year).slice(0, 15),
    lost: allRuns.filter((x) => !x.won).sort((a, b) => b.n - a.n || b.year - a.year).slice(0, 15),
    weeks: (R.highestWeeklyScores || []).slice(0, 25).map(String),
    // Heartbreaks (most points in a loss) and steals (fewest in a win).
    heart: [...games].sort((a, b) => b.l - a.l).slice(0, 25).map((g) => ({ owner: g.loser, opp: g.winner, year: g.year, week: g.week, v: g.l, o: g.w })),
    steal: [...games].sort((a, b) => a.w - b.w).slice(0, 25).map((g) => ({ owner: g.winner, opp: g.loser, year: g.year, week: g.week, v: g.w, o: g.l })),
    // Career: every regular season point each owner has scored, all seasons.
    career: (() => { const t = {}; for (const x of seasonsAfter(games, reg)) { const c = (t[x.owner] ||= { owner: x.owner, v: 0, seasons: 0, wins: 0, losses: 0 }); c.v += x.pf; c.seasons++; c.wins += x.wins; c.losses += x.losses; } return Object.values(t).map((c) => ({ ...c, v: r1(c.v) })).sort((a, b) => b.v - a.v); })(),
  };
  return { week: wk, before, pace, record, records, odds, streaks, streakRec, allTime, boards };
}

// Each owner's league career from the archive: titles, finals, all-time
// regular-season record and where they finished each year.
export function careers(seasons) {
  const out = {};
  for (const [year, s] of Object.entries(seasons || {})) for (const x of s.standings || []) {
    const c = out[x.owner] ||= { titles: 0, finals: 0, wins: 0, losses: 0, years: [] };
    c.wins += x.wins || 0; c.losses += x.losses || 0;
    if (x.result === "champion") c.titles++;
    if (x.result === "champion" || x.result === "runner-up") c.finals++;
    c.years.push({ year: Number(year), finish: x.finish, of: s.teams || (s.standings || []).length, result: x.result });
  }
  for (const c of Object.values(out)) c.years.sort((a, b) => a.year - b.year);
  return out;
}

// Every game two owners have played, newest first, playoff weeks marked.
export function meetings(everyGameByYear, a, b) {
  const out = [];
  for (const [year, list] of Object.entries(everyGameByYear || {})) for (const line of list || []) {
    const m = String(line).match(GAME); if (!m) continue;
    if (!((m[2] === a && m[4] === b) || (m[2] === b && m[4] === a))) continue;
    out.push({ year: Number(year), week: Number(m[1]), winner: m[2], w: Number(m[3]), loser: m[4], l: Number(m[5]), playoff: /playoff/i.test(line) || Number(m[1]) >= 14 });
  }
  return out.sort((x, y) => y.year - x.year || y.week - x.week);
}

