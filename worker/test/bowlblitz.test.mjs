import { test } from "node:test";
import assert from "node:assert/strict";
import { whatIfPick, playerCard, whatIf, parseEspnPost, buildGames, bracketFrom, halvesOf, scorePick, checkPicks, checkTicket, scoreTicket, ticketOf, standings, payoutsFor, payoutTotal, picksForGame, effectivePick, DEFAULT_CONFIG, DEFAULT_GAMES, marginDist, fracLeft } from "../src/bowlblitz.js";

// Favorite FAV (home) by 7.5; scores set per test.
const game = (round, fav, dog, line = 7.5, extra = {}) => ({ id: "G", windowId: "W1", round, name: "Test", kickoff: "2026-12-19T17:00:00Z", home: "FAV", away: "DOG", favorite: "FAV", spread: line, frozenSpread: line, status: "FINAL", homeScore: fav, awayScore: dog, ...extra });
const FAV_ML = { team: "FAV", mode: "SU" }, DOG_ML = { team: "DOG", mode: "SU" }, ATS_FAV = { team: "FAV", mode: "ATS" }, ATS_DOG = { team: "DOG", mode: "ATS" };
const cfg = { ...DEFAULT_CONFIG, titleTicket: { ...DEFAULT_CONFIG.titleTicket, halves: { A: ["UGA", "OSU"], B: ["TEX", "ORE"] }, seeds: ["UGA", "TEX"] } };

test("FAV_ML: 1 at x1, 3 at x3, 0 wrong", () => {
  assert.equal(scorePick(FAV_ML, game("BOWL", 30, 20)), 1);
  assert.equal(scorePick(FAV_ML, game("NC", 30, 20)), 3);
  assert.equal(scorePick(FAV_ML, game("BOWL", 20, 30)), 0);
});
test("DOG_ML right at x2 = 6", () => assert.equal(scorePick(DOG_ML, game("QF", 20, 24)), 6));
test("ATS: 2 x mult; push 0; locked push 0", () => {
  assert.equal(scorePick(ATS_FAV, game("BOWL", 30, 20)), 2);
  assert.equal(scorePick(ATS_DOG, game("SF", 27, 20)), 4);
  assert.equal(scorePick(ATS_FAV, game("BOWL", 27, 20, 7)), 0);
  assert.equal(scorePick({ ...ATS_FAV, lock: true }, game("BOWL", 27, 20, 7)), 0);
});
test("Lock: hit = 2 x mult + 3, miss = -3 (flat, never times the round)", () => {
  assert.equal(scorePick({ ...ATS_FAV, lock: true }, game("BOWL", 30, 20)), 5);
  // The lock is a flat +3 / −3, never times the round (Jake, Dec 21).
  assert.equal(scorePick({ ...ATS_FAV, lock: true }, game("NC", 30, 20)), 9);
  assert.equal(scorePick({ ...ATS_FAV, lock: true }, game("QF", 30, 20)), 7);
  assert.equal(scorePick({ ...ATS_FAV, lock: true }, game("QF", 20, 30)), -3);
});
test("Void scores 0, locks included", () => assert.equal(scorePick({ ...ATS_FAV, lock: true }, game("BOWL", 20, 30, 7.5, { status: "VOID" })), 0));
test("Live points on a tied game: a spread pick counts (a lock not covering is −3), a winner pick waits", () => {
  const g = { ...game("BOWL", 7, 7), liveTie: true, favorite: "H", spread: 5.5 };
  assert.equal(scorePick({ team: "H", mode: "ATS", lock: true }, g), -3);
  assert.equal(scorePick({ team: "A", mode: "ATS" }, g), 2);
  assert.equal(scorePick({ team: "H", mode: "SU" }, g), 0);
});
test("Tied final never scores", () => assert.equal(scorePick(FAV_ML, game("BOWL", 20, 20)), 0));

const g2 = (id, windowId, kickoff) => ({ id, windowId, round: "BOWL", name: id, kickoff, home: "H", away: "A", favorite: "H", spread: 3.5, status: "SCHEDULED" });
const slate = [g2("a", "W1", "2026-12-19T17:00:00Z"), g2("b", "W1", "2026-12-20T17:00:00Z"), g2("c", "W2", "2026-12-28T17:00:00Z")];
const before = Date.parse("2026-12-10T00:00:00Z");

