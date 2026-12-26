import { test } from "node:test";
import assert from "node:assert/strict";
import { liveFromScoreboard, freshNow, freshFor } from "../src/fantasy.js";

const board = (state) => ({ events: [{ competitions: [{ status: { type: { state } } }] }] });
test("A game in progress counts as live", () => {
  assert.equal(liveFromScoreboard(board("in")), true);
  assert.equal(liveFromScoreboard(board("post")), false);
  assert.equal(liveFromScoreboard({}), false);
});
test("Saturday with a game on refreshes every minute, not every 3 hours", async () => {
  const sat = Date.parse("2026-12-26T21:15:00Z"); // Saturday 4:15 PM ET
  assert.equal(freshFor(sat), 3 * 3600000);
  const f = await freshNow(sat, async () => ({ ok: true, json: async () => board("in") }));
  assert.equal(f, 60000);
});
