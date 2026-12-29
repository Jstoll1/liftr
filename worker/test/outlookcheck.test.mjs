import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOutlook, plainOutlook } from "../src/outlookcheck.js";

// The facts Jake's Dec 29 outlook was written from (Dewitt would still lead).
const facts = {
  member: "Jake",
  week: { week: "W2", prize: 100, yourWeekPoints: 5, weekPlace: "T1 of 7", weekLeader: ["Dewitt 5", "Jake 5"], chanceToWinWeek: 16 },
  overall: { place: "3 of 7", points: 15, chanceToWinOverall: 6, chanceTop3: 49 },
  keyGames: [{ matchup: "Miami vs Utah", results: [{ result: "Miami wins but doesn't cover -1.5, a one-point win", likely: 4, odds: "a long shot, about 1 in 23", yourChance: 22 }, { result: "Utah wins outright", likely: 40, odds: "likely", yourChance: 9 }], ifYourBestResultHappens: { youWouldBe: "not the favorite", leaderIfItHappens: "Dewitt 30%", yourChanceIfItHappens: 22 } }],
};
const BAD = "You're tied for 1st in W2 with 5 points, 16% to take the $100. It comes down to Miami vs Utah: you need Miami to win but not cover, a one-point win. That's a long shot, about 1 in 23, but it makes you the favorite for the week. Overall you're 3rd at 6%, so you'll need near-perfect weeks from here.";

test("Outlook check: Jake's Dec 29 write-up fails on 'favorite' (Dewitt would still lead)", () => {
  const bad = checkOutlook(BAD, facts);
  assert.equal(bad.length, 1);
  assert.match(bad[0], /not be the favorite/);
});
test("Outlook check: the same write-up saying who leads passes", () => {
  assert.deepEqual(checkOutlook(BAD.replace("but it makes you the favorite for the week", "and even then Dewitt leads at 30% to your 22%"), facts), []);
});
test("Outlook check: a made-up percent, odds or prize fails; he or she fails", () => {
  assert.match(checkOutlook("You're 55% to take it.", facts).join(), /55% is not/);
  assert.match(checkOutlook("About 1 in 9.", facts).join(), /1 in 9/);
  assert.match(checkOutlook("Take the $200.", facts).join(), /\$200/);
  assert.match(checkOutlook("Dewitt has his lock.", facts).join(), /he or she/);
});
test("Outlook check: the plain fallback passes its own check", () => {
  const t = plainOutlook(facts);
  assert.match(t, /Miami wins but doesn't cover/);
  assert.match(t, /Dewitt 30% still ahead/);
  assert.deepEqual(checkOutlook(t, facts), []);
});