test("Second lock in a window is rejected; lock on SU rejected", () => {
  assert.match(checkPicks({ a: { team: "H", mode: "ATS", lock: true }, b: { team: "A", mode: "ATS", lock: true } }, {}, slate, cfg, before).error, /One lock/);
  assert.match(checkPicks({ a: { team: "H", mode: "SU", lock: true } }, {}, slate, cfg, before).error, /ATS/);
  assert.ok(checkPicks({ a: { team: "H", mode: "ATS", lock: true } }, {}, slate, cfg, before).picks);
});
test("A window locks at its first kickoff: even its later games can't change; other windows stay open", () => {
  const after = Date.parse("2026-12-19T17:00:01Z");
  assert.match(checkPicks({ a: { team: "A", mode: "SU" } }, {}, slate, cfg, after).error, /locked/);
  assert.match(checkPicks({ b: { team: "A", mode: "SU" } }, { b: { team: "H", mode: "ATS" } }, slate, cfg, after).error, /locked/);
  const r = checkPicks({ b: { team: "A", mode: "SU" } }, { b: { team: "H", mode: "ATS" } }, slate, cfg, Date.parse("2026-12-19T16:59:00Z"));
  assert.equal(r.picks.b.team, "A");
});
test("Late pass (Curt, Dec 28): reopens its whole window, started games included", () => {
  const after = Date.parse("2026-12-19T17:00:01Z");
  // b is still to come: pick, change and lock it with the pass; without one it stays locked.
  assert.equal(checkPicks({ b: { team: "A", mode: "ATS", lock: true } }, {}, slate, cfg, after, "W1").picks.b.lock, true);
  assert.match(checkPicks({ b: { team: "A", mode: "SU" } }, {}, slate, cfg, after).error, /locked/);
  // a kicked off: the pass still opens it (Jake's call: every game).
  assert.equal(checkPicks({ a: { team: "A", mode: "SU" } }, {}, slate, cfg, after, "W1").picks.a.team, "A");
  // A pass for another window opens nothing here.
  assert.match(checkPicks({ b: { team: "A", mode: "SU" } }, {}, slate, cfg, after, "W2").error, /locked/);
  // Still one lock a window, counting one on a started game.
  assert.match(checkPicks({ b: { team: "A", mode: "ATS", lock: true } }, { a: { team: "H", mode: "ATS", lock: true } }, slate, cfg, after, "W1").error, /One lock/);
});
test("The bracket locks at the first playoff game; bowls before it don't lock it", async () => {
  const { firstKickoff } = await import("../src/bowlblitz.js");
  const mix = [{ id: "bw", round: "BOWL", kickoff: "2026-12-16T22:00:00Z" }, { id: "r1", round: "R1", kickoff: "2026-12-19T01:00:00Z" }, { id: "qf", round: "QF", kickoff: "2026-12-31T17:00:00Z" }];
  assert.equal(firstKickoff(mix, "x"), "2026-12-19T01:00:00.000Z");
  assert.equal(firstKickoff(mix.slice(0, 1), "x"), "x");
  assert.equal(firstKickoff([], "x"), "x");
});
test("Window not open yet: rejected", () => assert.match(checkPicks({ c: { team: "H", mode: "SU" } }, {}, slate, cfg, before).error, /not open/));
test("No pick, no points: there is no AUTO pick", () => {
  const g = game("QF", 30, 20);
  const p = effectivePick({}, g, Date.parse("2026-12-20T00:00:00Z"));
  assert.equal(p, null);
  assert.equal(scorePick(p, g), 0);
  assert.equal(effectivePick({}, g, Date.parse("2026-12-01T00:00:00Z")), null);
});

const ncGame = (home, away, hs, as, status = "FINAL") => ({ id: "NC", windowId: "W4", round: "NC", name: "NC", kickoff: "2027-01-26T00:30:00Z", home, away, favorite: home, spread: 3.5, frozenSpread: 3.5, status, homeScore: hs, awayScore: as });
test("Bracket: 5 per finalist, 10 for the champ, +20 only for all 11 right (40)", () => {
  const nc = [ncGame("UGA", "TEX", 30, 20)];
  assert.equal(scoreTicket({ finalistA: "UGA", finalistB: "TEX", champion: "UGA" }, nc, cfg).pts, 20); // matchup and winner, no path: no bonus
  assert.equal(scoreTicket({ finalistA: "UGA", finalistB: "TEX", champion: "TEX" }, nc, cfg).pts, 10);
  assert.equal(scoreTicket({ finalistA: "UGA", finalistB: "OSU", champion: "UGA" }, nc, cfg).pts, 15);
  assert.equal(scoreTicket({ finalistA: "OSU", finalistB: "TEX", champion: "OSU" }, nc, cfg).pts, 5);
  assert.equal(scoreTicket({ finalistA: "OSU", finalistB: "ORE", champion: "OSU" }, nc, cfg).pts, 0);
  // A perfect 11-game path: every round won by the team picked.
  const W = (id, rd, w, l) => ({ id, round: rd, windowId: "W1", home: w, away: l, status: "FINAL", homeScore: 30, awayScore: 20, kickoff: "2026-12-20T00:00:00Z" });
  const path = { g1: "T8", g2: "T5", g3: "T7", g4: "T6", q1: "UGA", q2: "T5", q3: "TEX", q4: "T6", s1: "UGA", s2: "TEX", f: "UGA" };
  const gs = [W("a", "R1", "T8", "T9"), W("b", "R1", "T5", "T12"), W("c", "R1", "T7", "T10"), W("d", "R1", "T6", "T11"), W("e", "QF", "UGA", "T8"), W("f", "QF", "T5", "T4"), W("g", "QF", "TEX", "T7"), W("h", "QF", "T6", "T3"), W("i", "SF", "UGA", "T5"), W("j", "SF", "TEX", "T6"), { ...ncGame("UGA", "TEX", 30, 20) }];
  assert.equal(scoreTicket({ finalistA: "UGA", finalistB: "TEX", champion: "UGA", path }, gs, cfg).pts, 40);
  assert.equal(scoreTicket({ finalistA: "UGA", finalistB: "TEX", champion: "UGA", path: { ...path, g1: "T9" } }, gs, cfg).pts, 20);
  assert.equal(scoreTicket({ finalistA: "UGA", finalistB: "TEX", champion: "UGA" }, [ncGame("UGA", "TEX", null, null, "SCHEDULED")], cfg).left, 10);
});
test("Title Ticket checks: same half rejected, champion must be a finalist, late rejected", () => {
  const t0 = Date.parse("2026-12-10T00:00:00Z");
  assert.match(checkTicket({ finalistA: "UGA", finalistB: "OSU", champion: "UGA", confirmed: true }, cfg, t0).error, /each half/);
  assert.match(checkTicket({ finalistA: "UGA", finalistB: "TEX", champion: "ORE", confirmed: true }, cfg, t0).error, /champion/);
  assert.match(checkTicket({ finalistA: "UGA", finalistB: "TEX", champion: "UGA" }, cfg, Date.parse("2026-12-19T02:00:00Z")).error, /locked/);
  // Autosave mid-edit: a stale champion never blocks the save (Curt, Dec 14).
  const mid = checkTicket({ finalistA: "UGA", finalistB: "TEX", champion: "ORE", path: { s1: "UGA", s2: "TEX", f: "ORE" } }, cfg, t0);
  assert.ok(mid.ticket && !mid.error); assert.equal(mid.ticket.path.f, undefined);
});
test("A missed bracket scores zero (no default)", () => {
  assert.equal(ticketOf({}, cfg), null);
  assert.deepEqual(scoreTicket(null, [ncGame("UGA", "TEX", 30, 20)], cfg), { pts: 0, left: 0 });
});

