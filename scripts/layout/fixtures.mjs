// Synthetic data for the layout check (scripts/check-layout.mjs). Made up
// names, games and scores in the Worker's real shapes, never real picks.
// Long values on purpose (long player and team names, long stat lines, a
// tie) so the
// check sees the worst case a real week can bring (real names run long:
// "C. McCaffrey" was cut to "C. Hu…" while short test names passed).
const T = { Cincinnati: "2132", Alabama: "333", "Air Force": "2005", "Louisiana Tech": "2348", Iowa: "2294", Tennessee: "2633", "Boise State": "68", Texas: "251", Georgia: "61", Oregon: "2483", "Notre Dame": "87", LSU: "99", "Coastal Carolina": "324", "Western Kentucky": "98" };
const now = Date.now(), H = 3600e3;
// ESPN's own abbreviations (2 to 4 letters), what a scorebug falls back to.
const AB = { Cincinnati: "CIN", Alabama: "ALA", "Air Force": "AF", "Louisiana Tech": "LT", Iowa: "IOWA", Tennessee: "TENN", "Boise State": "BSU", Texas: "TEX", Georgia: "UGA", Oregon: "ORE", "Notre Dame": "ND", LSU: "LSU", "Coastal Carolina": "CCU", "Western Kentucky": "WKU" };
// Ranks (two digits on the long names: the rank must never drop or cut).
const RK = { Tennessee: 14, Alabama: 11, "Western Kentucky": 25, Georgia: 3, Oregon: 8, "Notre Dame": 6, LSU: 12, Texas: 9 };
const iso = (ms) => new Date(ms).toISOString();
const g = (id, w, round, name, k, away, home, fav, sp, st, as, hs, clock) => ({ id, windowId: w, round, name, kickoff: iso(k), away, home, awayId: T[away], homeId: T[home], favorite: fav, spread: sp, frozenSpread: sp, status: st, awayScore: as ?? null, homeScore: hs ?? null, clock, awayRank: RK[away] ?? 99, homeRank: RK[home] ?? 99, espnId: id, awayAbbr: AB[away], homeAbbr: AB[home], network: "ESPN" });
export const GAMES = [
  // The W1 tiebreaker game (its only playoff game), already final: a W1 tie on points is settled by it.
  g("r1", "W1", "R1", "CFP First Round", now - 70 * H, "Notre Dame", "Oregon", "Oregon", 6.5, "FINAL", 24, 27),
  g("b1", "W1", "BOWL", "Union Home Mortgage Gasparilla Bowl", now - 50 * H, "Cincinnati", "Alabama", "Alabama", 13.5, "FINAL", 27, 37),
  g("b2", "W1", "BOWL", "Radiance Technologies Independence Bowl", now - 30 * H, "Coastal Carolina", "Western Kentucky", "Western Kentucky", 3.5, "FINAL", 24, 21),
  g("b3", "W1", "BOWL", "TransPerfect Music City Bowl", now - 1 * H, "Iowa", "Tennessee", "Tennessee", 4, "LIVE", 17, 14, "8:12 - 3rd"),
  g("b4", "W1", "BOWL", "Valero Alamo Bowl", now + 20 * H, "Boise State", "Texas", "Texas", 20.5, "SCHEDULED"),
  // Five more W1 bowls, so All Picks is judged on a full 10-game week.
  g("b5", "W1", "BOWL", "Duke's Mayo Bowl", now - 80 * H, "Air Force", "Louisiana Tech", "Air Force", 7.5, "FINAL", 31, 17),
  g("b6", "W1", "BOWL", "Pop-Tarts Bowl", now - 78 * H, "Notre Dame", "Georgia", "Georgia", 2.5, "FINAL", 20, 24),
  g("b7", "W1", "BOWL", "Pinstripe Bowl", now - 76 * H, "LSU", "Texas", "Texas", 4.5, "FINAL", 28, 27),
  g("b8", "W1", "BOWL", "Holiday Bowl", now - 74 * H, "Oregon", "Iowa", "Oregon", 10, "FINAL", 35, 14),
  g("b9", "W1", "BOWL", "Sun Bowl", now - 72 * H, "Cincinnati", "Boise State", "Boise State", 3, "FINAL", 21, 24),
  g("qf1", "W2", "QF", "CFP Quarterfinal at the Rose Bowl Game", now + 60 * H, "Georgia", "Oregon", "Georgia", 3.5, "SCHEDULED"),
  g("qf2", "W2", "QF", "CFP Quarterfinal at the Sugar Bowl", now + 66 * H, "Notre Dame", "LSU", "Notre Dame", 2.5, "SCHEDULED"),
];
export const MEMBERS = ["Andrew", "Curt", "Dewitt", "Jake", "Logan", "Nissan", "Robert"];
// b2: everyone took the same team (the scoreboard's unanimous wash).
const pick = (i, gm) => ({ team: gm.id === "b2" ? gm.home : (i + gm.id.length) % 2 ? gm.home : gm.away, mode: gm.id === "b2" || i % 3 ? "ATS" : "SU", ...(i === 2 && gm.id === "b4" ? { lock: true, mode: "ATS" } : {}) });
const W1 = GAMES.filter((x) => x.windowId === "W1");
export const ALLPICKS = { games: W1.map((x) => x.id), picks: Object.fromEntries(MEMBERS.map((m, i) => [m, Object.fromEntries(W1.map((x) => [x.id, pick(i, x)]))])) };
export const STANDINGS = { rows: MEMBERS.map((m, i) => ({ manager: m, overall: [6, 14, 12, 4, 3, 14, 8][i], picks: 0, ticket: 0, windows: { W1: [6, 14, 12, 4, 3, 14, 8][i] }, live: [0, 2, 0, 2, 0, 0, 2][i], chance: [8, 12, 30, 5, 3, 33, 9][i], top3Chance: 50, move: 0, maxRemaining: 60, alive: { first: true, top3: true }, tbGuessW: { W1: 40 + i }, tbW: { W1: Math.abs(40 + i - 51) } })), payouts: {} };
export const CONFIG = { config: { windows: [{ id: "W1", name: "Kickoff", opensAt: iso(now - 20 * 86400e3) }, { id: "W2", name: "New Year's", opensAt: iso(now - 5 * 86400e3) }, { id: "W3", name: "Semis", opensAt: iso(now + 9 * 86400e3) }, { id: "W4", name: "Title", opensAt: iso(now + 20 * 86400e3) }], titleTicket: { locksAt: iso(now - 2 * 86400e3), finalistPts: 5, championPts: 10, perfectPts: 20, bracket: [] }, open: true, optOut: ["Connie", "Jordan", "Skills"], payouts: { overall: [700, 300, 200], windows: { W1: 100, W2: 100 } }, entryFee: 200, lockWindows: ["W1", "W2"] } };
// Every pick kind on the scoreboard: a favorite against the spread (final),
// a locked spread pick on the live game, an underdog to win outright.
export const MY_ENTRY = { entry: { picks: { ...Object.fromEntries(GAMES.filter((x) => x.windowId === "W2").map((x) => [x.id, { team: x.home, mode: "ATS" }])), b1: { team: "Alabama", mode: "ATS" }, b3: { team: "Iowa", mode: "ATS", lock: true }, b4: { team: "Boise State", mode: "SU" }, b2: { team: "Western Kentucky", mode: "ATS" }, b5: { team: "Air Force", mode: "ATS" }, b6: { team: "Notre Dame", mode: "SU" }, b7: { team: "Texas", mode: "ATS" }, b8: { team: "Iowa", mode: "ATS" }, b9: { team: "Boise State", mode: "SU" }, r1: { team: "Oregon", mode: "ATS" } }, tbs: { W1: 51 } } };

