import { test } from "node:test";
import assert from "node:assert/strict";
import { bowlQuery, pickLogo } from "../src/bowllogo.js";

test("Bowl names become a Wikipedia search", () => {
  assert.equal(bowlQuery("TransPerfect Music City Bowl"), "TransPerfect Music City Bowl");
  assert.equal(bowlQuery("CFP Quarterfinal at the Rose Bowl Game Pres. by Prudential"), "Rose Bowl Game");
  // The vector pick takes the original SVG over the PNG thumbnail (Jan 1, the gold CFP mark).
  const cfp = { query: { pages: { a: { index: 1, title: "College Football Playoff", pageimage: "College_Football_Playoff_logo.svg", thumbnail: { source: "https://x/thumb/cfp.svg.png" }, original: { source: "https://x/cfp.svg" } } } } };
  assert.equal(pickLogo(cfp, true).url, "https://x/cfp.svg"); assert.equal(pickLogo(cfp).url, "https://x/thumb/cfp.svg.png");
  assert.equal(bowlQuery("CFP Semifinal at the Capital One Orange Bowl Pres by Dexcom"), "Capital One Orange Bowl");
  assert.equal(bowlQuery("CFP Quarterfinal at the Rose Bowl Game presented by Prudential"), "Rose Bowl Game");
  assert.equal(bowlQuery("CFP Quarterfinal"), "College Football Playoff Quarterfinal");
});
test("Only a logo file counts, never a stadium photo", () => {
  const j = { query: { pages: {
    1: { index: 1, title: "Raymond James Stadium", pageimage: "Raymond_James_Stadium_aerial.jpg", thumbnail: { source: "https://x/stadium.jpg" } },
    2: { index: 2, title: "Gasparilla Bowl", pageimage: "Gasparilla_Bowl_logo.svg", thumbnail: { source: "https://x/logo.png" } } } } };
  assert.equal(pickLogo(j).url, "https://x/logo.png");
  assert.equal(pickLogo({ query: { pages: { 1: { index: 1, title: "Music City Bowl", pageimage: "Nissan_Stadium.jpg", thumbnail: { source: "https://x/s.jpg" } } } } }), null);
  assert.equal(pickLogo({}), null);
});