test("Standings: overall includes the ticket, windows don't; tiebreak by title total then CFP picks", () => {
  const nc = ncGame("UGA", "TEX", 30, 20);
  const g = { ...game("R1", 30, 20), id: "R" };
  const entries = {
    Jake: { picks: { R: FAV_ML }, ticket: { finalistA: "UGA", finalistB: "TEX", champion: "UGA" }, tiebreaker: 51 },
    Curt: { picks: { R: FAV_ML }, ticket: { finalistA: "UGA", finalistB: "TEX", champion: "UGA" }, tiebreaker: 40 },
  };
  const s = standings(entries, [g, nc], cfg, Date.parse("2027-02-01T00:00:00Z"));
  assert.equal(s.rows[0].manager, "Jake"); // 51 is 1 off 50
  assert.equal(s.rows[0].windows.W1, 1);
  assert.equal(s.rows[0].ticket, 20);
  assert.equal(s.rows[0].overall, 1 + 20); // no NC pick: no points
});
test("Payouts sum to 1400 (7 entries) and a full tie splits whole dollars", () => {
  assert.equal(payoutTotal(DEFAULT_CONFIG), 1400);
  const rows = [{ manager: "A", overall: 10, tbDiff: 1, correctCfp: 2 }, { manager: "B", overall: 10, tbDiff: 1, correctCfp: 2 }, { manager: "C", overall: 5, tbDiff: 1, correctCfp: 2 }];
  assert.deepEqual(payoutsFor(rows, DEFAULT_CONFIG), { A: 500, B: 500, C: 200 });
});
test("Others' picks hidden before kickoff", () => {
  const g = g2("a", "W1", "2026-12-19T17:00:00Z");
  assert.equal(picksForGame({ Jake: { picks: { a: FAV_ML } } }, g, before), null);
  assert.ok(picksForGame({ Jake: { picks: { a: FAV_ML } } }, g, Date.parse("2026-12-19T18:00:00Z")).Jake);
  // Once the window has locked, a later game in it is public too (nobody can change it).
  const w = [{ ...g, id: "a", windowId: "W1", kickoff: "2026-12-19T17:00:00Z" }, { ...g, id: "b", windowId: "W1", kickoff: "2026-12-22T17:00:00Z" }];
  assert.equal(picksForGame({ Jake: { picks: { b: FAV_ML } } }, w[1], Date.parse("2026-12-19T16:00:00Z"), w), null);
  assert.ok(picksForGame({ Jake: { picks: { b: FAV_ML } } }, w[1], Date.parse("2026-12-19T18:00:00Z"), w).Jake);
});
// 149 since Dec 21 (was 151): a flat lock adds 2 over the underdog on a ×1 game in W1 and W2 (it added 4 on a ×2 quarterfinal).
test("Max score with perfect picks and every lock = 149 (16 bowls, 11 CFP, locks in W1/W2 only, ticket)", () => {
  const bowls = [...Array(4)].map((_, i) => ({ ...g2(`w1b${i}`, "W1", "2026-12-19T17:00:00Z"), round: "BOWL" })).concat([...Array(12)].map((_, i) => ({ ...g2(`w2b${i}`, "W2", "2026-12-28T17:00:00Z"), round: "BOWL" })));
  const games = [...bowls, ...DEFAULT_GAMES.map((g) => (g.round === "NC" ? g : { ...g, home: "H", away: "A", favorite: "H" }))];
  const s = standings({ Jake: {} }, games, cfg, before);
  assert.equal(s.rows[0].maxRemaining, 149);
});
test("Bracket halves: 1/4/5/8/9/12 vs 2/3/6/7/10/11", () => {
  const bracket = Array.from({ length: 12 }, (_, i) => ({ seed: i + 1, team: `T${i + 1}` }));
  const h = halvesOf({ bracket });
  assert.deepEqual(h.A, ["T1", "T8", "T9", "T4", "T5", "T12"]);
  assert.deepEqual(h.B, ["T2", "T7", "T10", "T3", "T6", "T11"]);
  const c = { ...DEFAULT_CONFIG, titleTicket: { ...DEFAULT_CONFIG.titleTicket, bracket } };
  assert.match(checkTicket({ finalistA: "T1", finalistB: "T4", champion: "T1", confirmed: true }, c, Date.parse("2026-12-10T00:00:00Z")).error, /each half/);
  assert.ok(checkTicket({ finalistA: "T5", finalistB: "T11", champion: "T11" }, c, Date.parse("2026-12-10T00:00:00Z")).ticket);
});

