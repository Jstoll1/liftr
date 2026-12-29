// Your outlook's fact check (Dec 29: the write-up called Jake "the favorite"
// for the week while Dewitt had the better chance). Every claim the text
// makes must come from the numbers it was given; a failed text is rewritten
// once, then replaced by a plain one built straight from the numbers.

// Every number anywhere in the facts, and the "1 in N" odds it was handed.
function numbersIn(x, out = []) {
  if (typeof x === "number" && Number.isFinite(x)) out.push(x);
  else if (typeof x === "string") for (const m of x.matchAll(/-?\d+(?:\.\d+)?/g)) out.push(Number(m[0]));
  else if (Array.isArray(x)) for (const y of x) numbersIn(y, out);
  else if (x && typeof x === "object") for (const y of Object.values(x)) numbersIn(y, out);
  return out;
}

// Problems with a write-up, in words the rewrite can act on; [] when clean.
export function checkOutlook(text, facts) {
  const t = String(text || ""), bad = [], nums = numbersIn(facts), near = (v, tol) => nums.some((n) => Math.abs(n - v) <= tol);
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*%/g)) if (!near(Number(m[1]), 1)) bad.push(`${m[1]}% is not in the numbers given`);
  const odds = numbersIn((facts?.keyGames || []).flatMap((g) => (g.results || []).map((r) => r.odds)));
  for (const m of t.matchAll(/1 in (\d+)/g)) if (!odds.some((n) => Math.abs(n - Number(m[1])) <= 1)) bad.push(`"1 in ${m[1]}" is not one of the odds given`);
  for (const m of t.matchAll(/\$(\d[\d,]*)/g)) if (Number(m[1].replace(/,/g, "")) !== Number(facts?.week?.prize)) bad.push(`$${m[1]} is not the week's prize`);
  if (/\bfavou?rite\b/i.test(t) && !(facts?.keyGames || []).some((g) => g?.ifYourBestResultHappens?.youWouldBe === "the favorite")) bad.push("they would not be the favorite: say who leads (leaderIfItHappens)");
  if (/\b(he|she|him|her|his)\b/i.test(t)) bad.push("no he or she: use names");
  return bad;
}

// A plain outlook from the numbers alone, when the write-up can't be trusted.
export function plainOutlook(facts) {
  const r = (x) => Math.round(Number(x) || 0), w = facts?.week, g = facts?.keyGames?.[0], o = facts?.overall || {}, out = [];
  if (w) out.push(`You're ${String(w.weekPlace || "").replace(/ of \d+$/, "")} in ${w.week} with ${w.yourWeekPoints} points, ${r(w.chanceToWinWeek)}% to take${w.prize ? ` the $${w.prize}` : " it"}.`);
  if (g?.results?.[0]) { const b = g.results[0], ib = g.ifYourBestResultHappens; out.push(`The game that matters most is ${g.matchup}: your best result is ${b.result} (${b.odds})${ib?.yourChanceIfItHappens != null ? `, which takes you to ${r(ib.yourChanceIfItHappens)}%${ib.youWouldBe === "the favorite" ? ", the favorite" : `, with ${ib.leaderIfItHappens} still ahead`}` : ""}.`); }
  out.push(`Overall you're ${String(o.place || "").replace(/ of \d+$/, "")} at ${r(o.chanceToWinOverall)}% to win it all.`);
  return out.join(" ");
}
