// Bowl logos for the gamecast (Jake, Dec 23): ESPN's feeds carry team logos
// but no bowl logos, so each bowl's logo comes from its Wikipedia article
// (the infobox image), looked up once and cached. Only a file named as a
// logo counts: a stadium photo is never shown as a bowl's logo.

// "College Football Playoff Quarterfinal at the Rose Bowl Game presented by
// Prudential" -> "Rose Bowl Game"; "TransPerfect Music City Bowl" stays (the
// search finds the article through the sponsor).
export function bowlQuery(name) {
  let s = String(name || "").replace(/\s+/g, " ").trim();
  const at = s.match(/\bat the (.+)$/i); if (at) s = at[1];
  // ESPN writes "Pres. by" too (Jan 1: "Rose Bowl Game Pres. by Prudential"
  // found the 2026 game's page, not the bowl's).
  s = s.replace(/\s+(presented|powered|pres\.?) by .*$/i, "").replace(/^CFP\b/i, "College Football Playoff").trim();
  return s.slice(0, 80);
}

// The first search hit that is a bowl (or the playoff) and whose page image
// is a logo file.
export function pickLogo(j, vector = false) {
  const pages = Object.values(j?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  for (const p of pages) {
    // vector: the original file (an SVG for most logos), sharp at any size.
    const file = String(p.pageimage || ""), src = (vector && p.original?.source) || p.thumbnail?.source || p.original?.source || "";
    if (!src || !/logo|wordmark/i.test(file)) continue;
    if (!/bowl|classic|playoff|championship/i.test(`${p.title} ${file}`)) continue;
    return { url: src, title: p.title, file };
  }
  return null;
}

export async function bowlLogo(env, name, vector = false) {
  const q = bowlQuery(name); if (!q || !/bowl|classic|playoff|championship/i.test(q)) return null;
  const key = `bowllogo:${vector ? "vec" : "v1"}:${q.toLowerCase()}`;
  try { const hit = await env.LIFTR_KV?.get(key, "json"); if (hit) return hit.url ? hit : null; } catch {}
  let got = null;
  try {
    const u = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=4&prop=pageimages&piprop=${vector ? "original|thumbnail|name" : "thumbnail|name"}&pithumbsize=160&pilicense=any&format=json&origin=*`;
    const r = await fetch(u, { headers: { "User-Agent": "BrochiefsBowlLogo/1.0 (league app)", Accept: "application/json" }, signal: AbortSignal.timeout(5000) });
    if (r.ok) got = pickLogo(await r.json(), vector);
  } catch {}
  // A logo keeps 30 days; a miss is asked again tomorrow.
  try { await env.LIFTR_KV?.put(key, JSON.stringify(got || { url: null }), { expirationTtl: got ? 30 * 86400 : 86400 }); } catch {}
  return got;
}