const ev = (id, head, date, home, away, extra = {}) => ({ id, date, name: `${away[0]} at ${home[0]}`, competitions: [{ notes: [{ headline: head }], status: { type: { state: "pre", completed: false } }, odds: extra.odds ? [{ details: extra.odds }] : [], broadcasts: [{ names: ["ESPN"] }],
  competitors: [{ homeAway: "home", team: { id: home[1], location: home[0], abbreviation: home[2] }, seed: home[3] }, { homeAway: "away", team: { id: away[1], location: away[0], abbreviation: away[2] }, seed: away[3] }] }] });
test("ESPN postseason: CFP slots by round and kickoff, bowls chosen by id, bracket from seeds", () => {
  const j = { events: [
    ev("1", "College Football Playoff First Round", "2026-12-19T01:00Z", ["Oregon", "2483", "ORE", 5], ["James Madison", "256", "JMU", 12], { odds: "ORE -20.5" }),
    ev("2", "College Football Playoff First Round", "2026-12-19T17:00Z", ["Ole Miss", "145", "MISS", 6], ["Tulane", "2655", "TULN", 11]),
    ev("3", "College Football Playoff First Round", "2026-12-19T20:30Z", ["Texas A&M", "245", "TA&M", 7], ["Miami", "2390", "MIA", 10]),
    ev("4", "College Football Playoff First Round", "2026-12-20T00:30Z", ["Oklahoma", "201", "OU", 8], ["Alabama", "333", "ALA", 9]),
    ev("5", "College Football Playoff Quarterfinal at the Fiesta Bowl", "2026-12-31T00:30Z", ["Indiana", "84", "IU", 1], ["TBD", "-1", "TBD", null]),
    ev("6", "College Football Playoff Quarterfinal at the Rose Bowl", "2027-01-01T17:00Z", ["Ohio State", "194", "OSU", 2], ["TBD", "-1", "TBD", null]),
    ev("7", "College Football Playoff Quarterfinal at the Peach Bowl", "2027-01-01T21:00Z", ["Georgia", "61", "UGA", 3], ["TBD", "-1", "TBD", null]),
    ev("8", "College Football Playoff Quarterfinal at the Cotton Bowl", "2027-01-02T01:00Z", ["Texas Tech", "2641", "TTU", 4], ["TBD", "-1", "TBD", null]),
    ev("9", "Gasparilla Bowl", "2026-12-19T20:30Z", ["Florida", "57", "FLA"], ["Tulane", "2655", "TULN"], { odds: "FLA -6.5" }),
    ev("10", "Duke's Mayo Bowl", "2027-01-02T20:00Z", ["NC State", "152", "NCST"], ["Iowa", "2294", "IOWA"]),
  ] };
  const espn = parseEspnPost(j);
  assert.equal(espn[0].round, "R1"); assert.equal(espn[0].favorite, "Oregon"); assert.equal(espn[0].spread, 20.5);
  assert.equal(espn[4].away, ""); // TBD
  const cfg = { ...DEFAULT_CONFIG, bowls: ["9", "10"] };
  const games = buildGames(espn, [], cfg, Date.parse("2026-12-10T00:00:00Z"));
  assert.equal(games.find((g) => g.id === "R1a").home, "Oregon");
  assert.equal(games.find((g) => g.id === "QFa").home, "Indiana");
  assert.equal(games.find((g) => g.id === "B9").windowId, "W1");
  assert.equal(games.find((g) => g.id === "B10").windowId, "W2");
  assert.equal(games.find((g) => g.id === "NC").home, ""); // not on ESPN yet: the slot stays TBD
  const br = bracketFrom(espn);
  assert.equal(br.length, 12); assert.equal(br[0].team, "Indiana"); assert.equal(br[11].team, "James Madison");
  // Lines freeze 24h before the window's first kickoff and never move after.
  const later = buildGames(espn, games, cfg, Date.parse("2026-12-18T02:00:00Z"));
  assert.equal(later.find((g) => g.id === "R1a").frozenSpread, 20.5);
  const moved = parseEspnPost({ events: [ev("1", "College Football Playoff First Round", "2026-12-19T01:00Z", ["Oregon", "2483", "ORE", 5], ["James Madison", "256", "JMU", 12], { odds: "ORE -17" })] });
  assert.equal(buildGames(moved, later, cfg, Date.parse("2026-12-18T03:00:00Z")).find((g) => g.id === "R1a").frozenSpread, 20.5);
});

