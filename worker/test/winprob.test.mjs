import { test } from "node:test";
import assert from "node:assert/strict";
import { simulate, marginDist, marketLine, seeded, playoffRatings, MARGIN_SD, DEFAULT_CONFIG } from "../src/bowlblitz.js";

// A tiny league: games with teams, a config with no bracket.
const G = (id, w, fav, dog, line, extra = {}) => ({ id, windowId: w, round: "BOWL", name: id, kickoff: extra.kickoff || "2026-12-20T20:00:00Z", home: fav, away: dog, favorite: fav, spread: line, frozenSpread: line, status: "SCHEDULED", awayScore: null, homeScore: null, ...extra });
const cfg = { ...DEFAULT_CONFIG, windows: [{ id: "W1", name: "W1" }, { id: "W2", name: "W2" }], titleTicket: { ...DEFAULT_CONFIG.titleTicket, bracket: [] }, tiebreakerGameId: "none" };
// Just after the default kickoff: picks on these games are public (the engine
// never reads a pick in a window that has not locked).
const NOW = Date.parse("2026-12-20T20:05:00Z");
const Phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };

test("win%: one game left, opposite spread picks: chance is the cover probability", () => {
  const games = [G("a", "W1", "A", "B", 7)];
  const entries = { X: { picks: { a: { team: "A", mode: "ATS" } } }, Y: { picks: { a: { team: "B", mode: "ATS" } } } };
  const r = simulate(entries, games, cfg, NOW, 6000, seeded(7));
  // Market at the frozen line: a cover is a coin flip, the rest is a tie split.
  assert.ok(Math.abs(r.win.X - 50) < 3, JSON.stringify(r.win));
});

test("win%: the market line moves the odds, the frozen line still scores", () => {
  // Frozen at A -7, the market now says A by 3: A covering 7 is much less likely.
  const g = G("a", "W1", "A", "B", 7, { mktFav: "A", mktSpread: 3 });
  assert.equal(marketLine(g), 3);
  const entries = { X: { picks: { a: { team: "A", mode: "ATS" } } }, Y: { picks: { a: { team: "B", mode: "ATS" } } } };
  const r = simulate(entries, [g], cfg, NOW, 6000, seeded(7));
  const want = 100 * (1 - Phi((7 - 3) / MARGIN_SD));
  assert.ok(Math.abs(r.win.X - want) < 3, `${r.win.X} vs ${want.toFixed(1)}`);
  // The market flipped to B: marketLine goes negative from A's side.
  assert.equal(marketLine({ ...g, mktFav: "B", mktSpread: 2 }), -2);
});

test("win%: live, up 21 with two minutes left is all but certain", () => {
  const g = G("a", "W1", "A", "B", 3, { status: "LIVE", homeScore: 35, awayScore: 14, clock: "2:00 - 4th" });
  const d = marginDist(g);
  assert.ok(d.sd < 5 && d.mu > 21, JSON.stringify(d));
  const entries = { X: { picks: { a: { team: "A", mode: "SU" } } }, Y: { picks: { a: { team: "B", mode: "SU" } } } };
  const r = simulate(entries, [g], cfg, NOW, 3000, seeded(3));
  assert.ok(r.win.X > 99, JSON.stringify(r.win));
});

test("win%: picks not made yet count (a 2-point lead before an open window is not a lock)", () => {
  const games = [G("a", "W1", "A", "B", 3, { status: "FINAL", homeScore: 30, awayScore: 20 })];
  for (let i = 0; i < 10; i++) games.push(G(`w2_${i}`, "W2", `F${i}`, `D${i}`, 6.5, { kickoff: "2026-12-31T20:00:00Z" }));
  const entries = { X: { picks: { a: { team: "A", mode: "ATS" } } }, Y: { picks: { a: { team: "B", mode: "ATS" } } }, Z: { picks: { a: { team: "B", mode: "ATS" } } } };
  const r = simulate(entries, games, cfg, NOW, 4000, seeded(11));
  // Before: unpicked W2 games scored 0 for everyone, so X stayed at 100%.
  assert.ok(r.win.X < 80 && r.win.X > 34, JSON.stringify(r.win));
  assert.ok(r.win.Y > 5 && r.win.Z > 5, JSON.stringify(r.win));
});

test("win%: same inputs and seed give the same chances (no jitter)", () => {
  const games = [G("a", "W1", "A", "B", 7), G("b", "W1", "C", "D", 2.5)];
  const entries = { X: { picks: { a: { team: "A", mode: "ATS" }, b: { team: "C", mode: "SU" } } }, Y: { picks: { a: { team: "B", mode: "ATS" }, b: { team: "D", mode: "SU" } } } };
  assert.deepEqual(simulate(entries, games, cfg, NOW, 1500, seeded(5)).win, simulate(entries, games, cfg, NOW, 1500, seeded(5)).win);
});

