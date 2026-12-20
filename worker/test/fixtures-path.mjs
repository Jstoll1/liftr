// A Dec 20 league for Path to win tests: R1 played, W1 bowls left, W2 open, QF on.
import { simulate, DEFAULT_CONFIG, DEFAULT_GAMES, } from "../src/bowlblitz.js";
const T = ["IND","OSU","UGA","TEX","ORE","ND","PSU","BAMA","MIA","OLE","CLEM","SMU"]; // seeds 1..12
const bracket = T.map((t, i) => ({ seed: i + 1, team: t, id: String(100 + i), abbr: t }));
const BK = { g1: [8, 9], g2: [5, 12], g3: [7, 10], g4: [6, 11] };
const games = DEFAULT_GAMES.map((g) => ({ ...g, status: "SCHEDULED" }));
const r1 = games.filter((g) => g.round === "R1");
Object.values(BK).forEach(([h, a], i) => Object.assign(r1[i], { home: T[h - 1], away: T[a - 1], favorite: T[h - 1], spread: 4.5, frozenSpread: 4.5, status: "FINAL", homeScore: 28, awayScore: i === 1 ? 31 : 20 }));
// QF: seeds 1-4 at home vs R1 winners
const w = r1.map((g) => (g.homeScore > g.awayScore ? g.home : g.away)), qf = games.filter((g) => g.round === "QF");
[[1, 0], [4, 1], [2, 2], [3, 3]].forEach(([s, j], i) => Object.assign(qf[i], { home: T[s - 1], away: w[j], favorite: T[s - 1], spread: 6.5, frozenSpread: 6.5 }));
const bowl = (id, w, k, line) => ({ id, windowId: w, round: "BOWL", name: id, kickoff: k, home: id + "H", away: id + "A", favorite: id + "H", spread: line, frozenSpread: line, status: "SCHEDULED" });
games.push(bowl("b1", "W1", "2026-12-20T20:00:00Z", 3.5), bowl("b2", "W1", "2026-12-23T20:00:00Z", 7), bowl("b3", "W1", "2026-12-26T20:00:00Z", 2.5));
games.push({ ...bowl("b0", "W1", "2026-12-17T20:00:00Z", 3), status: "FINAL", homeScore: 24, awayScore: 20 });
games.push(bowl("c1", "W2", "2026-12-27T20:00:00Z", 4), bowl("c2", "W2", "2026-12-29T20:00:00Z", 10));
const cfg = { ...DEFAULT_CONFIG, titleTicket: { ...DEFAULT_CONFIG.titleTicket, bracket, locksAt: "2026-12-18T00:00:00Z" } };
const P = (t, m = "SU", lock) => ({ team: t, mode: m, ...(lock ? { lock: true } : {}) });
const tk = (champ, fa, fb, path) => ({ ticket: { champion: champ, finalistA: fa, finalistB: fb, path } });
const pathOf = (q, s1, s2, f) => ({ g1: "BAMA", g2: "SMU", g3: "PSU", g4: "ND", q1: q[0], q2: q[1], q3: q[2], q4: q[3], s1, s2, f });
const mk = (seed, b0, champ, fa, fb, q) => ({ picks: { b0: P(b0), b1: P(seed % 2 ? "b1H" : "b1A", "ATS", seed === 1), b2: P(seed % 3 ? "b2H" : "b2A"), b3: P("b3A") , ...(seed % 2 ? { c1: P("c1H", "ATS") } : {}) }, ...tk(champ, fa, fb, pathOf(q, fa, fb, champ)) });
export const entries = {
  Jake: mk(1, "b0H", "OSU", "IND", "OSU", ["IND", "TEX", "OSU", "UGA"]),
  Curt: mk(2, "b0H", "IND", "IND", "UGA", ["IND", "TEX", "OSU", "UGA"]),
  Logan: mk(3, "b0A", "UGA", "TEX", "UGA", ["IND", "TEX", "OSU", "UGA"]),
  Connie: mk(4, "b0H", "TEX", "TEX", "OSU", ["BAMA", "TEX", "OSU", "UGA"]),
  Nissan: mk(5, "b0A", "OSU", "IND", "OSU", ["IND", "SMU", "OSU", "ND"]),
  Dewitt: mk(6, "b0H", "IND", "IND", "OSU", ["IND", "TEX", "OSU", "UGA"]),
  Andrew: mk(7, "b0H", "UGA", "IND", "UGA", ["IND", "TEX", "PSU", "UGA"]),
};
export { games, cfg };