test("Bracket without ESPN seeds: byes from the quarterfinals by ranking, first-round home teams 5-8", () => {
  const e = (id, head, date, home, away) => ({ id, date, competitions: [{ notes: [{ headline: head }], status: { type: { state: "pre" } }, competitors: [
    { homeAway: "home", team: { id: home[1], location: home[0], abbreviation: home[0].slice(0, 3) }, curatedRank: { current: home[2] } },
    { homeAway: "away", team: { id: away[1], location: away[0], abbreviation: away[0].slice(0, 3) }, curatedRank: { current: away[2] } }] }] });
  const j = { events: [
    e("1", "College Football Playoff First Round", "2026-12-19T01:00Z", ["Oregon", "1", 5], ["JMU", "2", 24]),
    e("2", "College Football Playoff First Round", "2026-12-19T17:00Z", ["Ole Miss", "3", 6], ["Tulane", "4", 20]),
    e("3", "College Football Playoff First Round", "2026-12-19T20:30Z", ["Oklahoma", "7", 8], ["Alabama", "8", 9]),
    e("4", "College Football Playoff First Round", "2026-12-20T00:30Z", ["Texas A&M", "5", 7], ["Miami", "6", 10]),
    e("5", "College Football Playoff Quarterfinal", "2026-12-31T00:30Z", ["Georgia", "9", 3], ["TBD", "-1", 99]),
    e("6", "College Football Playoff Quarterfinal", "2027-01-01T17:00Z", ["Indiana", "10", 1], ["TBD", "-1", 99]),
    e("7", "College Football Playoff Quarterfinal", "2027-01-01T21:00Z", ["Texas Tech", "11", 4], ["TBD", "-1", 99]),
    e("8", "College Football Playoff Quarterfinal", "2027-01-02T01:00Z", ["Ohio State", "12", 2], ["TBD", "-1", 99]),
  ] };
  const br = bracketFrom(parseEspnPost(j));
  assert.deepEqual(br.map((x) => x.team), ["Indiana", "Ohio State", "Georgia", "Texas Tech", "Oregon", "Ole Miss", "Texas A&M", "Oklahoma", "Alabama", "Miami", "Tulane", "JMU"]);
});

test("A half-built bracket autosaves its path; it scores zero until both finalists and a champion are in", () => {
  const r = checkTicket({ path: { g1: "T8" } }, cfg, Date.parse("2026-12-10T00:00:00Z"));
  assert.deepEqual(r.ticket.path, { g1: "T8" });
  assert.equal(ticketOf({ ticket: r.ticket }, cfg), null);
  assert.deepEqual(checkTicket({}, cfg, Date.parse("2026-12-10T00:00:00Z")).ticket.path, {}); // empty saves, no error
});

test("What-if: three games left, every outcome scored; alive flags match a hand count", () => {
  const g = (id, fav = "H") => ({ id, windowId: "W2", round: "BOWL", name: id, kickoff: "2026-12-28T17:00:00Z", home: "H", away: "A", favorite: fav, spread: 3.5, frozenSpread: 3.5, status: "SCHEDULED" });
  const games = [g("a"), g("b"), g("c")];
  const entries = { Jake: { picks: { a: { team: "A", mode: "SU" }, b: { team: "A", mode: "SU" }, c: { team: "A", mode: "SU" } } }, Curt: { picks: { a: { team: "H", mode: "SU" }, b: { team: "H", mode: "SU" }, c: { team: "H", mode: "SU" } } } };
  const w = whatIf(entries, games, cfg, Date.parse("2026-12-27T00:00:00Z"));
  assert.equal(w.scenarios, 27);
  assert.equal(w.players.Jake.canFirst, true); assert.equal(w.players.Curt.canFirst, true);
  assert.equal(whatIf(entries, [...games, g("d"), g("e"), g("f"), g("h")], cfg, 0), null); // 7 left: too many
});

test("Window prizes: $100 to the top W1 score once W1 is all final; ties split", () => {
  const g = (id, w, st) => ({ id, windowId: w, home: "H", away: "A", status: st });
  const rows = [{ manager: "A", overall: 9, windows: { W1: 6 } }, { manager: "B", overall: 8, windows: { W1: 6 } }, { manager: "C", overall: 1, windows: { W1: 1 } }];
  const done = payoutsFor(rows, DEFAULT_CONFIG, [g("x", "W1", "FINAL"), g("y", "W2", "SCHEDULED")]);
  assert.equal(done.A, 700 + 50); assert.equal(done.B, 300 + 50); assert.equal(done.C, 200);
  assert.equal(payoutsFor(rows, DEFAULT_CONFIG, [g("x", "W1", "LIVE")]).A, 700);
});

test("What If (interactive) touches every game whose window has locked; player card shows a locked window, hides an open one", () => {
  const g = (id, k) => ({ id, windowId: "W1", round: "BOWL", name: id, kickoff: k, home: "H", away: "A", favorite: "H", spread: 3.5, frozenSpread: 3.5, status: "SCHEDULED" });
  const games = [g("live", "2026-12-19T17:00:00Z"), g("later", "2026-12-26T17:00:00Z")];
  const entries = { Jake: { picks: { live: { team: "A", mode: "SU" }, later: { team: "A", mode: "SU" } } }, Curt: { picks: { live: { team: "H", mode: "ATS" } } } };
  const now = Date.parse("2026-12-19T18:00:00Z");
  // Same window, locked: both games are open to What If.
  assert.deepEqual(whatIfPick(entries, games, cfg, now, {}).open.map((x) => x.id), ["live", "later"]);
  // A later window still open stays out.
  const w = whatIfPick(entries, [games[0], { ...games[1], windowId: "W2" }], cfg, now, { live: "dog", later: "dog" });
  assert.deepEqual(w.open.map((x) => x.id), ["live"]);
  assert.equal(w.rows.find((r) => r.manager === "Jake").overall, 3); // the later game is not scored
  // Same window, locked at its first kickoff: the later pick is public too.
  assert.deepEqual(playerCard(entries.Jake, games, cfg, now).picks.map((x) => x.id), ["live", "later"]);
  // A later window still open stays hidden.
  const c = playerCard(entries.Jake, [games[0], { ...games[1], windowId: "W2" }], cfg, now);
  assert.deepEqual(c.picks.map((x) => x.id), ["live"]); assert.equal(c.ticket, null); // no bracket: nothing to show, scores zero assert.equal(playerCard(entries.Jake, games, cfg, Date.parse("2026-12-10T00:00:00Z")).ticket, null);
});

