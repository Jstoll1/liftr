import { test } from "node:test";
import assert from "node:assert/strict";
import { pickTitle, wikiPlain, infoboxFrom, sameTeam, teamRecord, cleanGames, bowlInfo, idMap } from "../src/bowlinfo.js";

test("The search picks the bowl's own article", () => {
  const j = { query: { pages: { 1: { index: 1, title: "Nissan Stadium" }, 2: { index: 2, title: "List of Music City Bowl broadcasters" }, 3: { index: 3, title: "Music City Bowl" } } } };
  assert.equal(pickTitle(j), "Music City Bowl");
  assert.equal(pickTitle({}), null);
  // One year's game never stands in for the bowl (Jan 1, the Rose Bowl).
  assert.equal(pickTitle({ query: { pages: { a: { index: 1, title: "2026 Rose Bowl" }, b: { index: 2, title: "Rose Bowl Game" } } } }), "Rose Bowl Game");
  assert.equal(pickTitle({ query: { pages: { a: { index: 1, title: "2025–26 College Football Playoff" }, b: { index: 2, title: "Sugar Bowl" } } } }), "Sugar Bowl");
});
test("Infobox fields come out as plain text", () => {
  const wt = `{{Infobox annual college football game\n| name = Music City Bowl\n| stadium = [[Nissan Stadium]]\n| location = [[Nashville, Tennessee]]\n| operated = 1998–present\n| sponsor = [[TransPerfect]] (2020–present)<ref>x</ref>\n| payout = US$5,600,000 (2019)\n}}\nThe '''Music City Bowl''' is...`;
  assert.deepEqual(infoboxFrom(wt), { stadium: "Nissan Stadium", city: "Nashville, Tennessee", since: "1998", sponsor: "TransPerfect", payout: "US$5,600,000 (2019)" });
  assert.equal(wikiPlain("[[Iowa Hawkeyes football|Iowa]]<br/>'''24'''"), "Iowa, 24");
});
test("Team names match exactly, never a different school", () => {
  assert.ok(sameTeam("Ohio State", "Ohio St"));
  assert.ok(sameTeam("Miami", "Miami (FL)"));
  assert.ok(sameTeam("Ole Miss", "Mississippi"));
  assert.ok(!sameTeam("Texas", "Texas Tech"));
  assert.ok(!sameTeam("Miami", "Miami (OH)"));
  assert.ok(!sameTeam("Iowa", "Iowa State"));
});
test("Each team's record in the bowl, and the results cleaned", () => {
  const g = cleanGames([{ year: 2014, winner: "Notre Dame", loser: "LSU", score: "31-28" }, { year: 2021, winner: "Tennessee", loser: "Purdue", score: "48-45" }, { year: 2022, winner: "Iowa", loser: "Kentucky", score: "21-0" }, { year: 2023, winner: "Maryland", loser: "Auburn", score: "31-13" }, { year: 2024, winner: "TBD", loser: "TBD", score: "" }, { year: 1800, winner: "x", loser: "y", score: "" }], Date.parse("2026-12-24"));
  assert.equal(g.length, 4); assert.equal(g[3].score, "31–13");
  assert.deepEqual(teamRecord(g, "Tennessee"), { team: "Tennessee", w: 1, l: 0, last: 2021, lastWon: true });
  assert.deepEqual(teamRecord(g, "Iowa"), { team: "Iowa", w: 1, l: 0, last: 2022, lastWon: true });
  assert.deepEqual(teamRecord(g, "Texas"), { team: "Texas", w: 0, l: 0, last: null, lastWon: null });
});
test("A cached bowl answers with the last five and both teams' records", async () => {
  const kv = new Map([["bowlinfo:v2:transperfect music city bowl", JSON.stringify({ title: "Music City Bowl", url: "https://en.wikipedia.org/wiki/Music_City_Bowl", stadium: "Nissan Stadium", city: "Nashville, Tennessee", since: "1998", sponsor: "TransPerfect", sponsorAbout: "A translation company.", funFact: "Tennessee has played here the most.", games: cleanGames([2018, 2019, 2020, 2021, 2022, 2023].map((y, i) => ({ year: y, winner: i % 2 ? "Tennessee" : "Iowa", loser: "Kentucky", score: "20-10" }))) })]]);
  const env = { LIFTR_KV: { get: async (k, t) => (kv.has(k) ? (t === "json" ? JSON.parse(kv.get(k)) : kv.get(k)) : null), put: async (k, v) => kv.set(k, v) } };
  const r = await bowlInfo(env, "TransPerfect Music City Bowl", ["Iowa", "Tennessee"]);
  assert.equal(r.last5.length, 5); assert.equal(r.last5[0].year, 2023);
  assert.deepEqual(r.teams.map((t) => `${t.team} ${t.w}-${t.l}`), ["Iowa 3-0", "Tennessee 3-0"]);
  assert.equal(r.sponsor, "TransPerfect"); assert.equal(r.played, 6);
  kv.set("bowlinfo:espnids:v1", JSON.stringify({ iowa: "2294", tennessee: "2633" }));
  const r2 = await bowlInfo(env, "TransPerfect Music City Bowl", ["Iowa", "Tennessee"]);
  assert.equal(r2.last5[0].wid, "2633"); assert.equal(r2.last5[0].lid, null);
});

test("ESPN's team list maps every name form to its id", () => {
  const m = idMap({ sports: [{ leagues: [{ teams: [{ team: { id: "194", location: "Ohio State", displayName: "Ohio State Buckeyes", shortDisplayName: "Ohio State", abbreviation: "OSU" } }, { team: { id: "145", location: "Ole Miss", displayName: "Ole Miss Rebels" } }] }] }] });
  assert.equal(m["ohio st"], "194"); assert.equal(m["mississippi"], "145"); assert.equal(m["osu"], "194");
});
