import { test } from "node:test";
import assert from "node:assert/strict";
import { handleBowlBlitz, DEFAULT_GAMES } from "../src/bowlblitz.js";

// A tiny in-memory KV.
const kv = (seed = {}) => { const m = new Map(Object.entries(seed).map(([k, v]) => [k, JSON.stringify(v)])); return { m, get: async (k, t) => { const v = m.get(k); return v == null ? null : t === "json" ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); } }; };
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
const deps = { json, managers: ["Jake"], note: () => {}, flush: async () => {}, waitUntil: () => {} };

async function run(src, ageMin = 58) {
  const now = Date.now(), live = { ...DEFAULT_GAMES[0], espnId: "999", status: "SCHEDULED", kickoff: new Date(now - 30 * 60e3).toISOString() };
  const KV = kv({ "bb26:wiped:jake-1": 1, "bb26:games": [live], "bb26:espn-at": { at: now - ageMin * 60e3 } });
  const calls = []; const real = globalThis.fetch;
  globalThis.fetch = async (u) => { calls.push(String(u)); return new Response(JSON.stringify({ events: [] }), { status: 200 }); };
  let body = null;
  try { const r = await handleBowlBlitz(new Request(`https://w/bb/health?src=${src}`), { LIFTR_KV: KV }, {}, new URL(`https://w/bb/health?src=${src}`), deps); body = await r.json().catch(() => null); }
  finally { globalThis.fetch = real; }
  return { calls, info: KV.m.get("bb26:espn-info"), body };
}

test("The Cloudflare check pulls ESPN before checking (Dec 22: scores froze with nobody looking)", async () => {
  const { calls, info } = await run("cf");
  assert.ok(calls.some((u) => /seasontype=3/.test(u)), "the sync's scoreboard pull ran");
  assert.ok(info, "the sync wrote its info");
});
test("The GitHub check stays a read-only probe", async () => {
  const { calls, info } = await run("gh");
  assert.ok(!calls.some((u) => /seasontype=3/.test(u)));
  assert.equal(info, undefined);
});

test("The GitHub check allows one 5-minute Cloudflare pull (Dec 31: 4 min old read as stale)", async () => {
  const sync = (b) => (b?.problems || []).some((p) => /ESPN sync/.test(p));
  assert.equal(sync((await run("gh", 5)).body), false, "5 minutes old is between two pulls");
  assert.equal(sync((await run("gh", 7)).body), true, "7 minutes old is a pull missed");
});