test("Default bowl slate: picks Jake's 14 bowls by name, never a CFP game", async () => {
  const { defaultBowls } = await import("../src/bowlblitz.js");
  const ev = [{ espnId: "1", name: "Las Vegas Bowl" }, { espnId: "2", name: "CFP National Championship", round: "NC" }, { espnId: "3", name: "Duke's Mayo Bowl" }, { espnId: "4", name: "Myrtle Beach Bowl" }];
  assert.deepEqual(defaultBowls(ev), ["1", "3"]);
});

test("Locks only in W1 and W2", () => {
  const g = { id: "SF1", windowId: "W3", round: "SF", name: "SF", kickoff: "2027-01-15T00:30:00Z", home: "H", away: "A", favorite: "H", spread: 3, status: "SCHEDULED" };
  assert.match(checkPicks({ SF1: { team: "H", mode: "ATS", lock: true } }, {}, [g], cfg, Date.parse("2027-01-03T00:00:00Z")).error, /W1 and W2/);
  assert.ok(checkPicks({ SF1: { team: "H", mode: "ATS" } }, {}, [g], cfg, Date.parse("2027-01-03T00:00:00Z")).picks);
});

test("Lines freeze as soon as the window is open; later ESPN moves don't change them", async () => {
  const { buildGames } = await import("../src/bowlblitz.js");
  const ev = (spread) => [{ espnId: "9", name: "Las Vegas Bowl", kickoff: "2027-01-01T00:30:00Z", home: "USC", away: "MISS", favorite: "USC", spread, status: "SCHEDULED" }];
  const c = { ...cfg, bowls: ["9"] };
  const shut = buildGames(ev(3), [], c, Date.parse("2026-12-15T00:00:00Z")); // W2 not open
  assert.equal(shut.find((g) => g.id === "B9").frozenSpread, undefined);
  const a = buildGames(ev(3), [], c, Date.parse("2026-12-21T00:00:00Z"));
  assert.equal(a.find((g) => g.id === "B9").frozenSpread, 3);
  const b = buildGames(ev(6.5), a, c, Date.parse("2026-12-22T00:00:00Z"));
  assert.equal(b.find((g) => g.id === "B9").frozenSpread, 3);
});

