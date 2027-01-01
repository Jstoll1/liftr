// About this bowl (Jake, Dec 24): tap the bowl strip on a gamecast for a
// sheet with where and since when, each team's record in this bowl, the
// last five winners, the sponsor and a fun fact. Everything comes from the
// bowl's Wikipedia article: the infobox (read here), the results table and
// the article text (read by the model, told to use nothing else). Cached
// 14 days per bowl; the two teams' records are worked out per request.
import { bowlQuery } from "./bowllogo.js";

const UA = { "User-Agent": "BrochiefsBowlInfo/1.0 (league app)", Accept: "application/json" };
const WIKI = "https://en.wikipedia.org/w/api.php";

// The first search hit that is a bowl or playoff game page, not a list of
// seasons or a stadium.
export function pickTitle(j) {
  const pages = Object.values(j?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  // Never one year's game ("2026 Rose Bowl"): the bowl's own article has its
  // history (Jan 1: the Rose Bowl read "Since 2026" and one winner).
  return pages.find((p) => /bowl|classic|playoff|championship/i.test(p.title) && !/^List of|stadium|season$/i.test(p.title) && !/^\d{4}(–\d{2,4})?\s/.test(p.title))?.title || null;
}

// Wiki markup to plain text: links, refs, templates, bold, breaks.
export function wikiPlain(s) {
  return String(s || "")
    .replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/<br\s*\/?>/gi, ", ")
    .replace(/\{\{(?:nowrap|small|nobr)\|([^{}]*)\}\}/gi, "$1")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'''?/g, "").replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ").replace(/\s*,\s*(,\s*)+/g, ", ").replace(/^[\s,]+|[\s,]+$/g, "").trim();
}

// The infobox fields the sheet shows, read straight from the article.
export function infoboxFrom(wt) {
  const out = {};
  const box = String(wt || "").match(/\{\{\s*Infobox[\s\S]*?\n\}\}/i)?.[0] || "";
  for (const line of box.split("\n")) {
    const m = line.match(/^\s*\|\s*([a-z_ ]+?)\s*=\s*(.*)$/i); if (!m) continue;
    const k = m[1].toLowerCase().replace(/\s+/g, "_"), v = wikiPlain(m[2]);
    if (!v) continue;
    if (k === "stadium") out.stadium = v;
    else if (k === "location") out.city = v;
    else if (k === "operated" || k === "first_game" || k === "years") out.since = (v.match(/\b(18|19|20)\d\d\b/) || [])[0] || out.since;
    else if (k === "sponsor" || k === "sponsors" || k === "current_sponsor") out.sponsor = out.sponsor || v.replace(/\(\d{4}.*$/, "").split(/,\s+/)[0].trim();
    else if (k === "payout" && !out.payout) out.payout = v.split(/,\s+/)[0];
  }
  return out;
}

// School names: exact after cleanup, plus the usual aliases ("Texas" must
// never match "Texas Tech", nor "Miami" match "Miami (OH)").
const ALIAS = { "ole miss": "mississippi", usc: "southern california", ucf: "central florida", lsu: "louisiana st", byu: "brigham young", smu: "southern methodist", tcu: "texas christian", pitt: "pittsburgh", "nc st": "north carolina st", unlv: "nevada las vegas", utep: "texas el paso", utsa: "texas san antonio", uab: "alabama birmingham", "miami fl": "miami", "miami florida": "miami", "miami oh": "miami ohio", uconn: "connecticut", umass: "massachusetts", "app st": "appalachian st", "hawaii": "hawai i" };
const norm = (t) => { const x = String(t || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9 ]/g, " ").replace(/\bstate\b/g, "st").replace(/\b(university|the)\b/g, "").replace(/\s+/g, " ").trim(); return ALIAS[x] || x; };
export function sameTeam(a, b) { const x = norm(a), y = norm(b); return !!x && x === y; }

// A team's record in this bowl from the results: wins, losses, last year.
export function teamRecord(games, team) {
  let w = 0, l = 0, last = 0, lastWon = null;
  for (const g of games) {
    const won = sameTeam(g.winner, team), lost = sameTeam(g.loser, team);
    if (!won && !lost) continue;
    won ? w++ : l++;
    if (g.year >= last) { last = g.year; lastWon = won; }
  }
  return { team, w, l, last: last || null, lastWon };
}

// Results the model returns, cleaned: real years, both teams named, oldest first.
export function cleanGames(list, now = Date.now()) {
  const yr = new Date(now).getUTCFullYear() + 1;
  return (Array.isArray(list) ? list : []).map((g) => ({ year: Number(g?.year) || 0, winner: String(g?.winner || "").trim(), loser: String(g?.loser || "").trim(), score: String(g?.score || "").replace(/[-–—]/g, "–").trim() }))
    .filter((g) => g.year >= 1890 && g.year <= yr && g.winner && g.loser && !/tbd|cancel/i.test(`${g.winner} ${g.loser}`))
    .sort((a, b) => a.year - b.year);
}

async function wiki(params, ms = 6000) {
  const u = `${WIKI}?${new URLSearchParams({ format: "json", origin: "*", redirects: "1", ...params })}`;
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(ms) });
  return r.ok ? r.json() : null;
}

// The article's results: its own section, or the list page it points to.
async function resultsWikitext(title) {
  const secs = (await wiki({ action: "parse", page: title, prop: "sections" }))?.parse?.sections || [];
  const sec = secs.find((s) => /^(game results|results|game history|history of games|games|all-time results)$/i.test(wikiPlain(s.line))) || secs.find((s) => /results/i.test(s.line));
  if (!sec) return "";
  let wt = (await wiki({ action: "parse", page: title, section: sec.index, prop: "wikitext" }))?.parse?.wikitext?.["*"] || "";
  const main = wt.match(/\{\{\s*(?:Main|See also|Further)\s*\|\s*(List of [^|}]+)/i)?.[1];
  if (main && wt.length < 3000) wt = (await wiki({ action: "parse", page: main.trim(), prop: "wikitext" }))?.parse?.wikitext?.["*"] || wt;
  return wt.slice(0, 24000);
}

export const BOWL_INFO_SYSTEM = [
  "You read a college football bowl game's Wikipedia article and return facts for a fan app.",
  "Use ONLY the text given. Never invent a result, score, year, team or fact. If something is not in the text, leave it empty.",
  "games: every game in the results, one row each: year (the calendar year the game was played), winner and loser as school names (Iowa, not Iowa Hawkeyes), score as winner-loser like 24-7.",
  "funFact: one short sentence a fan would enjoy (a record, a tradition, an oddity, a famous moment) that the text states. No dates in the first three words. No em dashes.",
  "sponsorAbout: one plain sentence on what the title sponsor is (for example a translation company in Nashville), from the text; if the text does not say, a widely known one line description of the company, or empty if unsure.",
  "Return JSON matching the schema.",
].join(" ");

const SCHEMA = { type: "object", additionalProperties: false, required: ["games", "funFact", "sponsorAbout"], properties: {
  games: { type: "array", items: { type: "object", additionalProperties: false, required: ["year", "winner", "loser", "score"], properties: { year: { type: "integer" }, winner: { type: "string" }, loser: { type: "string" }, score: { type: "string" } } } },
  funFact: { type: "string" }, sponsorAbout: { type: "string" } } };

// Look the bowl up once: the article, the infobox, the model's read.
async function build(env, q, chat) {
  const title = pickTitle(await wiki({ action: "query", generator: "search", gsrsearch: q, gsrlimit: "5", prop: "info" }));
  if (!title) return null;
  const [lead, text, results] = await Promise.all([
    wiki({ action: "parse", page: title, section: "0", prop: "wikitext" }).then((j) => j?.parse?.wikitext?.["*"] || "").catch(() => ""),
    wiki({ action: "query", prop: "extracts", explaintext: "1", titles: title }).then((j) => Object.values(j?.query?.pages || {})[0]?.extract || "").catch(() => ""),
    resultsWikitext(title).catch(() => ""),
  ]);
  const box = infoboxFrom(lead);
  let games = [], funFact = "", sponsorAbout = "";
  if (env.OPENAI_API_KEY && chat && (text || results)) {
    try {
      const res = await chat(env, "bowl-info", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.OPENAI_API_KEY}` },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-4o-mini", temperature: 0.2,
          messages: [{ role: "system", content: BOWL_INFO_SYSTEM }, { role: "user", content: JSON.stringify({ bowl: title, sponsor: box.sponsor || "", article: text.slice(0, 9000), results }) }],
          response_format: { type: "json_schema", json_schema: { name: "bowl", strict: true, schema: SCHEMA } },
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (res.ok) {
        const o = JSON.parse((await res.json()).choices?.[0]?.message?.content || "{}");
        games = cleanGames(o.games); funFact = String(o.funFact || "").replace(/\s[—–]\s/g, ", ").trim(); sponsorAbout = String(o.sponsorAbout || "").trim();
      }
    } catch {}
  }
  return { title, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`, ...box, sponsorAbout, funFact, games, at: Date.now() };
}

// ESPN ids by school name, for the logo beside each winner (every team
// shown gets its logo). ESPN's team list, cached 30 days.
export function idMap(j) {
  const m = {};
  for (const t of j?.sports?.[0]?.leagues?.[0]?.teams || []) { const x = t.team || t; if (!x?.id) continue; for (const n of [x.location, x.shortDisplayName, x.displayName, x.nickname, x.abbreviation]) { const k = norm(n); if (k && !(k in m)) m[k] = String(x.id); } }
  return m;
}
async function espnIds(env) {
  const key = "bowlinfo:espnids:v1";
  try { const hit = await env.LIFTR_KV?.get(key, "json"); if (hit) return hit; } catch {}
  let m = {};
  try { const r = await fetch("https://site.api.espn.com/apis/site/v2/sports/football/college-football/teams?limit=1000", { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }, signal: AbortSignal.timeout(6000) }); if (r.ok) m = idMap(await r.json()); } catch {}
  if (Object.keys(m).length > 50) try { await env.LIFTR_KV?.put(key, JSON.stringify(m), { expirationTtl: 30 * 86400 }); } catch {}
  return m;
}

export async function bowlInfo(env, name, teams = [], chat = null) {
  const q = bowlQuery(name); if (!q || !/bowl|classic|playoff|championship/i.test(q)) return null;
  const key = `bowlinfo:v2:${q.toLowerCase()}`;
  let info = null;
  try { info = await env.LIFTR_KV?.get(key, "json"); } catch {}
  if (!info) {
    // At most 60 new lookups a day: a made up name cannot run up model calls.
    const day = `bowlinfo:n:${new Date().toISOString().slice(0, 10)}`;
    let n = 0; try { n = Number(await env.LIFTR_KV?.get(day)) || 0; } catch {}
    if (n >= 60) return null;
    try { await env.LIFTR_KV?.put(day, String(n + 1), { expirationTtl: 2 * 86400 }); } catch {}
    try { info = await build(env, q, chat); } catch { info = null; }
    // A full read keeps 14 days; a miss or a read with no results is tried again tomorrow.
    try { await env.LIFTR_KV?.put(key, JSON.stringify(info || { none: true }), { expirationTtl: info?.games?.length ? 14 * 86400 : 86400 }); } catch {}
  }
  if (!info || info.none) return null;
  const games = info.games || [];
  return {
    title: info.title, url: info.url, stadium: info.stadium || "", city: info.city || "", since: info.since || (games[0]?.year ? String(games[0].year) : ""),
    sponsor: info.sponsor || "", sponsorAbout: info.sponsorAbout || "", funFact: info.funFact || "", played: games.length,
    last5: await (async () => { const l = games.slice(-5).reverse(); const ids = l.length ? await espnIds(env) : {}; return l.map((g) => ({ ...g, wid: ids[norm(g.winner)] || null, lid: ids[norm(g.loser)] || null })); })(),
    teams: teams.filter(Boolean).slice(0, 2).map((t) => teamRecord(games, t)),
  };
}