// The fantasy final, live: one side mid game, long stat lines, a big player
// on the field, players not started, players done.
const S = (name, slot, nfl, pts, proj, line = "") => ({ name, slot, pos: slot === "FLEX" ? "WR" : slot, nfl, pts, proj, id: 0, line });
const AWAY = [S("Patrickson Mahomeson", "QB", "KC", 14.2, 22.5, "14/21 188 yd · 1 TD"), S("Bijanson Robinsonville", "RB", "ATL", 18.1, 19, "21 car 112 yd · 1 TD · 3 rec 19 yd"), S("Christianson McCaffreyton", "RB", "SF", 0, 18.2), S("Justinian Jeffersonberg", "WR", "MIN", 9.3, 16.4, "5/7 63 yd"), S("Pukaleo Nacuason", "WR", "LAR", 11.6, 15, "7/9 96 yd · 2 rec TD"), S("Travison Kelcemore", "TE", "KC", 6.2, 10.7), S("Jaylenor Waddleton", "FLEX", "MIA", 2, 11), S("Saints D/ST", "D/ST", "SF", 0, 7), S("Harrisonne Butkerfield", "K", "KC", 5, 8, "1/1 FG 47 · 2/2 XP")];
const HOME = [S("Joshualan Allenwood", "QB", "BUF", 21.4, 22, "16/22 201 yd · 2 TD · 4 car 31 yd"), S("Jahmyrion Gibbsworth", "RB", "DET", 0, 20.7), S("Chubarro Hubbardson", "RB", "CAR", 7.5, 12.9, "14 car 55 yd · 2/2 10 yd"), S("JaMarrion Chaseworth", "WR", "CIN", 12.8, 19.6, "6/8 88 yd"), S("CeeDeeon Lambertson", "WR", "DAL", 3.1, 17.1), S("Samuelson LaPortaville", "TE", "DET", 0, 8.6), S("Zaylen Flowersfield", "FLEX", "BAL", 6.1, 11, "4/6 41 yd · 1 car 0 yd"), S("Chargers D/ST", "D/ST", "BUF", 5, 7), S("Tylerson Bassington", "K", "BUF", 3, 8)];
export const NFL_STATES = { KC: "in", ATL: "post", SF: "pre", MIN: "in", LAR: "post", MIA: "in", BUF: "in", DET: "pre", CAR: "post", CIN: "in", DAL: "in", BAL: "post" };
export const NFL_BOARD = { events: Object.entries(NFL_STATES).map(([t, st]) => ({ competitions: [{ status: { type: { state: st, completed: st === "post", detail: st === "in" ? "8:12 - 4th" : "" } }, competitors: [{ homeAway: "home", team: { abbreviation: t }, score: "10" }, { homeAway: "away", team: { abbreviation: `X${t}` }, score: "7" }] }] })) };
const O = ["Dewitt", "Logan", "Curt", "Skills", "Andrew", "Jordan", "Jake", "Nissan", "Robert", "Connie"];
const pl = (id, name, season, avg, pos) => ({ id, name, season, avg, pos, slot: pos, nfl: "KC" });
export const FANTASY = {
  year: 2026, regularSeasonWeeks: 13, weeksPlayed: 15, playoffTeams: 6,
  standings: O.map((o, i) => ({ owner: o, rank: i + 1, wins: 12 - i, losses: 1 + i, ties: 0, pointsFor: 1600 - i * 30, pointsAgainst: 1400 })),
  weekly: [["Skills", 14, 121.9], ["Andrew", 14, 113.7], ["Curt", 14, 125.4], ["Jordan", 14, 109], ["Dewitt", 15, 134.3], ["Skills", 15, 122.1], ["Logan", 15, 122.8], ["Curt", 15, 125.3]].map(([owner, week, points]) => ({ owner, week, points })),
  rosters: { Dewitt: AWAY.map((p, i) => pl(10 + i, p.name, 200, p.proj, p.slot)), Curt: HOME.map((p, i) => pl(30 + i, p.name, 200, p.proj, p.slot)) },
  teams: { Dewitt: { name: "The Extremely Long Team Name Club" }, Curt: { name: "Cinnamon Toast Crunch" }, Logan: { name: "Short" }, Skills: { name: "Another One" } },
  live: { week: 16, matchups: [{ id: 1, away: { owner: "Dewitt", points: 66.4, starters: AWAY }, home: { owner: "Curt", points: 58.9, starters: HOME } }] },
  exportedAt: iso(now), stats: { playoffTeams: 6 },
};