test("Win chances: sum to 100, the leader with a locked-in edge is favored, a live game gives a swing", async () => {
  const { simulate } = await import("../src/bowlblitz.js");
  let x = 7; const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  const g = (id, k, st = "SCHEDULED") => ({ id, windowId: "W1", round: "BOWL", name: id, kickoff: k, home: "H", away: "A", favorite: "H", spread: 3.5, frozenSpread: 3.5, status: st, homeScore: st === "FINAL" ? 40 : null, awayScore: st === "FINAL" ? 10 : null });
  const games = [g("done", "2026-12-19T17:00:00Z", "FINAL"), g("live", "2026-12-20T17:00:00Z"), g("later", "2026-12-26T17:00:00Z")];
  const entries = { Jake: { picks: { done: { team: "A", mode: "SU" }, live: { team: "A", mode: "SU" } } }, Curt: { picks: { done: { team: "H", mode: "ATS" }, live: { team: "H", mode: "SU" } } }, Logan: {} };
  const s = simulate(entries, games, cfg, Date.parse("2026-12-20T18:00:00Z"), 400, rnd);
  const sum = Object.values(s.win).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 100) < 0.5, `sum ${sum}`);
  assert.ok(s.win.Curt > s.win.Jake);
  assert.ok(s.swing.Jake && s.swing.Jake.id === "live" && s.swing.Jake.ifHit > s.swing.Jake.ifMiss);
  // Per result (Dec 29): each game's results are spread over the runs, and
  // Jake (underdog to win) does best when the underdog wins.
  const br = s.byResult.Jake.live, tot = Object.values(br).reduce((a, [p]) => a + p, 0);
  assert.ok(Math.abs(tot - 100) < 0.5, `results sum ${tot}`);
  assert.ok(br.dw[1] > (br.fc?.[1] ?? 0));
});
test("What If future (Dec 31): forcing a member's picks in a week to hit raises their chance", async () => {
  const { simulate } = await import("../src/bowlblitz.js");
  const mk = (seed) => { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
  const g = (id, w, k) => ({ id, windowId: w, round: "BOWL", name: id, kickoff: k, home: "H" + id, away: "A" + id, favorite: "H" + id, spread: 3.5, frozenSpread: 3.5, status: "SCHEDULED", homeScore: null, awayScore: null });
  const games = [g("a", "W1", "2026-12-19T17:00:00Z"), g("b", "W2", "2026-12-30T17:00:00Z"), g("c", "W2", "2026-12-31T17:00:00Z")];
  const entries = { Jake: { picks: { a: { team: "Ha", mode: "ATS" } } }, Curt: { picks: { a: { team: "Aa", mode: "ATS" } } }, Logan: { picks: { a: { team: "Ha", mode: "SU" } } } };
  const now = Date.parse("2026-12-20T00:00:00Z");
  const base = simulate(entries, games, cfg, now, 600, mk(5)).win.Jake, forced = simulate(entries, games, cfg, now, 600, mk(5), { member: "Jake", windows: ["W2"] }).win.Jake;
  assert.ok(forced > base + 5, `forced ${forced} vs base ${base}`);
});
test("Fill counts show how many games each card has, never which side", async () => {
  const { fillCounts } = await import("../src/bowlblitz.js");
  const games = [{ id: "a", windowId: "W1", home: "H", away: "A" }, { id: "b", windowId: "W1", home: "H", away: "A" }];
  const f = fillCounts({ Jake: { picks: { a: { team: "H", mode: "ATS", lock: true } }, tiebreaker: 50 } }, games, cfg);
  // tb: whether that week's tiebreaker guess is set (W1's here: no; the old
  // single tiebreaker is W4's). Live lists it as still to do.
  assert.deepEqual(f.Jake.windows.W1, { picked: 1, of: 2, lock: true, tb: false });
  assert.equal(fillCounts({ Jake: { tbs: { W1: 44 } } }, games, cfg).Jake.windows.W1.tb, true);
  assert.equal(JSON.stringify(f).includes('"H"'), false);
});

test("Weekly tiebreaker: the window's playoff game with the closest line; it settles a window prize tie", async () => {
  const { tbGameFor, payoutsFor } = await import("../src/bowlblitz.js");
  const R = (id, sp, k) => ({ id, windowId: "W1", round: "R1", home: "H" + id, away: "A" + id, favorite: "H" + id, frozenSpread: sp, kickoff: k, status: "SCHEDULED" });
  const gs = [R("a", 7, "2026-12-19T01:00:00Z"), R("b", 1.5, "2026-12-19T17:00:00Z"), R("c", 20.5, "2026-12-19T20:30:00Z"), { id: "B1", windowId: "W1", round: "BOWL", home: "X", away: "Y", frozenSpread: 0.5, kickoff: "2026-12-23T00:00:00Z" }];
  assert.equal(tbGameFor(gs, "W1").id, "b"); // bowls never, closest playoff line
  const done = gs.map((g) => ({ ...g, status: "FINAL", homeScore: 30, awayScore: 20 }));
  const rows = [{ manager: "Curt", overall: 9, windows: { W1: 5 }, tbW: { W1: 9 } }, { manager: "Jake", overall: 5, windows: { W1: 5 }, tbW: { W1: 3 } }];
  const p = payoutsFor(rows, cfg, done);
  assert.equal(p.Curt, 700); // 1st overall, lost the W1 tiebreaker
  assert.equal(p.Jake, 300 + 100); // 2nd overall + the W1 prize on the tiebreaker
});

test("Who has the ball: ESPN's possession, else the last play (a punt flips it)", async () => {
  const { possFromLastPlay } = await import("../src/bowlblitz.js");
  const st = { state: "in" };
  assert.equal(possFromLastPlay({ type: { text: "Rush" }, end: { team: { id: "333" } } }, "2132", "333", st), "333");
  assert.equal(possFromLastPlay({ type: { text: "Punt" }, team: { id: "2132" } }, "2132", "333", st), "333");
  assert.equal(possFromLastPlay({ type: { text: "Timeout" }, start: { team: { id: "2132" } }, end: { team: { id: "333" } } }, "2132", "333", st), "2132");
  assert.equal(possFromLastPlay(null, "2132", "333", st), null);
});

test("Late lock (when switched on): after the window locks, an ATS pick on a game not started can take the window's first lock; nothing else changes", () => {
  const after = Date.parse("2026-12-19T17:00:01Z");
  const prev = { a: { team: "H", mode: "ATS" }, b: { team: "A", mode: "ATS" } };
  // Off by default: the window lock holds.
  assert.match(checkPicks({ b: { team: "A", mode: "ATS", lock: true } }, prev, slate, cfg, after).error, /locked/);
  const on = { ...cfg, lateLock: true };
  const ok = checkPicks({ b: { team: "A", mode: "ATS", lock: true } }, prev, slate, on, after);
  assert.equal(ok.picks.b.lock, true); assert.equal(ok.picks.b.team, "A");
  assert.match(checkPicks({ b: { team: "H", mode: "ATS", lock: true } }, prev, slate, on, after).error, /locked/); // side change
  assert.match(checkPicks({ a: { team: "H", mode: "ATS", lock: true } }, prev, slate, on, after).error, /locked/); // game a kicked off
  assert.match(checkPicks({ b: { team: "A", mode: "ATS", lock: true } }, { ...prev, a: { team: "H", mode: "ATS", lock: true } }, slate, on, after).error, /locked/); // already has a lock
  assert.match(checkPicks({ b: { team: "A", mode: "SU", lock: true } }, { ...prev, b: { team: "A", mode: "SU" } }, slate, on, after).error, /locked/); // SU pick
});

test("marginDist: the line before kickoff, the live score once on", () => {
  const g = { home: "A", away: "B", favorite: "A", frozenSpread: 13.5, status: "SCHEDULED" };
  assert.deepEqual(marginDist(g), { mu: 13.5, sd: 15.5 });
  assert.equal(fracLeft({ clock: "12:32 - 4th" }).toFixed(3), (12.533 / 60).toFixed(3));
  assert.equal(fracLeft({ clock: "Halftime" }), 0.5);
  assert.equal(fracLeft({ clock: "End of 3rd" }), 0.25);
  // Favorite up 17 with 12:32 left: centered near the lead, much narrower.
  const d = marginDist({ ...g, status: "LIVE", homeScore: 34, awayScore: 17, clock: "12:32 - 4th" });
  assert.ok(d.mu > 17 && d.mu < 21, String(d.mu));
  assert.ok(d.sd < 8, String(d.sd));
});

// Dec 20: W1 still playing, W2 open for picks; W2 locks at its first kickoff.
test("W2: open while W1 plays, locks at its first kickoff, stays locked", async () => {
  const { windowLockAt, isPublic } = await import("../src/bowlblitz.js");
  const g = (id, windowId, kickoff, status = "SCHEDULED") => ({ id, windowId, kickoff, status, home: "H", away: "A", name: id, round: "BOWL" });
  const slate = [g("w1", "W1", "2026-12-20T20:00:00Z", "LIVE"), g("w2a", "W2", "2026-12-27T17:00:00Z"), g("w2b", "W2", "2026-12-30T00:30:00Z")];
  const dec20 = Date.parse("2026-12-20T21:00:00Z"), kick = Date.parse("2026-12-27T17:00:00Z");
  assert.ok(checkPicks({ w2a: { team: "H", mode: "ATS", lock: true } }, {}, slate, cfg, dec20).picks, "W2 picks open on Dec 20");
  assert.match(checkPicks({ w1: { team: "H", mode: "SU" } }, {}, slate, cfg, dec20).error, /locked/, "W1 stays locked");
  assert.equal(isPublic(slate, slate[1], dec20), false, "W2 picks hidden before its lock");
  assert.match(checkPicks({ w2b: { team: "H", mode: "SU" } }, {}, slate, cfg, kick).error, /locked/, "whole W2 locks at its first kickoff");
  assert.equal(isPublic(slate, slate[2], kick), true, "W2 picks public at the lock");
  // ESPN moves the first game's listed time later once it is on: still locked.
  const moved = slate.map((x) => (x.id === "w2a" ? { ...x, status: "LIVE", kickoff: "2026-12-28T17:00:00Z" } : x));
  assert.equal(windowLockAt(moved, "W2"), 0);
  assert.match(checkPicks({ w2b: { team: "H", mode: "SU" } }, {}, moved, cfg, kick + 60e3).error, /locked/);
});
test("a bowl keeps its round when ESPN moves its kickoff across the cutoff", () => {
  const e = { espnId: "9", name: "Holiday Bowl", kickoff: "2026-12-26T20:00:00Z", home: "H", away: "A", status: "SCHEDULED" };
  const c = { ...cfg, bowls: ["9"] }, now = Date.parse("2026-12-20T12:00:00Z");
  const first = buildGames([e], [], c, now).find((x) => x.id === "B9");
  assert.equal(first.windowId, "W1");
  const again = buildGames([{ ...e, kickoff: "2026-12-27T20:00:00Z" }], [first], c, now).find((x) => x.id === "B9");
  assert.equal(again.windowId, "W1");
  assert.equal(again.kickoff, "2026-12-27T20:00:00Z");
});

// Jake, Dec 20: a W2 pick is visible to nobody at all until W2 kicks off.
test("hidden picks: masked from anyone but the owner, and never read by the odds", async () => {
  const { maskEntry, publicEntries, simulate, seeded } = await import("../src/bowlblitz.js");
  const g = (id, windowId, kickoff, status = "SCHEDULED") => ({ id, windowId, kickoff, status, home: "H", away: "A", favorite: "H", spread: 3.5, frozenSpread: 3.5, name: id, round: "BOWL" });
  const games = [g("w1", "W1", "2026-12-19T20:00:00Z", "FINAL"), g("w2", "W2", "2026-12-27T17:00:00Z")];
  games[0].homeScore = 30; games[0].awayScore = 20;
  const c = { ...cfg, titleTicket: { ...cfg.titleTicket, locksAt: "2026-12-18T00:00:00Z" } };
  const e = { picks: { w1: { team: "H", mode: "SU" }, w2: { team: "A", mode: "ATS", lock: true } }, tbs: { W1: 50, W2: 61 }, tiebreaker: 55, ticket: { champion: "X" } };
  const dec20 = Date.parse("2026-12-20T21:00:00Z");
  const m = maskEntry(e, games, c, dec20);
  assert.deepEqual(Object.keys(m.picks), ["w1"]);
  assert.equal(m.tbs.W2, undefined); assert.equal(m.tbs.W1, 50); assert.equal(m.tiebreaker, undefined);
  assert.equal(JSON.stringify(m).includes('"A"'), false);
  // At the W2 kickoff it shows.
  assert.ok(maskEntry(e, games, c, Date.parse("2026-12-27T17:00:00Z")).picks.w2);
  assert.deepEqual(Object.keys(publicEntries({ J: e }, games, dec20).J.picks), ["w1"]);
  // The odds are the same whatever the hidden pick is.
  const ent = (side) => ({ J: { picks: { w1: { team: "H", mode: "SU" }, w2: { team: side, mode: "ATS" } } }, K: { picks: { w1: { team: "A", mode: "SU" } } } });
  assert.deepEqual(simulate(ent("A"), games, c, dec20, 400, seeded(3)).win, simulate(ent("H"), games, c, dec20, 400, seeded(3)).win);
});