test("win%: a tie on points goes to the closer title-game guess, not a split", () => {
  const nc = { id: "nc", windowId: "W1", round: "NC", name: "NC", kickoff: "2026-12-20T20:00:00Z", home: "A", away: "B", favorite: "A", spread: 0.5, frozenSpread: 0.5, status: "SCHEDULED", awayScore: null, homeScore: null };
  const c2 = { ...cfg, tiebreakerGameId: "nc" };
  // Same picks, so always tied on points; X guesses the typical total, Y far off.
  const p = { nc: { team: "A", mode: "SU" } };
  const r = simulate({ X: { picks: p, tiebreaker: 52 }, Y: { picks: p, tiebreaker: 90 } }, [nc], c2, NOW, 3000, seeded(9));
  assert.ok(r.win.X > 90, JSON.stringify(r.win));
});

test("playoff ratings: better seeds rate higher; the seed curve stays in range", () => {
  const br = ["S1","S2","S3","S4","S5","S6","S7","S8","S9","S10","S11","S12"].map((t, i) => ({ team: t, seed: i + 1 }));
  const r1 = [[8, 9, 3.5], [5, 12, 13.5], [7, 10, 7], [6, 11, 9.5]].map(([h, a, l], i) => ({ id: `r${i}`, round: "R1", home: `S${h}`, away: `S${a}`, favorite: `S${h}`, spread: l, frozenSpread: l }));
  const { k, rating } = playoffRatings(r1, br);
  assert.ok(k >= 0.3 && k <= 2, String(k));
  assert.ok(rating.get("S1") > rating.get("S4") && rating.get("S4") > rating.get("S12"));
});

import { bracketStandings } from "../src/bowlblitz.js";
test("bracket standings: points, the most still possible, knocked-out picks", () => {
  const cfg2 = { ...DEFAULT_CONFIG, titleTicket: { ...DEFAULT_CONFIG.titleTicket, finalistPts: 5, championPts: 10, perfectPts: 20 } };
  const games = [
    { id: "r1", round: "R1", home: "A", away: "B", status: "FINAL", homeScore: 10, awayScore: 20 }, // B beats A
    { id: "nc", round: "NC", home: "", away: "", status: "SCHEDULED" },
  ];
  const rows = bracketStandings({
    X: { ticket: { finalistA: "A", finalistB: "C", champion: "A" } },   // champion and a finalist out
    Y: { ticket: { finalistA: "B", finalistB: "C", champion: "B" } },   // all alive
    Z: {},                                                               // no bracket
  }, games, cfg2);
  const by = Object.fromEntries(rows.map((r) => [r.manager, r]));
  assert.equal(by.Y.max, 5 + 5 + 10);
  assert.equal(by.X.max, 5);
  assert.equal(by.X.champOut, true);
  assert.deepEqual(by.X.finalistsOut, ["A"]);
  assert.equal(by.Z.ticket, null);
  assert.equal(rows[0].manager, "Y");
  assert.equal(by.Y.perfect, null); // no full path picked
  const P = bracketStandings({ W: { ticket: { finalistA: "B", finalistB: "C", champion: "B", path: { g1: "B", g2: "A" } } } }, [{ id: "r1", round: "R1", home: "A", away: "B", status: "FINAL", homeScore: 10, awayScore: 20 }], cfg2)[0].path;
  assert.deepEqual(P, { g1: { team: "B", fate: "hit" }, g2: { team: "A", fate: "miss" } });

});

test("path to win: the whole contest, in time order, from one real winning run", async () => {
  const { entries, games, cfg: c } = await import("./fixtures-path.mjs");
  const r = simulate(entries, games, c, Date.parse("2026-12-20T21:00:00Z"), 1500, seeded(42));
  for (const [m, P] of Object.entries(r.paths)) {
    if (!P) continue;
    // Its story run has them first.
    assert.equal(Math.max(...Object.values(P.final)), P.final[m], m);
    // Bracket winners fit together: a semifinal winner won its quarterfinal.
    const v = Object.fromEntries(P.steps.filter((s) => s.t === "slot").map((s) => [s.k, s.v]));
    if (v.s1 && v.q1 && v.q2) assert.ok([v.q1, v.q2].includes(v.s1), JSON.stringify(v));
    if (v.f && v.s1 && v.s2) assert.ok([v.s1, v.s2].includes(v.f), JSON.stringify(v));
    // Every kind of step is there: public games, hidden windows, the bracket.
    assert.deepEqual([...new Set(P.steps.map((s) => s.t))].sort(), ["game", "slot", "win"]);
    // A needed window's points meet the floor.
    for (const s of P.steps) if (s.t === "win" && s.need) assert.ok(s.v >= s.min);
    assert.ok(P.steps.some((s) => s.need), m);
  }
  // Hidden W2 picks never show as game steps (W2 has not locked).
  assert.ok(Object.values(r.paths).every((P) => !P || P.steps.every((s) => s.t !== "game" || !["c1", "c2"].includes(s.id))));
});