// Live (the admin page): visits with long stat lines, a group, friction.
export function presence() {
  let t = now - 5 * H; const feed = [];
  const add = (n, k, d, gap = 1500) => { t += gap; feed.push({ n, k, d, at: t }); };
  add("Dewitt", "in", "web", 0); add("Dewitt", "scoreboard", "", 300); add("Dewitt", "bb-fold-ap", "open W1", 4000); add("Dewitt", "bb-seen", "allpicks 45", 46000); add("Dewitt", "bb-player", "Curt", 3000); add("Dewitt", "bb-path-run", "Curt|7|W1|", 3000); add("Dewitt", "visit-end", "scoreboard|120|60||9", 30000); add("Dewitt", "out", "", 300);
  t += 3 * H; add("Nissan", "in", "web", 0); add("Nissan", "scoreboard", "", 300); add("Nissan", "bb-seen", "board 10", 11000); add("Nissan", "visit-end", "scoreboard|12|25||0", 100); add("Nissan", "out", "", 300);
  t += 60000; add("Logan", "in", "home", 0); add("Logan", "picks", "", 300); add("Logan", "dead-tap", "a Bowl Blitz pick control (.bbm-t)", 5000); add("Logan", "bb-pick", "x", 3000); add("Logan", "bb-lock", "x", 2000); add("Logan", "visit-end", "picks|40|80||7", 5000); add("Logan", "out", "", 300);
  return { names: ["Dewitt", "Curt", "Nissan", "Logan", "Jake"], seen: {}, games: {}, people: {}, feed: feed.slice().reverse() };
}
