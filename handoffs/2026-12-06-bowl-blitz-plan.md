# Bowl Blitz: build plan

The full spec is the source of truth. It was pasted in chat on Dec 6 and is not saved in this repo. This file records the decisions that change it and the build order.

## Commissioner decisions (Dec 6)

- **Lock:** use the regular-season rule, not the spec's. A locked ATS pick that wins scores the pick's 2 plus 3; a loss scores −3; a push scores 0. The round multiplier applies to the whole result:
  - ×1: +5 / −3
  - ×2: +10 / −6
  - ×3: +15 / −9 (no longer used: no locks in W3/W4)

  This applies to every acceptance test that involves a lock. (Superseded: max is now 145, see the Dec 11 notes below.) The max score becomes 131, not 115: each window's lock gains 2 × its biggest multiplier (1 + 2 + 2 + 3 = 8, so +16).
- **Monday Dec 7:** the W1 pick form and the Title Ticket go live. Standings, payouts and admin extras follow during the week.
- **Lines:** taken from ESPN as in the regular season. They freeze automatically 24h before each window's first kickoff, and admin can edit them.
- **Payouts (Dec 8):** top 3 only: $1,200 / $500 / $300. No segment prizes; W1, W2 and Finale standings stay as views, with no money on them. Their tiebreakers drop away; the title game total breaks overall ties.
- **Payment:** shown only. Being unpaid never blocks picks.

## Approach

Postseason mode runs inside the existing slate engine. Each window acts as a week, so it reuses the pick form, scoring, standings, admin console, auth and cron. New data lives under `bb26:` KV keys. Pick shape stays `{ team, mode: SU|ATS, lock }`:

- FAV_ML is SU on the favourite.
- DOG_ML is SU on the underdog.
- ATS_FAV and ATS_DOG are ATS on either side.

Per game it adds:

- `multiplier` (×1, ×2 or ×3)
- `round`
- `frozenSpread`
- `status: VOID`

The postseason overrides two regular-season rules:

- **Lock time:** each game locks at its own kickoff. The regular season locks the whole slate at the first kickoff (`LOCK_ALL_FROM_WEEK`).
- **Picks hidden:** each game's picks are shown after that game kicks off. Andrew's rule (no picks ever shown to him) and signed-out previews still hold.

## Order

| # | Work | Target |
|---|---|---|
| 1 | Config, CFP dates seeded, placeholder bowls, multiplier, per-game lock, void | Dec 7 |
| 2 | Scoring and standings module, plus the section 9 tests (lock tests use the decision above) | Dec 7 |
| 3 | Pick and Title Ticket endpoints, checked on the server (window open, one lock per window, ATS only, finalists from opposite halves) | Dec 9 |
| 4 | Admin: slate, lines, freeze, scores, void, paid, rulings log | Dec 10 |
| 5 | Calendar banner, pick form with ×N badges, ticket form, overall and segment standings, payout tracker, max remaining and alive flags | Dec 14 |
| 6 | Cron: auto FAV_ML at kickoff, line freeze, standings recompute, `notify()` stub (no channel yet) | before Dec 20 |
| 7 | What-if, exact (3^6) | before Jan 2 |

## Same-push rules (CLAUDE.md)

- Each new term gets a line in the Chief glossary (`worker/src/weekask.js`):
  - Bowl Blitz
  - Title Ticket
  - window
  - multiplier
  - Finale
  - AUTO
- Each feature members will ask about gets a Chief test (`chief-tests.json`).
- Logos on every team mention.
- BAD layout check at 390px.

## Still open

- Final bowl lists: 4 for W1 and 12 for W2, once pairings post.
- Reminder channel. `notify()` does nothing until one is picked.

## Change (Dec 9): slates and window prizes

- W1 takes bowls through Dec 26 (was Christmas Eve); W2 the rest. Aim: about 9 W1 bowls and 5 W2, so each slate can score 39 before locks.
- Payouts: $1,000 / $400 / $200 overall, plus $200 to the top W1 score and $200 to the top W2 score once that window's games are all final (a tie on points splits it). Total still $2,000.
- Bracket scoring unchanged (10 points).

## Dec 11: bracket scoring raised (Jake)
(Superseded later on Dec 11: the bonus is +20 for a perfect 11-game bracket, 40 max.) Finalist +5 each, champion +10, perfect bracket bonus +15 when both finalists and the champion are right (35 max). Outcomes: 0 / 5 / 10 (both finalists, wrong champ) / 15 (champ, wrong opponent) / 35. Points live in code (DEFAULT_CONFIG.titleTicket, forced over the stored config like payouts). Max score is now 156 (was 131). Pick'em ~74%, bracket ~26% of max before locks.
- Dec 11: a missed or unfinished bracket scores zero (no seeds 1 and 2 default).
- Dec 11: locks only in W1 and W2 (none in the semis or title windows). Max score 140 with 14 bowls.
- Dec 11: each pick window locks as a whole at its first kickoff; the bracket locks at the first Bowl Blitz kickoff.
- Dec 11: lines freeze as soon as a window is open and the game has teams and a line (W1 froze on the next ESPN refresh).
- Dec 11 (Jake): after each slate (window) ends, Bowl Blitz needs the season's Replay/Recap (champion, worst pick, coin flip, movement) and High Scores plus the Pot table (money won, incl. the W1/W2 $200 window prizes). Build before W1 finishes (its last game is Dec 26).
- Dec 11 (Jake): bracket bonus changed to +20, paid only for a perfect 11-game bracket (every pick in the path right). Finalist +5 each, champion +10, max 40. Max score 145 with 14 bowls.

## Current rules (Dec 11, confirmed by Jake; the one source of truth)
- 25 games: 11 CFP + 14 bowls. W1 Kickoff (R1 + bowls to Dec 26), W2 New Year's (QF + bowls Dec 27 on), W3 Semis, W4 Title.
- Picks: fav to win 1, ATS 2, dog to win 3; x1 bowls and R1, x2 QF and SF, x3 NC; no pick = 0 points (no AUTO pick; Jake, Dec 11).
- Locks: one in W1 and one in W2 only, ATS: hit +3, miss -3, times the multiplier.
- Bracket: +5 each finalist, +10 champion, +20 perfect bracket (all 11 right), 40 max; no bracket = 0; locks at the first Bowl Blitz kickoff.
- Lines freeze when a window opens; each window locks at its first kickoff.
- Pot $2,000: $1,000 / $400 / $200 overall, $200 top W1, $200 top W2. Tiebreakers: one per window, total points of that window's closest-line playoff game (W4 = title game); a window prize tie goes to that window's guess; overall: title game guess, then W3 guess, then most CFP picks right.
- Max score 145.
- Dec 11: LAUNCHED. BB_LAUNCH true (app.js) and open: true (Worker, now forced from code). Interest card retired.
