// Bowl Blitz, the postseason pick'em: the player screens (preview only for
// now). One full-screen sheet with three tabs: PICKS (by window), TICKET and
// STANDINGS. Rules and data live in the Worker (/bb/*, worker/src/bowlblitz.js).
(() => {
  if (window.LEAGUE?.sport === "nfl") return;
  // Once per page: a second copy would keep its own board state and timers.
  if (window.__bbUiOn) return; window.__bbUiOn = true;
  // Card extras that the season card has no rule for (kept here so this
  // build's file carries them).
  const st = document.createElement("style");
  st.textContent = `#bbx .ps-need { flex: 1; min-width: 0; margin: 0 10px; font-size: 11px; font-weight: 700; color: #ffc23d; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: right; } #bbx .ps-need.ok { color: var(--neon-green); } .bpd { position: fixed; inset: 0; z-index: 9100; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0, 0, 0, .55); } .bpd-card { position: relative; width: min(100%, 360px); padding: 18px; border-radius: 14px; background: var(--card-bg, #141a2a); border: 1px solid rgba(255, 194, 61, .55); box-shadow: 0 10px 40px rgba(0, 0, 0, .5); color: var(--text); text-align: center; }
.bpd-x { position: absolute; top: 8px; right: 8px; width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text); } .bpd-k { display: block; text-align: left; font-size: 11px; font-weight: 800; letter-spacing: .06em; color: #ffc23d; }
.bpd-h { display: block; margin-top: 10px; font-size: 18px; } .bpd-m { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 10px; } .bpd-m span { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; } .bpd-m img { width: 44px; height: 44px; object-fit: contain; } .bpd-m i { font-style: normal; font-weight: 700; font-size: 13px; } .bpd-m em { font-style: normal; color: var(--text-dim); font-size: 12px; }
.bpd-s { display: block; margin-top: 6px; font-size: 12px; color: var(--text-dim); } .bpd-in { display: flex; gap: 8px; margin-top: 10px; } .bpd-in input { flex: 1; min-width: 0; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--card-border); background: rgba(0, 0, 0, .25); color: var(--text); font: inherit; font-size: 18px; text-align: center; } .bpd-in button { padding: 0 18px; border-radius: 10px; border: 0; background: #ffc23d; color: #1a1300; font: inherit; font-weight: 800; }
.bpd-sec { margin-top: 4px; } .bpd-sec.div { margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255, 255, 255, .08); } .bpd-top { display: flex; align-items: center; justify-content: space-between; margin: -4px -4px 6px 0; } .bpd-top .bpd-x { position: static; width: 28px; height: 28px; } .bpd-sec .bpd-h { margin-top: 0; } .bpd-al { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; text-align: left; } .bpd-ar { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(255, 255, 255, .04); border: 1px solid rgba(255, 255, 255, .06); } .bpd-ar img { width: 30px; height: 30px; object-fit: contain; } .bpd-ar span { display: flex; flex-direction: column; min-width: 0; } .bpd-ar b { font-size: 14px; } .bpd-ar small { font-size: 11px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .bpd-ar button { padding: 7px 12px; border-radius: 8px; border: 0; background: #ffc23d; color: #1a1300; font: inherit; font-size: 13px; font-weight: 800; } .bpd-ask { padding: 12px; border-radius: 10px; border: 1px solid rgba(255, 194, 61, .6); background: rgba(255, 194, 61, .08); text-align: center; } .bpd-aq { display: flex; align-items: center; justify-content: center; gap: 8px; } .bpd-aq img { width: 28px; height: 28px; object-fit: contain; } .bpd-aq b { font-size: 16px; } .bpd-ask small { display: block; margin-top: 4px; font-size: 12px; color: var(--text-dim); } .bpd-yn { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; margin-top: 10px; } .bpd-yn button { padding: 10px; border-radius: 10px; border: 0; background: #ffc23d; color: #1a1300; font: inherit; font-size: 14px; font-weight: 800; } .bpd-yn button.no { background: none; border: 1px solid var(--card-border); color: var(--text-dim); font-weight: 600; } .bpd-go { margin-top: 10px; padding: 9px 18px; border-radius: 10px; border: 0; background: #ffc23d; color: #1a1300; font: inherit; font-weight: 800; }
.bpd-lock { margin-top: 12px; padding: 10px; border-radius: 10px; background: rgba(255, 194, 61, .1); font-size: 13px; line-height: 1.4; text-align: left; } .bpd-later { margin-top: 12px; padding: 4px 10px; border: 0; background: none; color: var(--text-dim); font: inherit; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; }
#bbx .tiebreaker-card { margin: 0 0 12px; padding: 8px 12px; gap: 6px; border-style: solid; } #bbx .tiebreaker-card .tiebreaker-label { display: flex; justify-content: space-between; margin-bottom: 0; } #bbx .tiebreaker-card .tiebreaker-label::after { display: none; } #bbx .tiebreaker-card .tiebreaker-input, #bbx .tiebreaker-card .tiebreaker-save { height: 34px !important; min-height: 0; padding-top: 0; padding-bottom: 0; } #bbx .tiebreaker-save.saved { background: rgba(var(--neon-green-rgb), .12); border-color: rgba(var(--neon-green-rgb), .4); color: var(--neon-green); } #bbx .tiebreaker-save:not(.saved):not(:disabled) { background: #ffc23d; color: #1a1300; border-color: #ffc23d; } #bbx .tb-st { font-style: normal; color: #ffc23d; } #bbx .tb-st.ok { color: var(--neon-green); } #bbx .tiebreaker-row { gap: 8px; } #bbx .tiebreaker-row .tb-game { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: flex-start; gap: 6px; } #bbx .tiebreaker-input { height: 36px; } #bbx .tiebreaker-save { height: 36px; } #bbx .bb-out .ranking-main { opacity: .75; }
#bbx-sh .bk-hd, #bbx-sh .bk-st li { display: grid; grid-template-columns: 20px minmax(0, 1fr) 196px 22px 26px; gap: 6px; align-items: center; }
#bbx-sh .bk-hd { padding: 0 0 6px; border-bottom: 1px solid rgba(255, 255, 255, .08); font-size: 10px; font-weight: 600; letter-spacing: .06em; color: var(--text-dim); } #bbx-sh .bk-hd span:nth-child(n+4) { text-align: right; }
#bbx-sh .bk-fs { display: flex; gap: 4px; min-width: 0; } #bbx-sh .bk-t { flex: 1 1 0; min-width: 0; display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 6px; box-sizing: border-box; border-radius: 6px; border: 1px solid rgba(255, 255, 255, .08); background: rgba(255, 255, 255, .03); font-size: 11px; }
#bbx-sh .bk-t u { text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; } #bbx-sh .bk-t i { font-style: normal; font-size: 10px; }
#bbx-sh .bk-t.ch { border-color: rgba(var(--arcade-gold-rgb), .7); background: rgba(var(--arcade-gold-rgb), .1); color: var(--arcade-gold); font-weight: 700; }
#bbx-sh .bk-t.out { border-color: rgba(var(--neon-pink-rgb), .55); } #bbx-sh .bk-t.out img { opacity: .45; filter: grayscale(1); } #bbx-sh .bk-t.out u { color: var(--text-dim); } #bbx-sh .bk-t.out u { text-decoration: line-through; text-decoration-color: rgba(var(--neon-pink-rgb), .7); } #bbx-sh .bk-t.ch.out { border-color: rgba(var(--neon-pink-rgb), .4); background: none; color: var(--text-dim); }
#bbx-sh .bk-n { text-align: right; font-variant-numeric: tabular-nums; font-weight: 800; font-size: 13px; } #bbx-sh .bk-n.dim { font-weight: 600; color: var(--text-dim); font-size: 12px; }
#bbx-sh .bk-pf { font-style: normal; font-size: 11px; }
#bbx-sh .bk-st li.go { cursor: pointer; } #bbx-sh .bkv-back { margin: 0 0 10px; padding: 4px 10px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--neon-cyan); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
#bbx-sh .bkv { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } #bbx-sh .bkv-c { display: flex; flex-direction: column; min-width: 0; } #bbx-sh .bkv-c small { display: block; text-align: center; font-size: 9px; font-weight: 700; letter-spacing: .08em; color: var(--text-dim); margin-bottom: 6px; }
#bbx-sh .bkv-ts { flex: 1; display: flex; flex-direction: column; justify-content: space-around; gap: 10px; min-height: 290px; }
#bbx-sh .bkv-g { display: flex; flex-direction: column; gap: 3px; } #bbx-sh .bkv-t.other { opacity: .5; border-color: rgba(255, 255, 255, .06); background: none; } #bbx-sh .bkv-t em.ok { font-style: normal; font-size: 10px; font-weight: 800; color: var(--neon-green); }
#bbx-sh .bkv-t { display: flex; align-items: center; gap: 3px; height: 28px; padding: 0 5px; box-sizing: border-box; border-radius: 6px; border: 1px solid rgba(255, 255, 255, .1); background: rgba(255, 255, 255, .03); font-size: 11px; min-width: 0; }
#bbx-sh .bkv-t i { font-style: normal; font-size: 9px; color: var(--text-dim); } #bbx-sh .bkv-t b { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; } #bbx-sh .bkv-t em { font-style: normal; font-size: 10px; font-weight: 800; }
#bbx-sh .bkv-t.pick { border-color: rgba(255, 255, 255, .28); background: rgba(255, 255, 255, .06); } #bbx-sh .bkv-t.hit { border-color: rgba(var(--neon-green-rgb), .6); }
#bbx-sh .bkv-t.miss { border-color: rgba(var(--neon-pink-rgb), .7); background: rgba(var(--neon-pink-rgb), .08); } #bbx-sh .bkv-t.miss img { opacity: .45; filter: grayscale(1); } #bbx-sh .bkv-t.miss b { color: var(--text-dim); text-decoration: line-through; text-decoration-color: rgba(var(--neon-pink-rgb), .8); }
#bbx-sh .bkv-t, #bbx-sh .bk-t { position: relative; } #bbx-sh .bkv-t em.x, #bbx-sh .bk-t em.x { position: absolute; top: -6px; right: -6px; z-index: 1; box-shadow: 0 0 0 2px var(--bg2); display: grid; place-items: center; width: 14px; height: 14px; border-radius: 50%; background: var(--loss, var(--neon-pink)); color: #fff; font-size: 9px; font-weight: 900; line-height: 1; font-style: normal; }
#bbx-sh .bkv-t.ch { border-color: rgba(var(--arcade-gold-rgb), .75); background: rgba(var(--arcade-gold-rgb), .1); color: var(--arcade-gold); } #bbx-sh .bkv-t.ch.miss { color: var(--text-dim); }
#bbx-sh .bkv-t.none { justify-content: center; color: var(--text-dim); } #bbx-sh .bkv-sum { margin: 12px 0 4px; font-size: 13px; text-align: center; } #bbx-sh .bkv-gold { color: var(--arcade-gold); } #bbx-sh .bk-pf.done { font-size: 8px; padding: 1px 4px; border-radius: 4px; color: #1a0a00; background: var(--arcade-gold); letter-spacing: .06em; vertical-align: 2px; }
#bbx-sh .bk-st { list-style: none; margin: 0; padding: 0; } #bbx-sh .bk-st li { min-height: 40px; border-bottom: 1px solid rgba(255, 255, 255, .06); font-size: 12px; }
#bbx-sh .bk-st i { font-style: normal; color: var(--text-dim); font-weight: 700; } #bbx-sh .bk-st b { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #bbx-sh .bk-st li.me b { color: var(--neon-cyan); }
#bbx-sh .bk-st img.out { filter: grayscale(1); } #bbx-sh .bk-none { grid-column: 3 / 4; color: var(--text-dim); font-size: 11px; } #bbx-sh .bk-note { margin-top: 10px; } html.pro #bbx .ranking-row:not(.rank-hd) .ranking-score, #bbx .ranking-row:not(.rank-hd) .ranking-score { font-size: 13px !important; line-height: 22px !important; height: 22px; justify-content: center; font-variant-numeric: tabular-nums; } #bbx .rank-wp b { font-variant-numeric: tabular-nums; } #bbx .bb-out .rank-who { color: var(--text-dim); text-decoration: line-through; text-decoration-color: rgba(255, 255, 255, .35); text-decoration-thickness: 1.5px; } #bbx .bb-out-tag { margin-left: auto; box-sizing: border-box; display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: 999px; border: 1px solid rgba(255, 154, 60, .5); color: #ff9a3c; font-size: 10px; font-weight: 800; letter-spacing: .06em; white-space: nowrap; } #scoreboard-screen #bbx .lb-head .wi-btn { right: 58px; width: auto !important; padding: 0 10px !important; font-size: 11px !important; letter-spacing: .06em; } #scoreboard-screen #bbx .lb-head .bb-h2h-btn { position: absolute; right: 2px; top: 50%; transform: translateY(-50%); z-index: 2; width: auto !important; padding: 0 10px !important; font-size: 11px !important; letter-spacing: .06em; } #scoreboard-screen #bbx .lb-head:has(.wi-btn:not(.lb-folded)) .all-picks-toggle { padding-right: 150px !important; } html.blitz .ask-fab b { display: none; } html.blitz .ask-fab { padding: 6px !important; gap: 0 !important; } #rank-sheet .bb-hm { gap: 6px !important; } #rank-sheet .bb-hm > i { font-style: normal; color: var(--text-dim); font-size: 12px; } #rank-sheet .bb-hm .rd-team { font-size: 14px; } #rank-sheet .bb-hm + .ps-sub { padding-left: 0; } #rank-sheet .bb-champ.off { color: var(--text-dim); font-weight: 600; font-size: 10.5px; letter-spacing: .06em; } #rank-sheet .bb-champ { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 700; color: var(--arcade-gold); white-space: nowrap; } #bbx .bbx-bugs .bug-team .bug-ball { margin-left: 6px; } #bbx .bbx-ap td.apc { position: relative; line-height: 1.1; padding: 4px 2px; } #bbx .bbx-ap th { padding: 0 2px 4px; } #bbx .bbx-ap th img { width: 16px; height: 16px; margin: 0 1px; } #bbx .bbx-ap td.nm { padding-right: 6px; } #bbx .bbx-ap td.apc img { width: 20px !important; height: 20px !important; margin-bottom: 1px; } #bbx .bbx-ap td.apc small, #bbx .bbx-ap td.apc .pill { font-size: 9px; } #bbx .bbx-ap { padding: 8px 10px; } #bbx .bbx-ap td.apc img { display: block; margin: 0 auto 2px; } #bbx .bbx-ap td.apc small { display: block; font-size: 9.5px; font-weight: 600; color: var(--text-dim); } #bbx .bbx-ap td.apc .apk { position: absolute; top: 2px; right: 2px; font-size: 8px; } #bbx .bbx-ap td.apc .pill { display: inline-block; font-style: normal; font-size: 9.5px; font-weight: 700; padding: 1px 5px; border-radius: 6px; } #bbx .bbx-ap td.apc .pill.w { color: var(--neon-green); background: rgba(var(--neon-green-rgb), .12); } #bbx .bbx-ap td.apc .pill.l { color: var(--neon-pink); background: rgba(var(--neon-pink-rgb), .1); } #bbx .bbx-ap td.apc .pill.push { color: var(--text-dim); } #bbx .bbx-ap td.apc.l img { opacity: .4; } #bbx .bbx-ap td.apc.lw img { filter: drop-shadow(0 0 3px rgba(var(--neon-green-rgb), .8)); } #bbx .bbx-ap td.apc.ll img { filter: drop-shadow(0 0 3px rgba(var(--neon-pink-rgb), .8)); } #bbx .bbx-ap td.apc.none { color: var(--text-dim); } #bbx-toast { position: fixed; left: 50%; bottom: calc(var(--nav-h, 64px) + 14px + env(safe-area-inset-bottom)); transform: translate(-50%, 8px); max-width: min(92vw, 420px); padding: 10px 14px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--bg2); color: var(--text); font-size: 13px; line-height: 1.35; box-shadow: 0 8px 24px rgba(0, 0, 0, .45); opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s; z-index: 70; } #bbx-toast.on { opacity: 1; transform: translate(-50%, 0); } #bbx .bbx-ties { cursor: pointer; } #bbx .tiebreaker-input:disabled { pointer-events: none; } #bbx-sh .bbw-st li span small { display: inline; margin-left: 4px; }
#bbx-sh .bbw-st li, #bbx-sh .bbw-sk { display: grid; grid-template-columns: 22px 1fr 34px 58px 40px; gap: 6px; align-items: center; }
#bbx-sh .bbw-sk span:first-child { grid-column: 1 / 4; } #bbx-sh .bbw-sk span:not(:first-child) { text-align: right; }
#bbx-sh .bbw-st li[data-wirow] { cursor: pointer; } #bbx-sh .bbw-st li[data-wirow]:active { background: rgba(255, 255, 255, .05); }
#bbx-sh .bbw-st li span { text-align: right; font-variant-numeric: tabular-nums; } #bbx-sh .bbw-st li s { text-decoration: none; text-align: right; }
#bbx .bug-row.mine { box-shadow: inset 3px 0 0 var(--neon-cyan); } #bbx .bug-row.mine.hit { box-shadow: inset 3px 0 0 var(--neon-green); } #bbx .bug-row.mine.miss { box-shadow: inset 3px 0 0 var(--neon-pink); } html.pro #bbx .bug-row.mine { box-shadow: inset 3px 0 0 rgb(143, 184, 255) !important; } html.pro #bbx .bug-row.mine.hit { box-shadow: inset 3px 0 0 var(--win) !important; } html.pro #bbx .bug-row.mine.miss { box-shadow: inset 3px 0 0 var(--loss) !important; } .bbx-passpop { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 16px; background: rgba(0, 0, 0, .6); } .bbx-passpop-c { width: min(100%, 380px); box-sizing: border-box; padding: 18px 18px 14px; border: 1px solid var(--arcade-gold); border-radius: 12px; background: var(--bg2); color: var(--text); box-shadow: 0 12px 40px rgba(0, 0, 0, .55); } .bbx-passpop-c > b { font-family: 'Press Start 2P', monospace; font-size: 8px; letter-spacing: .08em; color: var(--arcade-gold); } html.pro .bbx-passpop-c > b { font-family: inherit; font-size: 11px; font-weight: 800; } .bbx-passpop-c h3 { margin: 8px 0 6px; font-size: 18px; font-weight: 800; } .bbx-passpop-c p { margin: 0 0 8px; font-size: 14px; line-height: 1.45; color: var(--text-dim); } .bbx-passpop-c p b { color: var(--text); } .bbx-passpop-n { font-size: 12.5px !important; } .bbx-passpop-b { display: flex; gap: 8px; margin-top: 12px; } .bbx-passpop-b button { flex: 1; padding: 11px 10px; border: 0; border-radius: 8px; background: var(--arcade-gold); color: var(--bg); font: inherit; font-size: 13px; font-weight: 800; letter-spacing: .05em; cursor: pointer; } .bbx-passpop-b button.later { flex: 0 0 auto; background: none; border: 1px solid var(--card-border); color: var(--text-dim); font-weight: 600; } #bbx .bbx-pass { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 0 10px; padding: 10px 12px; border: 1px solid var(--arcade-gold); border-radius: 10px; background: rgba(var(--arcade-gold-rgb), .08); } #bbx .bbx-pass > div { display: flex; flex-direction: column; gap: 3px; min-width: 0; } #bbx .bbx-pass b { font-family: 'Press Start 2P', monospace; font-size: 8px; letter-spacing: .06em; color: var(--arcade-gold); } html.pro #bbx .bbx-pass b { font-family: inherit; font-size: 12px; font-weight: 800; } #bbx .bbx-pass small { font-size: 12px; color: var(--text); } #bbx .bbx-pass button { flex: none; padding: 9px 14px; border: 0; border-radius: 8px; background: var(--arcade-gold); color: var(--bg); font: inherit; font-size: 12px; font-weight: 800; letter-spacing: .06em; cursor: pointer; } #bbx .bbx-bugs .scorebug.unan, html.pro #bbx .bbx-bugs .scorebug.unan { background: linear-gradient(135deg, rgba(var(--neon-purple-rgb), .26), rgba(var(--neon-cyan-rgb), .1) 55%, rgba(var(--neon-purple-rgb), .05)), var(--card-bg) !important; border-color: var(--card-border-feature) !important; } #scoreboard-screen #bbx .lb-head .all-picks-toggle { white-space: nowrap; } html:not(.pro) #scoreboard-screen #bbx .lb-head .lb-wk { font-size: .72em; margin-left: -4px; } #scoreboard-screen .section-heading .sec-ic { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 20px; height: 20px; margin-right: 0; font-size: 14px; line-height: 1; } #bbx .rankings-list .ranking-row.rank-hd .lb-sort { pointer-events: auto; } /* the header row ignores taps (styles.css); its sort buttons must not (Dec 30: none of them sorted) */ #bbx .rank-hd .lb-sort { cursor: pointer; position: relative; white-space: nowrap; } #bbx .rank-hd .lb-sort.on, #bbx .rank-hd .lb-sort.on b { color: var(--text) !important; } #bbx .rank-hd .lb-sar { position: absolute; left: 100%; top: 50%; transform: translateY(-50%); margin-left: 1px; text-decoration: none; font-size: .8em; line-height: 1; } #bbx .ps { margin: 4px 0 12px; border: 1px solid var(--card-border); border-radius: 10px; background: var(--card-bg); overflow: hidden; } #bbx .ps-h { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 9px 12px; border-bottom: 1px solid var(--card-border); } #bbx .ps-h b { font-family: 'Press Start 2P', monospace; font-size: 8px; letter-spacing: .08em; color: var(--neon-cyan); } html.pro #bbx .ps-h b { font-family: inherit; font-size: 12px; font-weight: 800; color: var(--text); } #bbx .ps-h span { font-size: 12px; color: var(--text-dim); white-space: nowrap; } #bbx .ps-h i { font-style: normal; font-weight: 800; color: var(--text); } #bbx .ps-r { display: grid; grid-template-columns: 24px minmax(0, 1fr) 54px 60px 40px; align-items: center; column-gap: 8px; width: 100%; min-height: 38px; padding: 2px 12px; border: 0; border-top: 1px solid rgba(255, 255, 255, .05); background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer; } #bbx .ps-r:first-of-type { border-top: 0; } #bbx .ps-r.hit { box-shadow: inset 3px 0 0 var(--neon-green) !important; } #bbx .ps-r.miss { box-shadow: inset 3px 0 0 var(--neon-pink) !important; } html.pro #bbx .ps-r.hit { box-shadow: inset 3px 0 0 var(--win) !important; } html.pro #bbx .ps-r.miss { box-shadow: inset 3px 0 0 var(--loss) !important; } html.pro #bbx .ps-pts.w { color: var(--win); } html.pro #bbx .ps-pts.l { color: var(--loss); } #bbx .ps-r.live:not(.hit):not(.miss), html.pro #bbx .ps-r.live:not(.hit):not(.miss) { box-shadow: inset 3px 0 0 var(--neon-cyan) !important; } #bbx .ps-lg { display: grid; place-items: center; width: 24px; height: 24px; } #bbx .ps-pk { display: flex; flex-direction: column; justify-content: center; min-width: 0; } #bbx .ps-pl { display: flex; align-items: baseline; gap: 6px; min-width: 0; } #bbx .ps-wait { margin: 0; padding: 16px 12px; text-align: center; } #bbx .ps-by .ps-con { color: var(--text-dim); } #bbx .ps-by .ps-con.alone { color: var(--arcade-gold); font-weight: 800; letter-spacing: .04em; } #bbx .ps-by { overflow: hidden; text-overflow: ellipsis; font-size: 10.5px; font-weight: 600; line-height: 1.2; color: var(--text-dim); white-space: nowrap; } #bbx .ps-by .w { color: var(--neon-green); } #bbx .ps-by .l { color: var(--neon-pink); } html.pro #bbx .ps-by .w { color: var(--win); } html.pro #bbx .ps-by .l { color: var(--loss); } #bbx .ps-pk b { font-size: 14px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; } #bbx .ps-pk b.ps-none { color: var(--text-dim); font-weight: 600; } #bbx .ps-pk em { display: inline-flex; align-items: center; gap: 3px; flex: none; font-style: normal; font-size: 12px; font-weight: 700; color: var(--neon-cyan); font-variant-numeric: tabular-nums; } #bbx .ps-lk { color: var(--arcade-gold); } #bbx .ps-vs { display: flex; align-items: center; gap: 4px; min-width: 0; font-size: 11.5px; color: var(--text-dim); white-space: nowrap; overflow: hidden; } #bbx .ps-vs img { flex: none; } #bbx .ps-vt { min-width: 0; overflow: hidden; text-overflow: ellipsis; } #bbx .ps-cfp { flex: none; margin-left: 2px; padding: 0; border: 0; background: none !important; font-style: normal; font-size: 9px; font-weight: 800; color: var(--arcade-gold); } #bbx .ps-st { font-size: 11px; color: var(--text-dim); white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; } #bbx .ps-st.live { color: var(--neon-cyan); font-weight: 700; } #bbx .ps-pts { display: flex; flex-direction: column; align-items: center; justify-content: center; justify-self: end; width: 40px; min-height: 22px; line-height: 1.1; font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--text); } #bbx .ps-pts small { font-size: 9px; font-weight: 700; color: var(--neon-pink); } #bbx .ps-pts.w { color: var(--neon-green); } #bbx .ps-pts.l { color: var(--neon-pink); } #bbx .ps-pts.z, #bbx .ps-pts.none { color: var(--text-dim); } #bbx .ps-pts.lw { color: rgba(var(--neon-green-rgb), .8); } #bbx .ps-pts.ll { color: rgba(var(--neon-pink-rgb), .8); } #bbx .ps-r.fin .ps-lg, #bbx .ps-r.fin .ps-pk b { opacity: .85; } #bbx .ps-r.fin.hit { background: rgba(var(--neon-green-rgb), .07); } #bbx .ps-r.fin.miss { background: rgba(var(--neon-pink-rgb), .06); } html.pro #bbx .ps-r.fin.hit { background: color-mix(in srgb, var(--win) 9%, transparent); } html.pro #bbx .ps-r.fin.miss { background: color-mix(in srgb, var(--loss) 8%, transparent); } #bbx .ps-pts.badge { flex-direction: row; align-items: center; justify-content: center; width: 40px; height: 22px; padding: 0; border-radius: 999px; font-size: 12.5px; white-space: nowrap; } #bbx .ps-pts.badge.w { color: var(--bg); background: var(--neon-green); } #bbx .ps-pts.badge.l { color: var(--neon-pink); background: rgba(var(--neon-pink-rgb), .12); box-shadow: inset 0 0 0 1px rgba(var(--neon-pink-rgb), .45); } #bbx .ps-pts.badge.z { color: var(--text-dim); box-shadow: inset 0 0 0 1px var(--card-border); } html.pro #bbx .ps-pts.badge.w { color: #0b0d12; background: var(--win); } html.pro #bbx .ps-pts.badge.l { color: var(--loss); background: color-mix(in srgb, var(--loss) 14%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--loss) 50%, transparent); } #bbx .ps-st b { font-size: 11px; font-weight: 800; } #bbx .ps-st b.w { color: var(--neon-green); } #bbx .ps-st b.l { color: var(--neon-pink); } html.pro #bbx .ps-st b.w { color: var(--win); } html.pro #bbx .ps-st b.l { color: var(--loss); } #bbx .ps-tb { padding: 8px 12px; border-top: 1px solid var(--card-border); font-size: 12px; color: var(--text-dim); } #bbx .ps-tb b { color: var(--text); } #bbx .bbx-ol { margin: 4px 2px 12px; padding: 12px 14px; border: 1px solid var(--card-border); border-radius: 10px; background: var(--card-bg); font-size: 14px; line-height: 1.5; color: var(--text); } #bbx .bb-apt td.pick-cell[data-bbgame], #bbx .bb-apt td.ap-tbc { cursor: pointer; } #bbx-sh .h2-wk { margin: 10px 0 4px; } .rs-wk { margin: 4px 0 8px; } .rs-wk button i { font-style: normal; opacity: .7; margin-left: 3px; font-variant-numeric: tabular-nums; } .rs-wk button:disabled { opacity: .35; } .rs-wsum { display: flex; align-items: baseline; gap: 12px; padding: 2px 4px 8px; font-size: 12px; color: var(--text-dim); font-variant-numeric: tabular-nums; } .rs-wsum b { color: var(--text); font-weight: 800; } .rs-wsum > b:first-child { letter-spacing: .06em; } #bbx .bbtb { margin-top: 6px; padding: 6px 10px 4px; border-top: 1px solid var(--card-border); } #bbx .bbtb-hd { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 0 6px; margin: 0 0 4px; background: none; border: 0; font: inherit; color: inherit; cursor: pointer; } #bbx .bbtb-k { font-size: 9px; font-weight: 800; letter-spacing: .1em; color: var(--text-dim); margin: 0; } #bbx .bbtb-cv { font-size: 9px; font-weight: 800; letter-spacing: .08em; color: var(--text-dim); } #bbx .bbtb-cv i { font-style: normal; margin-left: 2px; } #bbx .bbtb-g { display: flex; align-items: center; gap: 6px; min-height: 20px; padding: 0 6px; } #bbx .bbtb-tm { display: inline-flex; align-items: center; gap: 5px; min-width: 0; } #bbx .bbtb-tm b { font-size: 12px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; } #bbx .bbtb-tm img, #bbx .bbtb-tm i { flex: none; } #bbx .bbtb-tm i { font-style: normal; font-weight: 800; font-size: 12px; color: var(--text); font-variant-numeric: tabular-nums; } #bbx .bbtb-at { color: var(--text-dim); font-size: 11px; } #bbx .bbtb-tot, #bbx .bbtb-pend { margin-left: auto; } #bbx .bbtb-tot { display: inline-flex; align-items: baseline; gap: 5px; } #bbx .bbtb-tot small { font-size: 10px; letter-spacing: .08em; color: var(--text-dim); } #bbx .bbtb-tot b { font-size: 13px; font-weight: 800; color: var(--arcade-gold); font-variant-numeric: tabular-nums; } #bbx .bbtb-pend { flex: none; white-space: nowrap; font-size: 9px; font-weight: 800; letter-spacing: .1em; color: var(--text-dim); padding: 2px 7px; border: 1px solid var(--card-border); border-radius: 999px; } #bbx .bbtb-l { margin-top: 4px; display: grid; gap: 0; } #bbx .bbtb-r { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; min-height: 22px; padding: 0 6px; border-radius: 6px; font-size: 12px; } #bbx .bbtb-r.is-me { background: rgba(var(--neon-cyan-rgb), .08); } #bbx .bbtb-n { font-size: 10px; font-weight: 800; color: var(--text-dim); } #bbx .bbtb-r.p1 .bbtb-n { color: var(--arcade-gold); } #bbx .bbtb-r.p2 .bbtb-n, #bbx .bbtb-r.p3 .bbtb-n { color: var(--text); } #bbx .bbtb-who { font-weight: 700; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #bbx .bbtb-v { text-align: right; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums; } #bbx .bbtb-v small { font-weight: 600; color: var(--text-dim); } #bbx-sh .bbw-fut { margin-top: 14px; padding: 12px; border: 1px solid var(--card-border); border-radius: 10px; } #bbx-sh .bbw-futc { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; } #bbx-sh .bbw-futc button { padding: 7px 10px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text-dim); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; } #bbx-sh .bbw-futc button.on { color: var(--text); border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb), .1); } #bbx-sh .bbw-futr { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } #bbx-sh .bbw-futr span { display: flex; flex-direction: column; gap: 2px; } #bbx-sh .bbw-futr small { font-size: 10px; letter-spacing: .08em; color: var(--text-dim); } #bbx-sh .bbw-futr b { font-size: 18px; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums; } #bbx-sh .bbw-futr i { font-style: normal; color: var(--text-dim); font-weight: 400; } #bbx-sh .h2-wk button:disabled { opacity: .35; cursor: default; } #bbx .bb-apt th.ap-sort, #bbx .bbp-t .pot-row.head > [data-bbpsort] { cursor: pointer; } #bbx .bb-apt th.ap-sort.on, #bbx .bbp-t .pot-row.head > .on { color: var(--text) !important; } #bbx .ap-sar { text-decoration: none; margin-left: 1px; font-size: .85em; } #bbx .bbp-t { margin-top: 10px; } #bbx .bbp-t .pot-row > :nth-child(n+3) { display: flex; justify-content: flex-end; text-align: right; font-variant-numeric: tabular-nums; } #bbx .bbp-t .pot-row.head > span { font-size: 9px; font-weight: 700; letter-spacing: .06em; color: var(--text-dim); } #bbx .bbp-t .pot-row.head > span:nth-child(2) { text-align: left; } #bbx .bbp-t .bbp-wk { display: inline-block; margin-right: 3px; padding: 1px 5px; border-radius: 5px; font-style: normal; font-size: 10px; font-weight: 800; color: var(--bg); background: var(--arcade-gold); } #bbx .bbp-amt { font-size: 24px !important; margin: 6px 0 10px !important; } #bbx .bbp-g { display: grid; grid-template-columns: 42fr 29fr 29fr; border-top: 1px solid var(--card-border); } #bbx .bbp-c { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 8px 8px 0; } #bbx .bbp-c:first-child { padding-left: 0; } #bbx .bbp-c + .bbp-c { border-left: 1px solid var(--card-border); } #bbx .bbp-c > small { font-size: 10px; letter-spacing: .08em; color: var(--text-dim); font-weight: 600; } #bbx .bbp-c > b { font-size: 17px; line-height: 1.2; font-weight: 700; color: var(--text); font-variant-numeric: tabular-nums; } #bbx .bbp-ov { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-direction: column; gap: 3px; } #bbx .bbp-ov li { display: grid; grid-template-columns: 26px 38px minmax(0, 1fr); align-items: baseline; gap: 4px; font-size: 11.5px; } #bbx .bbp-ov i { font-style: normal; color: var(--text-dim); font-weight: 600; } #bbx .bbp-ov span { color: var(--text-dim); font-variant-numeric: tabular-nums; } #bbx .bbp-ov em { font-style: normal; font-weight: 700; color: var(--neon-cyan); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #bbx .bbp-st { margin: 4px 0 0; font-size: 11.5px; line-height: 1.3; color: var(--text-dim); } #bbx .bbp-st.lead { color: var(--neon-cyan); font-weight: 700; } #bbx .bbp-st.won { color: var(--arcade-gold); font-weight: 700; } #bbx .bb-apt th.manager-col { text-align: left !important; padding-left: 10px !important; } #bbx .bb-apt td.manager-col { padding-left: 10px !important; } #bbx .bb-apt .ap-place { margin-left: 4px; } #bbx .bb-apt .pick-mark { position: relative; display: block; width: fit-content; max-width: 100%; margin: 0 auto; } #bbx .bb-apt .pick-cell-logo { object-fit: contain; } #bbx .bb-apt .pick-cell .bb-pk-lk { position: absolute !important; top: -4px !important; right: -1px !important; left: auto !important; display: block; width: 11px; height: 12px; font-size: 0; line-height: 0; color: var(--arcade-gold); filter: drop-shadow(0 0 2px rgba(0, 0, 0, .9)); } #bbx .bb-apt .pick-cell .bb-pk-lk.lk-up, #bbx .bb-apt .pick-cell .bb-pk-lk.lk-hit { color: var(--neon-green); } #bbx .bb-apt .pick-cell .bb-pk-lk.lk-dn, #bbx .bb-apt .pick-cell .bb-pk-lk.lk-miss { color: var(--neon-pink); } html #scoreboard-screen #bbx .bb-apt th:last-child, html #scoreboard-screen #bbx .bb-apt td:last-child { padding-right: 12px !important; padding-left: 6px !important; } html #scoreboard-screen #bbx .bb-apt th:last-child { width: 34px !important; } html #scoreboard-screen #bbx .bb-apt th:nth-last-child(2) { width: 34px !important; } html #scoreboard-screen #bbx .bb-apt th:nth-last-child(2), html #scoreboard-screen #bbx .bb-apt td:nth-last-child(2) { padding-right: 6px !important; padding-left: 6px !important; white-space: nowrap; } #bbx .bb-apth .bb-apcfp { display: block; margin-top: 2px; font-style: normal; font-size: 7px; font-weight: 800; letter-spacing: .04em; line-height: 1.2; color: var(--arcade-gold); white-space: nowrap; } #bbx .scorebug .bug-team { display: flex; align-items: baseline; gap: 4px; min-width: 0; } #bbx .scorebug .bug-rk { position: absolute; right: -6px; bottom: -4px; z-index: 1; min-width: 11px; height: 11px; padding: 0 2px; box-sizing: border-box; background: none; box-shadow: none; font-style: normal; font-size: 9px; line-height: 11px; font-weight: 800; text-align: center; color: var(--text); text-shadow: 0 0 2px rgba(0, 0, 0, .95), 0 0 4px rgba(0, 0, 0, .9), 1px 1px 0 rgba(0, 0, 0, .9), -1px -1px 0 rgba(0, 0, 0, .9); font-variant-numeric: tabular-nums; } #bbx .scorebug .bug-team .tm-nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #bbx .bug-fav.bug-pk { color: var(--text) !important; white-space: nowrap; } #bbx .bug-fav.bug-pk b { margin-left: 1px; font-size: .78em; font-weight: 800; letter-spacing: .04em; color: var(--neon-cyan); } html.pro #bbx .bug-fav.bug-pk b { color: rgb(143, 184, 255); } #bbx .bug-head .stake.pending { color: var(--text) !important; border-color: rgba(255, 255, 255, .5) !important; background: rgba(255, 255, 255, .1) !important; opacity: 1 !important; } #bbx .bug-head .stake.pending .stake-u { opacity: .85; } #bbx .bug-head .bug-status { color: rgba(255, 255, 255, .8) !important; } #bbx .scorebug.is-live .bug-head .bug-status { color: var(--live, var(--neon-cyan)) !important; } #bbx .scorebug i.lk.bug-lk { position: static !important; flex: none; display: inline-grid; place-items: center; margin: 0 4px 0 auto; color: var(--arcade-gold); line-height: 0; font-size: 0; width: 13px; height: 15px; filter: none; } #bbx .scorebug i.lk.bug-lk svg { width: 13px; height: 15px; } #bbx .scorebug i.lk.bug-lk + .stake { margin-left: 0 !important; } #bbx .scorebug.lk .bug-head > :last-child { margin-right: 0 !important; } #bbx .scorebug .bug-mark, html:not(.pro) #bbx .scorebug .bug-mark { position: relative; display: grid; place-items: center; width: 18px !important; height: 18px !important; align-self: center; } #bbx .scorebug .bug-mark .bug-logo, html:not(.pro) #bbx .scorebug .bug-mark .bug-logo { width: 18px !important; height: 18px !important; object-fit: contain; } html:not(.pro) #bbx .scorebug .bug-row { grid-template-columns: 18px minmax(0, 1fr) max-content max-content !important; column-gap: 7px; } #bbx .bbx-bugs .bug-row, html.pro #bbx .bbx-bugs .bug-row { align-items: center; } #bbx .bbx-bugs .scorebug, html.pro #bbx .bbx-bugs .scorebug { padding-top: 5px !important; padding-bottom: 5px !important; gap: 1px !important; } #bbx .bbx-bugs .bug-row, html.pro #bbx .bbx-bugs .bug-row { min-height: 20px !important; padding-top: 0 !important; padding-bottom: 0 !important; } #bbx .bbx-bugs .bug-grid { gap: 8px !important; } #bbx .bbx-sws .bbx-w { display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 5px; white-space: nowrap; } #bbx .bbx-sws .bbx-w b { display: inline-flex; align-items: center; } #bbx .bbx-sws .bbx-w { position: relative; overflow: visible !important; } #bbx .bbx-sws .bbx-w.live b::before { position: absolute; top: -4px; right: -4px; width: 8px !important; height: 8px !important; margin: 0 !important; vertical-align: 0 !important; box-shadow: 0 0 0 2px var(--bg), 0 0 6px var(--live, var(--arcade-gold)) !important; z-index: 1; } html.blitz .ask-fab b, html.pro.blitz .ask-fab b { display: inline-flex !important; } html.blitz .ask-fab, html.pro.blitz .ask-fab { right: 6px !important; left: auto !important; padding: 4px !important; gap: 0 !important; font-size: 0 !important; } #bbx .scorebug i.lk.bug-lk.lk-up, #bbx .scorebug i.lk.bug-lk.lk-hit { color: var(--neon-green); } #bbx .scorebug i.lk.bug-lk.lk-dn, #bbx .scorebug i.lk.bug-lk.lk-miss { color: var(--neon-pink); } #bbx .bug-lk svg { display: block; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .6)); } #bbx .scorebug .bug-bowl { display: inline-flex; align-items: center; flex: none; } #bbx .scorebug .bug-bowl:empty { display: none; } /* The CFP logo as one solid gold shape (any color in, gold out). */ #bbx .scorebug .bug-bowl.cfp img { height: 20px; width: auto; max-width: 30px; object-fit: contain; margin-right: 0; filter: brightness(0) saturate(100%) invert(84%) sepia(41%) saturate(1006%) hue-rotate(352deg) brightness(102%); } #bbx .scorebug .bug-bowl.cfp { color: var(--arcade-gold); margin-right: 4px; filter: drop-shadow(0 0 3px rgba(var(--arcade-gold-rgb), .35)); } html.pro #bbx .scorebug .bug-bowl.cfp { filter: none; } #bbx .scorebug .bug-bowl img { height: 18px; width: 26px; object-fit: contain; object-position: left center; margin-right: 4px; } #bbx .bbx-wfin { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--card-border); background: linear-gradient(90deg, rgba(var(--arcade-gold-rgb), .1), transparent 70%); } #bbx .bbx-wfin-k { font-family: 'Press Start 2P', monospace; font-size: 7px; line-height: 1.4; letter-spacing: .06em; color: var(--arcade-gold); white-space: nowrap; } #bbx .bbx-wfin-w { display: flex; flex-direction: column; gap: 2px; min-width: 0; } #bbx .bbx-wfin-w b { font-size: 14px; font-weight: 800; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #bbx .bbx-wfin-w small { font-size: 11px; color: var(--text-dim); line-height: 1.3; } #bbx .bbx-wfin-p { font-style: normal; font-weight: 800; font-size: 15px; color: var(--arcade-gold); white-space: nowrap; } #bbx .rankings-list.nolive .rank-live, html.pro #bbx .rankings-list.nolive .ranking-row .rank-live { display: none !important; }
#bbx-sh .bbw-tie { margin: 6px 0 0; font-size: 12.5px; color: var(--text-dim); } #bbx-sh .bbw-tie b { color: var(--arcade-gold); } #bbx-sh .bbw-scope { padding: 0; margin: 0 0 12px; background: none; border: 0; } #bbx-sh .bbw-st li b { display: flex; align-items: baseline; gap: 6px; min-width: 0; white-space: nowrap; } #bbx-sh .bbw-st .bbw-tbn { font-size: 11px; font-weight: 600; color: var(--text-dim); } #bbx-sh .bbw-st .bbw-tbn.win { color: var(--arcade-gold); }
#bbx-sh .bbw-st .bbw-wp { font-style: normal; text-align: right; font-weight: 700; color: var(--text-dim); font-variant-numeric: tabular-nums; }
#bbx-sh .bbw-st li.me b, #bbx-sh .bbw-st li.me .bbw-wp { color: var(--neon-cyan); }
#bbx-sh .bbw-ob button { position: relative; justify-content: center; min-height: 48px; } #bbx-sh .bbw-ob button.now:not(.on) { border-color: rgba(var(--neon-cyan-rgb), .6); }
#bbx-sh .bbw-ob .bbw-pts { position: absolute; top: -7px; right: 6px; padding: 0 5px; border-radius: 6px; background: var(--bg2); border: 1px solid rgba(var(--neon-green-rgb), .5); color: var(--neon-green); font-style: normal; font-size: 10px; font-weight: 800; line-height: 14px; } #bbx-sh .bbw-more, #bbx-sh .bbw-clear, #bbx-sh .bbw-try { margin: 6px 0 0; padding: 5px 10px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--neon-cyan); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; } #bbx-sh .bbw-clear { margin: 0 0 0 8px; padding: 2px 8px; font-size: 10px; } #bbx-sh .bbw-path { margin: 12px 0; padding: 10px 12px; border: 1px solid rgba(var(--neon-cyan-rgb), .35); border-radius: 10px; } #bbx-sh .bbw-bw { display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; margin: 6px 0; } #bbx-sh .bbw-bw span { display: flex; flex-direction: column; } #bbx-sh .bbw-bw small { font-size: 10px; letter-spacing: .06em; color: var(--text-dim); } #bbx-sh .bbw-bw b { font-size: 18px; } #bbx-sh .bbw-sub { margin: 8px 0 4px; font-size: 11px; font-weight: 700; letter-spacing: .06em; color: var(--text-dim); text-transform: uppercase; } #bbx-sh .bbw-root { list-style: none; margin: 0; padding: 0; } #bbx-sh .bbw-root li { display: grid; grid-template-columns: 1fr auto auto; grid-template-areas: "b e s" "m e s"; column-gap: 10px; align-items: center; padding: 6px 0; border-top: 1px solid rgba(255, 255, 255, .06); } #bbx-sh .bbw-root b { grid-area: b; font-size: 13px; } #bbx-sh .bbw-root small { grid-area: m; font-size: 11px; color: var(--text-dim); } #bbx-sh .bbw-root em { grid-area: e; font-style: normal; font-weight: 700; color: var(--neon-green); } #bbx-sh .bbw-root button { grid-area: s; padding: 3px 9px; border-radius: 7px; border: 1px solid var(--card-border); background: none; color: var(--neon-cyan); font: inherit; font-size: 11px; font-weight: 700; } #bbx-sh .bbw-note { margin: 8px 0 0; font-size: 11px; color: var(--text-dim); } #bbx-sh .bbw-who { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 12px; color: var(--text-dim); } #bbx-sh .bbw-who select, #bbx-sh .bbw-h2p select { padding: 5px 8px; border-radius: 8px; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text); font: inherit; font-size: 13px; font-weight: 700; } #bbx-sh .bbw-gk { display: flex; align-items: center; gap: 8px; margin-top: 14px; } #bbx-sh .bbw-gk small { margin-left: auto; color: var(--text-dim); letter-spacing: .04em; }
#bbx-sh .bbw-top { position: sticky; top: 0; z-index: 2; background: var(--bg2); padding-bottom: 6px; box-shadow: 0 8px 10px -8px rgba(0, 0, 0, .6); }
#bbx-sh .bbw-hint { margin: 2px 0 4px; font-size: 12px; color: var(--text-dim); }
#bbx-sh .bbw-path { margin-top: 16px; }
#bbx-sh .bbw-st li s { font-size: 11px; } #bbx-sh .bbw-st .bbw-wp { font-size: 13px; } #bbx-sh .bbw-g { padding: 8px 0; border-top: 1px solid rgba(255, 255, 255, .06); } #bbx-sh .bbw-gh { display: flex; justify-content: space-between; align-items: center; gap: 8px; } #bbx-sh .bbw-gh b { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; } #bbx-sh .bbw-gh u { text-decoration: none; color: var(--text-dim); font-weight: 400; } #bbx-sh .bbw-gh small { font-size: 11px; color: var(--text-dim); white-space: nowrap; } #bbx-sh .bbw-my { display: block; font: inherit; font-style: normal; font-size: 11px; color: var(--neon-cyan); margin-top: 2px; padding: 2px 0; background: none; border: 0; cursor: pointer; text-align: left; } #bbx-sh .bbw-my.on { color: var(--neon-green); } #bbx-sh .bbw-ob { display: flex; gap: 6px; margin-top: 6px; } #bbx-sh .bbw-ob button { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 6px 4px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text); font: inherit; cursor: pointer; } #bbx-sh .bbw-ob button b { font-size: 12px; } #bbx-sh .bbw-ob button small { font-size: 10px; color: var(--text-dim); } #bbx-sh .bbw-ob button.pays { border-color: rgba(var(--neon-green-rgb), .35); } #bbx-sh .bbw-ob button.ideal { border-color: var(--arcade-gold) !important; box-shadow: inset 0 0 0 1px rgba(var(--arcade-gold-rgb), .35); } #bbx-sh .bbw-best, #bbx-sh .bbw-bestk { font-style: normal; font-size: 8px; font-weight: 800; letter-spacing: .06em; color: var(--bg); background: var(--arcade-gold); border-radius: 4px; padding: 1px 4px; } #bbx-sh .bbw-best { position: absolute; top: -7px; left: 6px; } #bbx-sh .bbw-ob button.on { border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb), .12); } #bbx-sh .bbw-h2p { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 0 0 10px; } #bbx-sh .bbw-h2p i { font-style: normal; color: var(--text-dim); font-weight: 700; } #bbx .bb-apt th.bb-apth { padding-left: 0; padding-right: 0; vertical-align: bottom; } #bbx .bb-apt .bb-aps { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; } #bbx .bb-apt .bb-aps img { width: 14px; height: 14px; object-fit: contain; display: block; margin: 0; } #bbx .bb-apt .pick-cell { position: relative; } #bbx .bb-apt .pick-cell i.lk.bb-pk-lk { position: absolute; top: 1px; right: 0; width: 10px; height: 10px; font-style: normal; font-size: 7px; line-height: 10px; background-color: transparent; z-index: 1; } #bbx .bb-apw { margin-top: 6px; } #bbx .cd-chip.soon { color: var(--text-dim); border-color: var(--card-border); background: none; } #rank-sheet .rs-vs.bb-path, html.pro #rank-sheet .rs-vs.bb-path { color: #1a0a00 !important; background: linear-gradient(180deg, #ffe45e, var(--arcade-gold)) !important; border-color: transparent !important; font-family: inherit !important; font-size: 13px !important; font-weight: 800 !important; letter-spacing: .04em !important; line-height: 1 !important; width: auto !important; min-width: 64px; padding: 9px 14px !important; border-radius: 999px !important; box-shadow: 0 0 10px rgba(var(--arcade-gold-rgb), .35); } #bbx .bb-chev { flex: none; margin-left: 4px; font-style: normal; font-size: 16px; line-height: 1; color: var(--text-dim); opacity: .55; } #bbx .rank-hd .bb-chev, #bbx .bb-out .bb-chev { visibility: hidden; } #bbx .bbx-hint { margin: 8px 0 0; font-size: 12px; color: var(--text-dim); } #bbx .bbx-hint + .bbx-ties { margin-top: 2px; } #rank-sheet .rs-name small.bb-sub { display: block; white-space: normal; line-height: 1.35; cursor: pointer; }
#rank-sheet .bb-hid { padding: 14px 4px; text-align: center; } #rank-sheet .bb-hid p { margin: 12px 0 0; font-size: 12px; color: var(--text-dim); }
#rank-sheet .bb-hid-st { display: flex; justify-content: center; flex-wrap: wrap; } #rank-sheet .bb-hid-st span { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 0 12px; border-left: 1px solid rgba(255, 255, 255, .08); } #rank-sheet .bb-hid-st span:first-child { border-left: 0; }
#rank-sheet .bb-hid-st b { font-family: 'Press Start 2P', monospace; font-size: 13px; color: var(--text); } #rank-sheet .bb-hid-st small { font-size: 9px; letter-spacing: .08em; color: var(--text-dim); } #rank-sheet .bb-sub .bb-champ-l { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; } #rank-sheet .bb-sub .bb-champ-l:empty { display: none; } #rank-sheet .bb-sub .bb-champ { display: inline-flex; vertical-align: -2px; font-size: inherit; gap: 3px; } #rank-sheet .bb-sub .bb-champ img { width: 13px !important; height: 13px !important; } html.blitz #sh2h-open { display: none !important; } #bbx .game-card { margin-bottom: 0; } #bbx .games-list { display: flex; flex-direction: column; gap: 12px; } html:not(.phone) #picks-screen #bbx .games-list, html:not(.phone) #bbx .games-list { display: flex; flex-direction: column; max-width: 720px; margin: 0 auto; } #bbx .games-list > .game-card { min-width: 0; width: 100%; box-sizing: border-box; }
#bbx .game-meta-right em[class^="bbx-x"] { font-style: normal; font-family: 'Press Start 2P', monospace; font-size: 8.5px; line-height: 1; padding: 4px 6px; border-radius: 6px; color: var(--neon-cyan); border: 1px solid rgba(var(--neon-cyan-rgb), .4); }
#bbx .game-meta-right em.bbx-x2 { color: var(--text); border-color: var(--card-border-feature); background: rgba(var(--neon-purple-rgb), .14); }
#bbx .game-meta-right em.bbx-x3 { color: var(--arcade-gold); border-color: var(--arcade-gold); }
#bbx .bbx-auto { margin: 8px 0 0; font-size: 11.5px; color: var(--text-dim); text-align: center; }
#bbx .bbx-tbd .bbx-none { margin: 10px 0 2px; text-align: center; }
#bbx .hz-mid > :not(.hz-at):not(.bbm-saved) { display: none; }
.bbx.bbx-inline { position: static; inset: auto; z-index: auto; display: block; padding-top: 0; background: none; }
.bbx.bbx-inline .bbx-body { overflow: visible; padding: 0 0 16px; }
#bbx .bbx-sr { display: grid; grid-template-columns: 1fr; gap: 4px; margin-bottom: 8px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); }
#bbx .bbx-sr.live { border-color: var(--live, var(--neon-cyan)); }
#bbx .bbx-sn { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-dim); } #bbx .bbx-sn em { font-style: normal; font-size: 10.5px; font-weight: 700; }
#bbx .bbx-st2 { display: flex; align-items: center; gap: 8px; } #bbx .bbx-st2 b { flex: 1; font-size: 15px; font-weight: 600; } #bbx .bbx-st2 i { font-style: normal; font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
#bbx .bbx-st2.w b, #bbx .bbx-st2.w i { color: var(--text); } #bbx .bbx-sr .bbx-st2:not(.w) b { color: var(--text); }
#bbx .bbx-sl { width: 24px; height: 24px; object-fit: contain; flex: none; }
#bbx .bbx-sr > small { font-size: 11.5px; color: var(--text-dim); }
#bbx .bbx-cd, #bbx .bbx-ps, #bbx .bbx-bar { margin-bottom: 12px; } #bbx .bbx-tk { margin-bottom: 10px; }
/* Pinned under the app header (its height in --bb-hdr) so it's always in view. */
#bbx .bbx-tk { position: sticky; top: var(--bb-hdr, 0px); z-index: 30; display: flex; align-items: stretch; height: 26px; border-top: 1px solid var(--card-border); border-bottom: 1px solid var(--card-border); background: linear-gradient(90deg, rgba(var(--neon-cyan-rgb), .07), transparent 45%), var(--bg, #0a0a1a); overflow: hidden; }
/* Desktop: a card in the column. Phone: edge to edge, flush with the screen. */
html:not(.phone) #bbx .bbx-tk { border: 1px solid var(--card-border); border-radius: 10px; }
html.phone #bbx .bbx-tk { margin-left: -16px; margin-right: -16px; } /* the screen's 16px gutter, so it runs edge to edge (beside the notch in landscape) */
/* The pinned tag: your place and points stay put while the rest goes by. */
#bbx .tk-tag { flex: none; z-index: 1; display: flex; align-items: center; gap: 4px; padding: 0 6px 0 8px; background: linear-gradient(90deg, rgba(var(--neon-cyan-rgb), .16), rgba(var(--neon-cyan-rgb), .06)); border-right: 1px solid rgba(var(--neon-cyan-rgb), .35); color: var(--neon-cyan); white-space: nowrap; }
html:not(.phone) #bbx .tk-tag { padding-left: 8px; }
#bbx .tk-tag small { margin-left: 1px; font-size: 8px; font-weight: 600; opacity: .7; letter-spacing: .02em; }
#bbx .tk-tag b { font-family: "Press Start 2P", monospace; font-size: 8px; font-weight: 400; letter-spacing: .02em; line-height: 1; padding-top: 1px; }
#bbx .tk-tag span { font-size: 11px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; color: var(--text); }
#bbx .tk-tag.neg span { color: var(--neon-pink); }
#bbx .tk-vp { position: relative; flex: 1; min-width: 0; overflow: hidden; touch-action: pan-y; cursor: grab; -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 6px, #000 calc(100% - 14px), transparent); mask-image: linear-gradient(90deg, transparent 0, #000 6px, #000 calc(100% - 14px), transparent); user-select: none; -webkit-user-select: none; }
#bbx .tk-track { position: absolute; left: 0; top: 0; bottom: 0; display: flex; align-items: center; white-space: nowrap; will-change: transform; }
#bbx .tk-set { display: inline-flex; align-items: center; }
#bbx .tk-i { display: inline-flex; align-items: baseline; gap: 5px; padding: 0 2px; }
#bbx .tk-i i { font-style: normal; font-family: "Press Start 2P", monospace; font-size: 7px; letter-spacing: .04em; opacity: .75; }
#bbx .tk-lg { width: 12px; height: 12px; object-fit: contain; margin-right: 3px; vertical-align: -1px; }
#bbx .tk-i b { font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; }
#bbx .tk-i.you { color: var(--neon-cyan); } #bbx .tk-i.you.neg b { color: var(--neon-pink); }
/* Color with meaning: cyan you / info, green right, pink wrong or lost,
   amber needs you, gold the leader and your bracket. */
#bbx .tk-i.live { color: var(--neon-cyan); } #bbx .tk-i.up { color: var(--neon-green); } #bbx .tk-i.down { color: var(--neon-pink); } #bbx .tk-i.due { color: var(--neon-yellow); } #bbx .tk-i.lead, #bbx .tk-i.brk { color: var(--arcade-gold); }
#bbx [data-tkgo] { cursor: pointer; } #bbx .tk-i[data-tkgo] { border-radius: 4px; } #bbx .tk-i[data-tkgo]:active, #bbx .tk-tag[data-tkgo]:active { background: rgba(255, 255, 255, .08); }
#bbx .tk-i b s { text-decoration: none; opacity: .55; font-weight: 400; margin: 0 2px; } #bbx .tk-i b .tk-w { color: var(--neon-green); }
#bbx .game-card .tm-rk.off { right: auto; left: calc(100% - 3px); bottom: 1px; } /* snug at the logo's corner, clear of the name below */
/* Tablets and desktops (never a phone): Scores in two columns, the
   scoreboard left and standings, brackets and the pot right, all picks
   across the bottom; Picks in one centered column whose edges all line up. */
@media (min-width: 980px) {
  html:not(.phone) #bbx .sc-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(340px, 1fr); grid-template-areas: "board lb" "board more" "ap ap"; column-gap: 20px; align-items: start; }
  html:not(.phone) #bbx .sc-board { grid-area: board; } html:not(.phone) #bbx .sc-lb { grid-area: lb; } html:not(.phone) #bbx .sc-ap { grid-area: ap; } html:not(.phone) #bbx .sc-more { grid-area: more; }
  html:not(.phone) #bbx .sc-board .bug-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
  html:not(.phone) #bbx .t-picks > :not(.bbx-tk), html:not(.phone) #bbx .t-ticket > :not(.bbx-tk), html:not(.phone) #bbx .t-rules > :not(.bbx-tk) { max-width: 760px; margin-left: auto; margin-right: auto; }
  html:not(.phone) #bbx .t-picks .games-list { max-width: 760px !important; width: 100%; }
  html:not(.phone) #bbx .sc-lb > :first-child { margin-top: 0; }
}
#bbx .rank-wk { flex: none; min-width: 30px; text-align: right; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--text-dim); }
#bbx .rank-hd .rank-wk { font-family: 'Press Start 2P', monospace; font-size: 6px; font-weight: 400; letter-spacing: .1em; color: rgba(255, 255, 255, .32); }
html.pro #bbx .rank-hd .rank-wk { font-family: inherit; font-size: 11px; font-weight: 600; letter-spacing: .06em; color: var(--t3); }
#bbx .tk-sep { width: 1px; height: 10px; margin: 0 11px; background: rgba(255, 255, 255, .14); }
#bbx .bbx-tk { transition: border-color .2s, box-shadow .2s; } #bbx .bbx-tk.paused { border-color: rgba(var(--neon-cyan-rgb), .55); } #bbx .bbx-tk.paused .tk-tag { border-right-color: var(--neon-cyan); }
#bbx .bbx-bl { display: flex; align-items: center; gap: 10px; width: 100%; margin: 0 0 12px; padding: 4px 2px; border: 0; background: none; color: var(--text-dim); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
#bbx .bbx-bl img { width: 30px; height: 30px; object-fit: contain; } #bbx .bbx-bl span { flex: 1; } #bbx .bbx-bl b { color: var(--text); font-weight: 600; } #bbx .bbx-bl em { font-style: normal; white-space: nowrap; color: var(--text-dim); }
#bbx .bbx-bl.due { padding: 10px 12px; border-radius: 10px; border: 1px solid var(--arcade-gold); } #bbx .bbx-bl.due b, #bbx .bbx-bl.due em { color: var(--arcade-gold); }
#bbx .bbx-back { margin-bottom: 12px; padding: 8px 12px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
#bbx .tiebreaker-card { margin-top: 4px; }
#bbx .bbx-add { display: block; width: 100%; margin-bottom: 12px; padding: 11px; border-radius: 10px; border: 1px dashed var(--card-border); background: none; color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
#bbx .bbx-bwh { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 10px; } #bbx .bbx-bwh b { font-size: 16px; } #bbx .bbx-bwh small { font-size: 12px; color: var(--text-dim); }
#bbx .bbx-bw { display: grid; grid-template-columns: 1fr auto 24px; gap: 10px; align-items: center; width: 100%; margin-bottom: 8px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
#bbx .bbx-bw b { display: block; font-size: 14px; } #bbx .bbx-bw small { display: block; margin-top: 2px; font-size: 11.5px; color: var(--text-dim); }
#bbx .bbx-bw-mu { font-size: 12.5px; text-align: right; } #bbx .bbx-bw-mu em { display: block; font-style: normal; white-space: nowrap; } #bbx .bbx-bw i { font-style: normal; font-size: 16px; font-weight: 700; color: var(--text-dim); text-align: center; }
#bbx .bbx-bw.on { border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb), .1); } #bbx .bbx-bw.on i { color: var(--neon-cyan); }
#bbx .bbx-bwb { position: sticky; bottom: 0; display: grid; grid-template-columns: 1fr 2fr; gap: 8px; padding: 10px 0; background: var(--bg); } #bbx .bbx-bwb .bbx-save { margin: 0; }
#bbx .bbk-rs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 4px 0 10px; }
#bbx .bbk-r { padding: 8px 2px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text-dim); font: inherit; font-size: 9.5px; font-weight: 700; letter-spacing: .04em; cursor: pointer; }
#bbx .bbk-r.on { border-color: var(--neon-cyan); color: var(--neon-cyan); } #bbx .bbk-r.done:not(.on) { color: var(--neon-green); }
#bbx .bbk-win { overflow: hidden; margin: 0 0 12px; }
#bbx .bbk { display: flex; width: 400%; transition: transform .35s cubic-bezier(.2, .9, .3, 1); }
#bbx .bbk-c { display: flex; flex-direction: column; flex: 0 0 25%; min-width: 0; padding: 0 1px; box-sizing: border-box; }
#bbx .bbk-c:not(.cur) .bbk-g { opacity: .85; }
@media (prefers-reduced-motion: reduce) { #bbx .bbk { transition: none; } }
#bbx .bbk-h { margin-bottom: 6px; text-align: center; font-size: 9.5px; font-weight: 700; letter-spacing: .08em; color: var(--text-dim); }
#bbx .bbk-gs { flex: 1; display: flex; flex-direction: column; justify-content: flex-start; gap: 12px; }
#bbx .bbk-g { display: grid; grid-template-columns: minmax(0, 1fr) 92px; gap: 6px; align-items: stretch; padding: 6px; border-radius: 12px; border: 1px solid var(--card-border); background: var(--card-bg); }
#bbx .bbk-t { display: flex; align-items: center; gap: 10px; min-width: 0; height: 48px; padding: 0 10px; border-radius: 6px; border: 1px solid transparent; background: none; color: var(--text); font: inherit; cursor: pointer; }
#bbx .bbk-t i { flex: none; width: 20px; font-style: normal; font-size: 13px; font-weight: 700; color: var(--neon-cyan); }
#bbx .bbk-t .bbt-lg { width: 32px; height: 32px; }
#bbx .bbk-t b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 16px; font-weight: 600; text-align: left; }
#bbx .bbk-t.on { border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb), .14); } #bbx .bbk-t.out { opacity: .45; }
#bbx .bbk-t.tbd { cursor: default; } #bbx .bbk-t.tbd b { color: var(--text-dim); text-align: center; }
#bbx .bbk-pair { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
#bbx .bbk-nx { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 6px 4px; border-radius: 10px; border: 1px dashed var(--card-border); text-align: center; }
#bbx .bbk-nx::before { content: ""; position: absolute; left: -7px; top: 50%; width: 7px; border-top: 1px solid var(--card-border); }
#bbx .bbk-nx em { font-style: normal; font-size: 9px; font-weight: 700; letter-spacing: .08em; color: var(--text-dim); }
#bbx .bbk-nx small { font-size: 10px; color: var(--text-dim); } #bbx .bbk-nx .bbt-lg { width: 30px; height: 30px; }
#bbx .bbk-nx b { font-size: 12px; font-weight: 700; } #bbx .bbk-nx b i { font-style: normal; color: var(--neon-cyan); } #bbx .bbk-nx b.tbd { font-weight: 600; color: var(--text-dim); }
#bbx .bbk-nx.champ { border-color: var(--arcade-gold); } #bbx .bbk-nx.champ em { color: var(--arcade-gold); }
#bbx .bbk-rc { margin-top: 4px; padding: 12px; border-radius: 12px; border: 1px solid var(--card-border); background: var(--card-bg); } #bbx .bbk-rc .bbx-k { margin-top: 0; }
#bbx .bbk-rc-r { display: grid; grid-template-columns: 82px 1fr; gap: 8px; align-items: center; padding: 6px 0; border-top: 1px solid rgba(255, 255, 255, .06); }
#bbx .bbk-rc-r em { font-style: normal; font-size: 9.5px; font-weight: 700; letter-spacing: .08em; color: var(--text-dim); } #bbx .bbk-rc-r > span { display: flex; flex-wrap: wrap; gap: 6px; }
#bbx .bbk-rc-t { display: inline-flex; align-items: center; gap: 4px; padding: 3px 6px; border-radius: 6px; background: rgba(255, 255, 255, .04); } #bbx .bbk-rc-t .bbt-lg { width: 20px; height: 20px; }
#bbx .bbk-rc-t i { font-style: normal; font-size: 10px; font-weight: 700; color: var(--neon-cyan); } #bbx .bbk-rc-t b { font-size: 12px; }
#bbx .bbk-champ { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 8px; border-radius: 8px; border: 1px dashed var(--arcade-gold); }
#bbx .bbk-champ.on { border-style: solid; box-shadow: 0 0 14px rgba(255, 210, 63, .3); } #bbx .bbk-champ b { font-size: 18px; } #bbx .bbk-champ small { font-size: 11px; font-weight: 700; color: var(--arcade-gold); } #bbx .bbk-champ .bbt-lg { width: 64px; height: 64px; }
#bbx .bbt-half { margin-top: 6px; }
#bbx .bbt-pod { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: center; margin-bottom: 8px; padding: 8px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); }
#bbx .bbt-bye { display: flex; flex-direction: column; gap: 3px; } #bbx .bbt-bye small { padding-left: 30px; font-size: 9.5px; letter-spacing: .08em; color: var(--text-dim); }
#bbx .bbt-r1 { display: flex; flex-direction: column; gap: 6px; padding-left: 10px; border-left: 2px solid var(--card-border); }
#bbx .bbt-t { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 8px; border-radius: 8px; border: 1px solid transparent; background: rgba(255, 255, 255, .03); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
#bbx .bbt-t i { width: 16px; font-style: normal; font-size: 11px; font-weight: 700; color: var(--neon-cyan); } #bbx .bbt-t b { flex: 1; min-width: 0; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; }
#bbx .bbt-t u { text-decoration: none; font-size: 9px; font-weight: 700; color: var(--neon-cyan); white-space: nowrap; }
#bbx .bbt-t.on { border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb), .12); }
#bbx .bbt-lg { width: 22px; height: 22px; flex: none; object-fit: contain; }
#bbx .bbt-final { margin: 12px 0; padding: 10px; border-radius: 12px; border: 1px solid var(--arcade-gold); background: rgba(255, 210, 63, .05); }
#bbx .bbt-fs { display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; }
#bbx .bbt-vs { font-size: 11px; font-weight: 700; color: var(--text-dim); }
#bbx .bbt-f { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text); font: inherit; cursor: pointer; }
#bbx .bbt-f .bbt-lg { width: 34px; height: 34px; } #bbx .bbt-f b { font-size: 13px; } #bbx .bbt-f em { font-style: normal; font-size: 10.5px; font-weight: 700; color: var(--text-dim); }
#bbx .bbt-f.on { border-color: var(--arcade-gold); box-shadow: 0 0 14px rgba(255, 210, 63, .3); } #bbx .bbt-f.on em { color: var(--arcade-gold); }
#bbx .bbt-f.empty { justify-content: center; min-height: 74px; font-size: 11.5px; color: var(--text-dim); text-align: center; cursor: default; }
/* Bracket: gold is the bracket's color (weekly picks stay blue). */
#bbx .bbk-top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-bottom: 10px; } #bbx .bbk-top b { font-size: 15px; letter-spacing: .06em; color: var(--arcade-gold); }
#bbx .bbk-back { justify-self: start; padding: 4px 0; border: 0; background: none; color: var(--text-dim); font: inherit; font-size: 14px; cursor: pointer; }
#bbx .bbk-ttl { display: flex; justify-content: space-between; align-items: baseline; } #bbx .bbk-ttl b { font-size: 22px; } #bbx .bbk-ttl span { font-size: 18px; font-weight: 700; color: var(--arcade-gold); }
#bbx .bbk-bar { height: 5px; margin: 10px 0 8px; border-radius: 3px; background: var(--card-border); overflow: hidden; } #bbx .bbk-bar i { display: block; height: 100%; background: var(--arcade-gold); border-radius: 3px; transition: width .3s; }
#bbx .bbk-meta { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--text-dim); margin-bottom: 12px; }
#bbx .bbk-r { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 2px; font-size: 12px; font-weight: 500; letter-spacing: 0; }
#bbx .bbk-r b { font-size: 12.5px; font-weight: 600; } #bbx .bbk-r.on { border-color: var(--arcade-gold); color: var(--arcade-gold); background: rgba(255, 210, 63, .06); } #bbx .bbk-r.done:not(.on) { color: var(--text); }
#bbx .bbk-sec { display: flex; justify-content: space-between; align-items: baseline; margin: 4px 0 10px; } #bbx .bbk-sec b { font-size: 17px; } #bbx .bbk-sec em { font-style: normal; font-size: 13px; color: var(--neon-green); } #bbx .bbk-sec small { font-size: 12.5px; color: var(--text-dim); }
#bbx .bbk-t.on { border-color: var(--arcade-gold); background: rgba(255, 210, 63, .1); } #bbx .bbk-t.on::after { content: "✓"; margin-left: auto; color: var(--arcade-gold); font-weight: 700; }
#bbx .bbk-go { padding: 8px 0 calc(96px + env(safe-area-inset-bottom)); text-align: center; }
#bbx .bbk-go .bbx-save { margin: 0; background: var(--arcade-gold); color: var(--on-acc, #15110a); } #bbx .bbk-go small { display: block; margin-top: 6px; font-size: 11.5px; color: var(--text-dim); }
#bbx .bbr { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 8px 0; } #bbx .bbr-k { font-size: 12px; font-weight: 700; letter-spacing: .14em; color: var(--arcade-gold); margin-bottom: 14px; }
#bbx .bbr-n { margin-top: 10px; font-size: 32px; font-weight: 800; letter-spacing: .02em; text-transform: uppercase; } #bbx .bbr > small { font-size: 13px; color: var(--text-dim); margin-bottom: 18px; }
#bbx .bbr .bbx-k { align-self: stretch; text-align: left; }
#bbx .bbr-fs { display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; align-self: stretch; } #bbx .bbr-fs > span { font-size: 12px; font-weight: 700; color: var(--text-dim); }
#bbx .bbr-f { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 6px; border-radius: 12px; border: 1px solid var(--card-border); background: var(--card-bg); } #bbx .bbr-f.on { border-color: var(--arcade-gold); } #bbx .bbr-f b { font-size: 15px; } #bbx .bbr-f small { font-size: 11.5px; color: var(--text-dim); }
#bbx .bbr-st { display: grid; grid-template-columns: 1fr 1fr; align-self: stretch; margin: 16px 0; border-top: 1px solid var(--card-border); border-bottom: 1px solid var(--card-border); } #bbx .bbr-st span { display: flex; flex-direction: column; padding: 10px; font-size: 12px; color: var(--text-dim); } #bbx .bbr-st span + span { border-left: 1px solid var(--card-border); } #bbx .bbr-st b { font-size: 22px; color: var(--text); }
#bbx .bbr .bbx-save { align-self: stretch; background: var(--arcade-gold); color: var(--on-acc, #15110a); } #bbx .bbr-edit { margin-top: 8px; padding: 8px; border: 0; background: none; color: var(--text-dim); font: inherit; font-size: 13px; cursor: pointer; }
#bbx .bbk-t.on.f-hit { border-color: var(--neon-green); background: rgba(var(--neon-green-rgb, 46, 207, 122), .12); } #bbx .bbk-t.on.f-hit::after { content: "✓"; color: var(--neon-green); }
#bbx .bbk-t.on.f-miss { border-color: var(--loss, #ff5d5d); background: rgba(255, 93, 93, .08); } #bbx .bbk-t.on.f-miss b { text-decoration: line-through; opacity: .7; } #bbx .bbk-t.on.f-miss::after { content: "✗"; color: var(--loss, #ff5d5d); }
#bbx .bbk-lab { margin: 2px 0 6px; font-size: 11px; font-weight: 700; letter-spacing: .1em; color: var(--text-dim); }
#bbx .bbk-g.solo { grid-template-columns: 1fr; } #bbx .bbk-subl { display: block; margin-top: 3px; font-size: 12.5px; color: var(--text-dim); }
#bbx .bbk-proj { margin-top: 6px; padding: 12px; border-radius: 12px; border: 1px solid var(--arcade-gold); text-align: center; } #bbx .bbk-proj .bbx-k { margin-top: 0; } #bbx .bbk-proj > small { display: block; margin-top: 8px; font-size: 12.5px; color: var(--arcade-gold); }
#bbx .bbk-fps, #bbx .bbk-h2hs { display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; } #bbx .bbk-fps > span, #bbx .bbk-h2hs > span { font-size: 12px; font-weight: 700; color: var(--text-dim); }
#bbx .bbk-fp { display: flex; flex-direction: column; align-items: center; gap: 4px; } #bbx .bbk-fp .bbt-lg { width: 44px; height: 44px; } #bbx .bbk-fp b { font-size: 15px; } #bbx .bbk-fp small { font-size: 11.5px; color: var(--text-dim); } #bbx .bbk-fp.tbd b { font-size: 24px; color: var(--text-dim); }
#bbx .bbk-h2h { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 8px; border-radius: 14px; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text); font: inherit; cursor: pointer; }
#bbx .bbk-h2h .bbt-lg { width: 64px; height: 64px; } #bbx .bbk-h2h b { font-size: 17px; } #bbx .bbk-h2h small { font-size: 12px; color: var(--text-dim); } #bbx .bbk-h2h em { font-style: normal; font-size: 11.5px; font-weight: 700; color: var(--text-dim); }
#bbx .bbk-h2h.on { border-color: var(--arcade-gold); background: rgba(255, 210, 63, .08); box-shadow: 0 0 16px rgba(255, 210, 63, .25); } #bbx .bbk-h2h.on em { color: var(--arcade-gold); }
#bbx .bbk { align-items: flex-start; } #bbx .bbk-c:not(.cur) { height: 0; overflow: hidden; }
#bbx .bbk-full { justify-self: end; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
#bbx .bbf { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 6px 0 10px; }
#bbx .bbf-c { display: flex; flex-direction: column; } #bbx .bbf-c em { font-style: normal; text-align: center; font-size: 10px; font-weight: 700; letter-spacing: .08em; color: var(--text-dim); margin-bottom: 6px; }
#bbx .bbf-gs { flex: 1; display: flex; flex-direction: column; justify-content: space-around; gap: 10px; min-height: 420px; }
#bbx .bbf-g { display: flex; flex-direction: column; gap: 3px; padding: 4px; border-radius: 10px; border: 1px solid var(--card-border); background: var(--card-bg); }
#bbx .bbf-t { position: relative; display: flex; align-items: center; justify-content: center; height: 40px; border-radius: 8px; border: 1px solid transparent; }
#bbx .bbf-t .bbt-lg { width: 30px; height: 30px; } #bbx .bbf-t i { position: absolute; left: 4px; top: 2px; font-style: normal; font-size: 9.5px; font-weight: 700; color: var(--neon-cyan); }
#bbx .bbf-t.on { border-color: var(--arcade-gold); background: rgba(255, 210, 63, .1); } #bbx .bbf-t.out { opacity: .35; } #bbx .bbf-t.tbd i { position: static; color: var(--text-dim); }
#bbx .bbf-t.on.f-hit { border-color: var(--neon-green); background: rgba(46, 207, 122, .12); } #bbx .bbf-t.on.f-miss { border-color: var(--loss, #ff5d5d); opacity: .6; }
#bbx .bbf-ch { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 4px; border-radius: 10px; border: 1px solid var(--arcade-gold); box-shadow: 0 0 14px rgba(255, 210, 63, .25); } #bbx .bbf-ch .bbt-lg { width: 44px; height: 44px; } #bbx .bbf-ch small { font-size: 14px; }
#bbx .bbf-note { text-align: center; }
/* FIRST UP on the left, the matchup flush right under YOUR CARD (it floated off centre). */
#bbx .picks-countdown .cd-game { display: flex; justify-content: space-between; align-items: center; } #bbx .picks-countdown .cd-match { flex: 0 0 auto !important; width: auto !important; max-width: 75%; margin: 0 0 0 auto !important; justify-content: flex-end !important; text-align: right; } #bbx .picks-countdown .cd-match > span { flex: 0 1 auto !important; }
#bbx .bbk-rs { scroll-margin-top: calc(84px + env(safe-area-inset-top)); }
#bbx .bbk-gs { gap: 8px !important; } #bbx .bbk-g { padding: 5px; }
#bbx .bbk-go .bbx-save { padding: 15px; font-size: 16px !important; font-weight: 800 !important; letter-spacing: .01em; font-family: inherit; }
#bbx .bbk-qf { display: grid; grid-template-columns: minmax(0, 1fr) 104px; gap: 12px; align-items: center; margin-bottom: 6px; }
#bbx .bbk-qg { position: relative; display: flex; flex-direction: column; gap: 8px; }
#bbx .bbk-qg::after { content: ""; position: absolute; right: -8px; top: 25%; bottom: 25%; width: 8px; border: 1px solid var(--arcade-gold); border-left: 0; border-radius: 0 6px 6px 0; opacity: .6; }
#bbx .bbk-sf { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px; border-radius: 12px; border: 1px dashed var(--arcade-gold); text-align: center; }
#bbx .bbk-sf::before { content: ""; position: absolute; left: -5px; top: 50%; width: 5px; border-top: 1px solid var(--arcade-gold); opacity: .6; }
#bbx .bbk-sf em { font-style: normal; font-size: 9.5px; font-weight: 700; letter-spacing: .08em; color: var(--arcade-gold); } #bbx .bbk-sf small { font-size: 10px; color: var(--text-dim); }
#bbx .bbk-sp { display: flex; flex-direction: column; align-items: center; gap: 2px; } #bbx .bbk-sp .bbt-lg { width: 30px; height: 30px; } #bbx .bbk-sp b { font-size: 12.5px; font-weight: 700; } #bbx .bbk-sp.tbd b { color: var(--text-dim); font-weight: 600; }
/* Tighter: both switch tabs and window chips on one short row each. */
#bbx .bbx-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 0; padding: 2px; margin-bottom: 8px; border: 1px solid var(--card-border); border-radius: 10px; background: rgba(0, 0, 0, .18); }
#bbx .bbx-seg button { display: flex; align-items: center; justify-content: center; gap: 5px; padding: 4px 6px; border: 0; border-radius: 8px; background: none; color: var(--text-dim); font: inherit; cursor: pointer; white-space: nowrap; touch-action: manipulation; transition: background .15s, color .15s; }
#bbx .bbx-seg button.on { background: rgba(var(--neon-cyan-rgb), .14); box-shadow: inset 0 0 0 1px rgba(var(--neon-cyan-rgb), .45); }
#bbx .bbx-seg b { font-size: 12px; font-weight: 600; color: inherit; } #bbx .bbx-seg button.on b { color: var(--text); }
#bbx .bbx-seg em { font-style: normal; font-size: 11px; font-weight: 700; color: var(--text-dim); } #bbx .bbx-seg em.ok { color: var(--neon-green); } #bbx .bbx-seg em.due { color: var(--arcade-gold); }
#bbx .bbx-ws { gap: 6px; margin-bottom: 10px; } #bbx .bbx-w.hd { cursor: pointer; font: inherit; } #bbx .bbm-t { cursor: pointer; } #bbx .bbh-q textarea { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--card-border); background: rgba(0, 0, 0, .2); color: var(--text); font: inherit; font-size: 14px; resize: vertical; } #bbx .bbh-qr { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; } #bbx .bbh-qr small { font-size: 11.5px; color: var(--text-dim); } #bbx .bbh-qr button { padding: 6px 14px; border-radius: 8px; border: 1px solid var(--neon-cyan); background: none; color: var(--neon-cyan); font: inherit; font-size: 12px; font-weight: 700; letter-spacing: .06em; cursor: pointer; } #bbx .bbx-seg { grid-template-columns: 1fr 1fr 48px; } #bbx .bbx-seg button.hw b { font-size: 13px; } #bbx .bbh { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; } #bbx .bbh-s { padding: 10px 12px; border: 1px solid var(--card-border); border-radius: 10px; background: var(--card-bg); } #bbx .bbh-s h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 6px; font-size: 14.5px; font-weight: 700; color: var(--text); } #bbx .bbh-s h3 span { font-size: 16px; } #bbx .bbh-s p { margin: 0; font-size: 13.5px; line-height: 1.45; color: var(--text-dim); } #bbx .bbh-s p b { color: var(--text); } #bbx .bbh-t > div { display: grid; grid-template-columns: 1fr auto; align-items: baseline; padding: 5px 0; border-top: 1px solid rgba(255, 255, 255, .06); font-size: 13.5px; } #bbx .bbh-t > div:first-child { border-top: 0; } #bbx .bbh-t span { color: var(--text-dim); } #bbx .bbh-t b { color: var(--arcade-gold); font-variant-numeric: tabular-nums; text-align: right; } #bbx .bbh-t small { grid-column: 1 / -1; font-size: 11px; color: var(--text-dim); opacity: .8; } #bbx .pot-seg { display: grid; grid-template-columns: 1fr 1fr; padding: 3px; margin: 0 0 8px; border: 1px solid var(--card-border); border-radius: 10px; background: rgba(0, 0, 0, .18); } #bbx .pot-seg button { padding: 6px 6px; border: 0; border-radius: 8px; background: none; color: var(--text-dim); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; } #bbx .pot-seg button.on { color: var(--text); background: rgba(var(--neon-cyan-rgb), .14); box-shadow: inset 0 0 0 1px rgba(var(--neon-cyan-rgb), .45); } #bbx .bbp { padding: 10px 12px 10px; border: 1px solid rgba(var(--arcade-gold-rgb), .45); border-radius: 10px; background: linear-gradient(180deg, rgba(var(--arcade-gold-rgb), .07), transparent 70%); } #bbx .bbp-top { display: flex; justify-content: space-between; align-items: baseline; } #bbx .bbp-k { font-family: 'Press Start 2P', monospace; font-size: 8px; letter-spacing: .08em; color: var(--arcade-gold); } #bbx .bbp-top small { font-size: 11.5px; color: var(--text-dim); } #bbx .bbp-amt { font-family: 'Press Start 2P', monospace; font-size: 20px; line-height: 1; color: var(--arcade-gold); margin: 6px 0 8px; } #bbx .bbp-cols { display: grid; grid-template-columns: 1.4fr 1fr 1fr; border-top: 1px solid var(--card-border); } #bbx .bbp-cols > div { display: flex; flex-direction: column; gap: 1px; padding: 7px 8px 0; min-width: 0; } #bbx .bbp-cols > div + div { border-left: 1px solid var(--card-border); } #bbx .bbp-cols > div:first-child { padding-left: 0; } #bbx .bbp-cols small { font-size: 10px; letter-spacing: .08em; color: var(--text-dim); font-weight: 600; } #bbx .bbp-cols b { font-size: 17px; line-height: 1.15; font-weight: 700; color: var(--text); } #bbx .bbp-cols i { font-style: normal; font-size: 10.5px; line-height: 1.35; color: var(--text-dim); display: flex; flex-direction: column; } #bbx .bbp-cols i span { white-space: nowrap; } #bbx .bbp-cols > div:first-child { display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: center; } #bbx .bbp-cols > div:first-child > small, #bbx .bbp-cols > div:first-child > b { grid-column: 1; } #bbx .bbp-cols > div:first-child > i { grid-column: 2; grid-row: 1 / span 2; align-self: center; font-size: 10px; line-height: 1.3; } #bbx .bbp-cols > div:first-child > em { grid-column: 1 / -1; } #bbx .bbp-cols em { font-style: normal; font-size: 11.5px; line-height: 1.3; color: var(--neon-cyan); } #bbx #payouts-panel .pot-row:not(.head) { padding-top: 6px; padding-bottom: 6px; } #bbx #payouts-panel .pot-name { font-weight: 600; } #bbx #payouts-panel .pot-pts, #bbx #payouts-panel .pot-rec, #bbx #payouts-panel .pot-pct, #bbx #payouts-panel .pot-won, #bbx #payouts-panel .pot-earned { text-align: right; justify-content: flex-end; font-variant-numeric: tabular-nums; } #bbx #payouts-panel .pot-row.head > :nth-child(n+3) { text-align: right; } #bbx #payouts-panel .pot-earned, #bbx #payouts-panel .pot-pts b { font-weight: 700; } #bbx #payouts-panel .pot-row.leader { background: rgba(var(--arcade-gold-rgb), .07); box-shadow: inset 2px 0 0 rgba(var(--arcade-gold-rgb), .7); } #bbx #payouts-panel .pot-row.me { background: rgba(var(--neon-cyan-rgb), .06); box-shadow: inset 2px 0 0 rgba(var(--neon-cyan-rgb), .6); } #bbx .pot-trn { display: inline-flex; align-items: center; gap: 2px; font-size: 11px; } #bbx .pot-trn b { font-size: 12px; } html.blitz .ask-fab { left: auto; right: 12px; } #bbx #bbx-spot .lb-head { margin-top: 10px; margin-bottom: 6px; } #bbx #payouts-panel { margin-top: 0; padding-top: 0; } #bbx .bbx-bugs .scorebug.upcoming { opacity: 1; } #bbx .bbx-bugs .scorebug.is-final { opacity: .8; } html.pro #bbx .bbx-bugs .scorebug.pregame .bug-team { color: var(--text) !important; } #bbx .bbx-bugs .scorebug.pregame .bug-team { color: var(--text); } #bbx .bbx-lv { display: block; font-size: 10.5px; font-weight: 700; } #bbx .bbx-lv.up { color: var(--neon-green); } #bbx .bbx-lv.dn { color: var(--neon-pink); } #bbx .bbx-vsb { margin-left: 8px; padding: 4px 8px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--neon-cyan); font: inherit; font-size: 10.5px; font-weight: 700; letter-spacing: .06em; cursor: pointer; flex: none; } #bbx .bbx-ap, #bbx .bbx-pot { margin: 8px 0 0; padding: 10px 12px; border: 1px solid var(--card-border); border-radius: 10px; background: var(--card-bg); } #bbx .bbx-ap summary { display: flex; justify-content: space-between; align-items: baseline; cursor: pointer; list-style: none; } #bbx .bbx-ap summary::-webkit-details-marker { display: none; } #bbx .bbx-ap summary small, #bbx .bbx-poth small { font-size: 11px; color: var(--text-dim); } #bbx .bbx-apw { overflow-x: auto; margin-top: 8px; } #bbx .bbx-ap table, #bbx .bbx-pot table { width: 100%; border-collapse: collapse; font-size: 11.5px; } #bbx .bbx-ap th { padding: 2px 3px 6px; text-align: center; font-weight: 600; } #bbx .bbx-ap th img { width: 14px; height: 14px; object-fit: contain; } #bbx .bbx-ap th small { display: block; font-size: 8.5px; color: var(--text-dim); white-space: nowrap; } #bbx .bbx-ap td { padding: 5px 3px; text-align: center; border-top: 1px solid rgba(255, 255, 255, .06); font-weight: 700; white-space: nowrap; } #bbx .bbx-ap td small { display: block; font-size: 9px; font-weight: 500; color: var(--text-dim); } #bbx .bbx-ap td.w, #bbx .bbx-ap td.w small { color: var(--neon-green); } #bbx .bbx-ap td.l, #bbx .bbx-ap td.l small { color: var(--neon-pink); } #bbx .bbx-ap td.lw { color: rgba(var(--neon-green-rgb), .75); } #bbx .bbx-ap td.ll { color: rgba(var(--neon-pink-rgb), .75); } #bbx .bbx-ap td.nm, #bbx .bbx-pot td.nm { text-align: left; font-weight: 600; } #bbx .bbx-ap tr.me td { background: rgba(var(--neon-cyan-rgb), .06); } #bbx .bbx-poth { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; } #bbx .bbx-pot th { font-size: 9.5px; letter-spacing: .05em; color: var(--text-dim); font-weight: 600; padding: 2px 4px; text-align: center; } #bbx .bbx-pot td { padding: 6px 4px; text-align: center; border-top: 1px solid rgba(255, 255, 255, .06); font-size: 13px; } #bbx .bbx-pot td.lk { color: var(--arcade-gold); font-weight: 700; } #bbx .bbx-pot td.tot { color: var(--arcade-gold); font-weight: 700; } #bbx .bbx-ties { margin: 6px 0 0; font-size: 12px; } #bbx .lb-head { margin-top: 10px; } #bbx .pbd-sum { padding: 8px 12px 0; } #bbx .pbd-meta { white-space: nowrap; } #bbx .bbx-aph { font-size: 11px; color: var(--text-dim); margin-left: auto; } #bbx .rankings-list .ranking-row .ranking-name, html.pro #bbx .rankings-list .ranking-row .ranking-name { flex: 0 0 66px !important; width: 66px !important; max-width: 66px !important; min-width: 0 !important; } #bbx .rankings-list .ranking-row .ranking-lock { white-space: nowrap; overflow: visible; display: block; } #bbx .ranking-lock u { color: var(--arcade-gold); text-decoration: none; font-weight: 700; } #bbx .bbx-res { display: flex; align-items: center; gap: 10px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--card-border); font-size: 12.5px; } #bbx .bbx-rs { font-weight: 700; font-size: 11px; letter-spacing: .06em; color: var(--text-dim); } #bbx .bbx-res.live .bbx-rs { color: var(--neon-cyan); } #bbx .bbx-rsc { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text); } #bbx .bbx-rp { font-weight: 700; white-space: nowrap; color: var(--text-dim); } #bbx .bbx-rp.w { color: var(--neon-green); } #bbx .bbx-rp.l { color: var(--neon-pink); } #bbx .bbx-mv { display: block; text-decoration: none; font-style: normal; font-size: 9px; font-weight: 700; } #bbx .bbx-mv.up { color: var(--neon-green); } #bbx .bbx-mv.dn { color: var(--neon-pink); } #bbx .bbx-ch { display: block; font-size: 10.5px; font-weight: 600; color: var(--neon-cyan); letter-spacing: .03em; } #bbx .bbx-grid { margin: 14px 0 4px; padding: 10px 12px; border: 1px solid var(--card-border); border-radius: 10px; background: var(--card-bg); } #bbx .bbx-grh { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; } #bbx .bbx-grh small { font-size: 11px; color: var(--text-dim); } #bbx .bbx-gr { display: grid; grid-template-columns: 1fr 64px 44px 64px; align-items: center; padding: 5px 0; border-top: 1px solid rgba(255, 255, 255, .05); font-size: 13.5px; } #bbx .bbx-gr span { text-align: center; } #bbx .bbx-gr.hd { border-top: 0; font-size: 10px; letter-spacing: .06em; color: var(--text-dim); padding: 0 0 2px; } #bbx .bbx-gr.ok span:first-of-type { color: var(--neon-green); font-weight: 700; } #bbx .bbx-gr.none span:first-of-type { color: var(--neon-pink); } #bbx .bbx-pch, #bbx-sh .bbx-pch { display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; margin: 2px 0 12px; } #bbx-sh .bbx-pch span, #bbx .bbx-pch span { display: flex; flex-direction: column; font-size: 10px; letter-spacing: .06em; color: var(--text-dim); } #bbx-sh .bbx-pch b { font-size: 22px; color: var(--text); letter-spacing: 0; } #bbx-sh .bbx-swing { margin: 0 0 12px; padding: 10px 12px; border: 1px solid rgba(var(--arcade-gold-rgb), .5); border-radius: 10px; display: flex; flex-direction: column; gap: 4px; } #bbx-sh .bbx-swing > span:last-child { display: flex; gap: 14px; } #bbx-sh .bbx-swing em { font-style: normal; font-weight: 700; font-size: 12.5px; } #bbx-sh .bbx-swing em.w { color: var(--neon-green); } #bbx-sh .bbx-swing em.l { color: var(--neon-pink); } #bbx-sh .bbx-vsh { display: grid; grid-template-columns: 1fr auto 1fr; margin: 14px 0 4px; text-align: center; } #bbx-sh .bbx-vs { display: grid; grid-template-columns: 1fr 1.1fr 1fr; gap: 6px; align-items: center; padding: 6px 0; border-top: 1px solid rgba(255, 255, 255, .06); font-size: 12.5px; text-align: center; } #bbx-sh .bbx-vs b { font-size: 11px; color: var(--text-dim); font-weight: 600; } #bbx-sh .bbx-vs.same { opacity: .45; } #bbx .bbx-cfp { display: inline-flex; align-items: center; box-sizing: border-box; height: 14px; line-height: 1; font-family: 'Press Start 2P', monospace; font-size: 6.5px; letter-spacing: .04em; padding: 0 4px; border-radius: 4px; color: var(--arcade-gold); border: 1px solid rgba(var(--arcade-gold-rgb), .55); background: rgba(var(--arcade-gold-rgb), .08); white-space: nowrap; } #bbx .scorebug:has(.bbx-cfp), html.pro #bbx .bbx-bugs .scorebug:has(.bbx-cfp):not(.lk):not(.unan) { border-color: rgba(var(--arcade-gold-rgb), .38) !important; } /* playoff games: a clear gold border (Jake, Dec 30); the lock box keeps its full gold and glow, so it still stands out */ #rank-sheet .ps-tb { color: var(--arcade-gold); white-space: nowrap; } #rank-sheet .ps-tb b { font-weight: 800; } #rank-sheet .ps-tb b.ex { color: var(--neon-green); } #bbx .scorebug.tb, #bbx .scorebug.lk { position: relative; overflow: visible; } #bbx .scorebug .bug-tb { position: absolute; top: -9px; left: 50%; transform: translateX(-50%); z-index: 2; height: 16px; padding: 0 6px; border-radius: 8px; background: var(--bg2); border: 1px solid rgba(var(--arcade-gold-rgb), .75); color: var(--arcade-gold); font: 7px/14px 'Press Start 2P', monospace; font-style: normal; letter-spacing: .06em; white-space: nowrap; cursor: pointer; } #bbx .bbx-bugs .bug-grid > .scorebug:last-child:nth-child(odd) { grid-column: 1 / -1; justify-self: center; width: calc(50% - 6px); } #bbx .bbx-w[data-soon] { opacity: .55; } #bbx .bbx-w[data-soon].on { opacity: 1; } #bbx .bbx-soon { margin: -2px 0 8px; text-align: center; font-size: 12.5px; color: var(--text-dim); } #bbx .bbq { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 4px 0 2px; } #bbx .bbq-bye { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; } #bbx .bbq-bye b { font-size: 15px; } #bbx .bbq-bye b i, #bbx .bbq-w i { font-style: normal; color: var(--text-dim); font-weight: 600; margin-right: 4px; } #bbx .bbq small { font-size: 10.5px; color: var(--text-dim); letter-spacing: .04em; } #bbx .bbq > em { font-style: normal; font-weight: 700; font-size: 12px; color: var(--text-dim); } #bbx .bbq-w { display: flex; flex-direction: column; gap: 5px; } #bbx .bbq-w span { display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 14px; } #bbx .bbq-w span.out { opacity: .4; text-decoration: line-through; } #bbx .bbf-zw { position: relative; overflow: hidden; touch-action: pan-y; padding-top: 16px; margin-top: -2px; } #bbx .bbf-zw .bbf { transform-origin: 0 0; transition: transform .3s ease; } #bbx .bbf-out { display: none; position: absolute; z-index: 3; top: 4px; right: 4px; padding: 5px 10px; border-radius: 999px; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text); font: inherit; font-size: 12px; font-weight: 600; } #bbx .bbf-zw.zoomed .bbf-out { display: block; } #bbx .bbf-i { position: absolute; z-index: 2; top: -15px; right: 0; width: 16px; height: 16px; padding: 0; border-radius: 50%; border: 1px solid var(--card-border); background: var(--card-bg); color: var(--text-dim); font: italic 700 9px/14px Georgia, serif; cursor: pointer; } #bbx { --bb-blue: #6fa8ff; --bb-gold-hi: #fff1b8; --bb-gold-lo: #b8892a; } #bbx .game-meta .game-meta-left .bbm-t.cfp { font-weight: 700; background: linear-gradient(180deg, var(--bb-gold-hi) 0%, var(--arcade-gold) 45%, var(--bb-gold-lo) 100%); -webkit-background-clip: text; background-clip: text; color: transparent !important; -webkit-text-fill-color: transparent; } #bbx .game-meta .game-meta-left .bbm-t.bowl { font-weight: 700; color: var(--bb-blue) !important; } #bbx .bbf { margin-top: 0; } #bbx .bbf-when { position: absolute; left: 0; right: 17px; top: -13px; text-align: left; overflow: hidden; text-overflow: ellipsis; font-size: 9px; font-weight: 600; color: var(--text-dim); white-space: nowrap; pointer-events: none; } #bbx .bbf-g { position: relative; } #bbx .game-meta.bbm { flex-wrap: nowrap; align-items: center; gap: 8px; } #bbx .bbm .game-meta-left { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; flex: 1 1 auto; line-height: 1.2; } #bbx .bbm-k { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-dim); white-space: nowrap; } #bbx .bbm-t { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; } #bbx .bbm-tv { flex: none; font-size: 9.5px; line-height: 1.3; font-weight: 700; letter-spacing: .04em; padding: 2px 6px; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-dim); } #bbx .bbm .game-meta-right { flex: none; } #bbx .bbm-r { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; } #bbx .bbm-saved { font-size: 9px; font-weight: 600; letter-spacing: .03em; color: rgba(var(--neon-green-rgb), .7); white-space: nowrap; } #bbx .bbx-cd .cd-label { display: flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; } #bbx .bbx-cd .cd-label .cd-match { display: inline-flex; align-items: center; gap: 5px; margin-left: 4px; text-transform: none; letter-spacing: 0; color: var(--text); font-weight: 600; } #bbx .bbx-cd .cd-label .cd-match i { font-style: normal; color: var(--text-dim); font-weight: 400; } #bbx .bbx-cd .cd-label .cd-match img.cd-logo { width: 16px; height: 16px; flex: none; object-fit: contain; } #bbx .bbx-w { color: var(--text-dim); opacity: .75; } #bbx .bbx-w.on { opacity: 1; color: var(--text); border-color: var(--neon-cyan); } #bbx .bbx-w.on b { color: var(--neon-cyan); } #bbx .bbx-sws .bbx-w { position: relative; } #bbx .bbx-sws .bbx-w.live b::before { content: ""; display: inline-block; width: 6px; height: 6px; margin-right: 5px; vertical-align: 1px; border-radius: 50%; background: var(--live, var(--arcade-gold)); box-shadow: 0 0 6px var(--live, var(--arcade-gold)); animation: bbxPulse 1.4s ease-in-out infinite; } #bbx .bbx-sws .bbx-w.on { box-shadow: inset 0 0 0 1px var(--neon-cyan); }

@keyframes bbxPulse { 50% { opacity: .35; } } @keyframes bbxSwL { from { transform: translateX(24px); opacity: .4; } } @keyframes bbxSwR { from { transform: translateX(-24px); opacity: .4; } }
#bbx .bbx-empty { min-height: 140px; display: grid; place-items: center; border: 1px dashed var(--card-border); border-radius: 10px; } #bbx .bbx-empty .bbx-none { margin: 0; padding: 0 16px; text-align: center; }
#bbx .bbx-bugs.sw-l { animation: bbxSwL .22s ease-out; } #bbx .bbx-bugs.sw-r { animation: bbxSwR .22s ease-out; }
@media (prefers-reduced-motion: reduce) { #bbx .bbx-bugs.sw-l, #bbx .bbx-bugs.sw-r, #bbx .bbx-sws .bbx-w.live b::before { animation: none; } } #bbx .bbx-w.done { opacity: 1; } #bbx .bbx-w.done b { color: var(--neon-green); } #bbx .bbx-w.done small::after { content: " ✓"; color: var(--neon-green); font-weight: 700; } #bbx .bbx-w:disabled { opacity: .4; } #bbx .bbf-hd { gap: 12px; margin: 0 0 6px; } #bbx .bbx-w { flex-direction: row; justify-content: center; gap: 5px; padding: 7px 2px; } #bbx .bbx-w b { font-size: 8px; } #bbx .bbx-w small { font-size: 11px; white-space: nowrap; }
#bbx .bbk-top { margin: -6px 0 6px; }
#bbx .bbf { position: relative; gap: 10px; } #bbx .bbf-lines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; } #bbx .bbf-lines path { fill: none; stroke: var(--arcade-gold); stroke-width: 1.5; opacity: .75; }
#bbx .bbf-gs { min-height: 360px; } #bbx .bbf-g { font: inherit; color: inherit; cursor: pointer; position: relative; z-index: 1; }
#bbx .bbo-ch { display: flex; flex-direction: column; align-items: center; gap: 4px; margin: 4px 0 12px; padding: 16px 12px; border-radius: 14px; border: 1px solid var(--arcade-gold); background: radial-gradient(120% 100% at 50% 0%, rgba(255, 210, 63, .14), transparent 70%); box-shadow: 0 0 22px rgba(255, 210, 63, .2); text-align: center; }
#bbx .bbo-k { font-size: 11px; font-weight: 700; letter-spacing: .14em; color: var(--arcade-gold); } #bbx .bbo-n { font-size: 26px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; } #bbx .bbo-ch small { font-size: 12.5px; color: var(--neon-green); }
#bbx .bbo-fin { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 0; border-top: 1px solid var(--card-border); border-bottom: 1px solid var(--card-border); margin-bottom: 12px; }
#bbx .bbo-fin span { display: flex; flex-direction: column; gap: 2px; } #bbx .bbo-fin span:last-child { text-align: right; } #bbx .bbo-fin em { font-style: normal; font-size: 10.5px; font-weight: 700; letter-spacing: .08em; color: var(--text-dim); } #bbx .bbo-fin b { font-size: 15px; } #bbx .bbo-fin span:last-child b { color: var(--arcade-gold); font-size: 18px; }
#bbx .bbo-edit { margin: 0; background: none !important; border: 1px solid var(--arcade-gold) !important; color: var(--arcade-gold) !important; font-weight: 700; } #bbx .bbo-note { text-align: center; margin-top: 8px; padding-bottom: calc(90px + env(safe-area-inset-bottom)); }
#bbx .bbf-t { justify-content: flex-start; gap: 4px; height: 34px; padding: 0 5px; } #bbx .bbf-t .bbt-lg { width: 22px; height: 22px; flex: none; }
#bbx .bbf-t i { position: static; font-size: 10px; } #bbx .bbf-t b { min-width: 0; overflow: hidden; text-overflow: clip; white-space: nowrap; font-size: 10.5px; font-weight: 700; letter-spacing: -.01em; }
#bbx .bbf-t.out b { font-weight: 600; } #bbx .bbf { gap: 12px; }
#bbx .bbk-qg::after, #bbx .bbk-sf::before { display: none; }
#bbx .bbk-qf { position: relative; } #bbx .bbk-ql { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 2; } #bbx .bbk-ql path { fill: none; stroke: var(--arcade-gold); stroke-width: 1.5; opacity: .8; }
#bbx .bbk-proj { position: relative; margin-top: 16px; } #bbx .bbk-proj::before { content: ""; position: absolute; left: 50%; top: -16px; height: 16px; border-left: 1px solid var(--arcade-gold); opacity: .7; }
#bbx .bbk-t { height: 42px; } #bbx .bbk-t .bbt-lg { width: 28px; height: 28px; }
#bbx .bbk-t.out { opacity: .62; }
#bbx .bbk-t i, #bbx .bbf-t i, #bbx .bbk-sp i { color: var(--text-dim) !important; } #bbx .bbk-t.on i, #bbx .bbf-t.on i { color: var(--arcade-gold) !important; }
#bbx .bbk-go { padding-bottom: calc(130px + env(safe-area-inset-bottom)); } #bbx .bbk-go small { font-size: 12.5px; }
#bbx .bbx-bugs { margin: 0 0 12px; } #bbx .bbx-stk { margin-top: 4px; }
#bbx .bbx-st li { padding: 6px 0; gap: 8px; } #bbx .bbx-st b { font-size: 14px; } #bbx .bbx-st span { font-size: 15px; } #bbx .bbx-st em small { display: inline; margin-left: 4px; }
#bbx .bbx-stk { display: flex; justify-content: space-between; align-items: center; margin: 4px 0 6px; } #bbx .bbx-stk .bbx-k { margin: 0; }
#bbx .bbx-wi { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--neon-cyan); background: none; color: var(--neon-cyan); font: inherit; font-size: 12px; font-weight: 700; letter-spacing: .06em; cursor: pointer; }
#bbx .scorebug[data-bbgame], #bbx [data-bbwho] { cursor: pointer; } #bbx .game-card[data-bbid] .hz-tm, #bbx .game-card[data-bbid] .tm-id { cursor: pointer; }
.bbx-sh { position: fixed; inset: 0; z-index: 600; display: flex; align-items: flex-end; justify-content: center; background: rgba(0, 0, 0, .55); }
.bbx-shc { width: min(560px, 100%); max-height: 85vh; display: flex; flex-direction: column; border-radius: 16px 16px 0 0; background: var(--bg2, #0b0d10); border: 1px solid var(--card-border); padding-bottom: env(safe-area-inset-bottom); }
.bbx-shh { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px 8px; } .bbx-shh b { font-size: 16px; color: var(--text); } .bbx-shh button { width: 32px; height: 32px; border-radius: 50%; border: 1px solid var(--card-border); background: none; color: var(--text); cursor: pointer; }
.bbx-shb { overflow-y: auto; padding: 0 16px 20px; color: var(--text); } .bbx-shb .bbx-none { font-size: 12.5px; color: var(--text-dim); }
.bbx-shg { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 6px 0; } .bbx-shg b { font-size: 15px; } .bbx-shg span { color: var(--text-dim); font-weight: 700; }
.bbx-shr { display: grid; grid-template-columns: 1fr auto; gap: 2px 10px; padding: 9px 0; border-top: 1px solid rgba(255, 255, 255, .06); } .bbx-shr b { font-size: 13.5px; } .bbx-shr b small { color: var(--text-dim); font-weight: 600; } .bbx-shr span { grid-column: 1; font-size: 12.5px; color: var(--text-dim); }
.bbx-shr em { grid-row: 1 / span 2; grid-column: 2; align-self: center; font-style: normal; font-weight: 700; color: var(--text-dim); } .bbx-shr em.w { color: var(--neon-green); } .bbx-shr em.l { color: var(--loss, #ff5d5d); }
.bbx-wig { padding: 10px 0; border-top: 1px solid rgba(255, 255, 255, .06); } .bbx-wig b { font-size: 13.5px; } .bbx-wig div { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 6px; }
.bbx-wig button { padding: 8px 4px; border-radius: 8px; border: 1px solid var(--card-border); background: none; color: var(--text); font: inherit; font-size: 11.5px; cursor: pointer; } .bbx-wig button.on { border-color: var(--neon-cyan); background: rgba(var(--neon-cyan-rgb, 143, 184, 255), .14); }
.bbx-shb .bbx-st li { display: grid; grid-template-columns: 22px 1fr auto; gap: 8px; padding: 6px 0; border-bottom: 1px solid rgba(255, 255, 255, .06); } .bbx-shb .bbx-st i { font-style: normal; color: var(--text-dim); } .bbx-shb .bbx-st li.me b { color: var(--neon-green); } .bbx-shb .bbx-st { list-style: none; margin: 0; padding: 0; }
body:has(.bbx-sh) #ask-fab { display: none !important; }
/* Full bracket selector (the CFP's own layout). */
#bbx .bbo-hd { text-align: center; margin: 0 0 8px; } #bbx .bbo-hd small { display: block; font-size: 10.5px; font-weight: 700; letter-spacing: .1em; color: var(--arcade-gold); } #bbx .bbo-hd b { font-size: 28px; font-weight: 900; letter-spacing: .04em; color: var(--arcade-gold); text-shadow: 0 0 18px rgba(255, 210, 63, .25); }
#bbx .bbo-bar { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; margin-bottom: 10px; font-size: 11.5px; color: var(--text-dim); } #bbx .bbo-bar i { height: 4px; border-radius: 2px; background: var(--card-border); overflow: hidden; } #bbx .bbo-bar u { display: block; height: 100%; background: var(--arcade-gold); }
#bbx .bbf { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin: 0 0 12px; }
#bbx .bbf-c em { display: block; text-align: center; font-style: normal; font-size: 8.5px; font-weight: 700; letter-spacing: .08em; color: var(--arcade-gold); margin-bottom: 6px; }
#bbx .bbf-gs { display: flex; flex-direction: column; justify-content: space-around; gap: 10px; min-height: 440px; height: 100%; }
#bbx .bbf-c.fin .bbf-gs { justify-content: center; position: relative; }
#bbx .bbf-g { display: flex; flex-direction: column; gap: 4px; padding: 0; border: 0; background: none; }
#bbx .bbf-t { display: grid; grid-template-columns: 22px 1fr; align-items: stretch; width: 100%; height: 36px; padding: 0; border-radius: 6px; border: 1.5px solid rgba(255, 255, 255, .12); overflow: hidden; background: var(--tc); cursor: pointer; font: inherit; position: relative; z-index: 1; }
#bbx .bbf-t i { position: static; display: flex; align-items: center; justify-content: center; background: #f1f1f1; color: #111 !important; font-style: normal; font-size: 12px; font-weight: 900; }
#bbx .bbf-t .bbf-lg { display: flex; align-items: center; justify-content: center; } #bbx .bbf-t .bbt-lg { width: 24px; height: 24px; filter: drop-shadow(0 1px 1px rgba(0, 0, 0, .4)); }
#bbx .bbf-t.empty { border: 1.5px solid rgba(255, 210, 63, .55); background: rgba(0, 0, 0, .25); cursor: default; }
#bbx .bbf-t.on { border-color: var(--arcade-gold); box-shadow: 0 0 0 1px var(--arcade-gold), 0 0 10px rgba(255, 210, 63, .45); }
#bbx .bbf-t.out { opacity: .45; filter: grayscale(.5); }
#bbx .bbf-t.on.f-hit { border-color: var(--neon-green); box-shadow: 0 0 0 1px var(--neon-green); } #bbx .bbf-t.on.f-miss { border-color: var(--loss, #ff5d5d); box-shadow: none; opacity: .6; }
#bbx .bbf-tro { position: absolute; left: 0; right: 0; top: calc(50% + 50px); display: flex; flex-direction: column; align-items: center; gap: 2px; } #bbx .bbf-tro b { font-size: 30px; } #bbx .bbf-tro .bbt-lg { width: 34px; height: 34px; } #bbx .bbf-tro.on b { filter: drop-shadow(0 0 8px rgba(255, 210, 63, .6)); }
#bbx .bbf-lines path { fill: none; stroke: var(--arcade-gold); stroke-width: 1.5; opacity: .9; } #bbx .bbf-lines path.off { opacity: .35; }
#bbx .bbo-ch { flex-direction: row; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; padding: 10px 12px; text-align: left; } #bbx .bbo-cl { display: flex; align-items: center; gap: 8px; } #bbx .bbo-cl b { font-size: 18px; font-weight: 800; } #bbx .bbo-cl .bbt-lg { width: 30px; height: 30px; } #bbx .bbo-ch small { width: 100%; font-size: 12px; color: var(--text-dim); }
#bbx .bbo-steps { padding: 0; border: 0; background: none; color: var(--arcade-gold); font: inherit; font-weight: 700; cursor: pointer; }
#bbx .bbf-t.on { background: var(--tc) !important; } #bbx .bbf .bbf-t.on i { background: var(--arcade-gold) !important; color: #111 !important; } #bbx .bbf .bbf-t:not(.on) i { color: #111 !important; }
/* Quick taps pick; iPhone never double-tap zooms here. */
#bbx, #bbx button, .bbx-sh, .bbx-sh button { touch-action: manipulation; } #bbx .bbf-t { -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
/* Tiles back to the plain look: logo, seed, short name on the card; gold for picks. */
#bbx .bbf-t.plain { display: flex; align-items: center; gap: 3px; height: 34px; padding: 0 4px; background: var(--card-bg) !important; border: 1px solid var(--card-border); border-radius: 8px; box-shadow: none; }
#bbx .bbf-t.plain .bbt-lg { width: 20px; height: 20px; flex: none; filter: none; }
#bbx .bbf .bbf-t.plain i { position: static; background: none !important; color: var(--text-dim) !important; font-size: 10px; font-weight: 700; }
#bbx .bbf-t.plain b { min-width: 0; overflow: hidden; text-overflow: clip; white-space: nowrap; font-size: 10.5px; font-weight: 700; letter-spacing: -.02em; color: var(--text); }
#bbx .bbf-t.plain.on { border-color: var(--arcade-gold); background: rgba(255, 210, 63, .1) !important; box-shadow: none; } #bbx .bbf .bbf-t.plain.on i { color: var(--arcade-gold) !important; }
/* Once a pick's game is over: right in green with a ✓, wrong in red, struck, with an ✗ (Dec 22: the plain tile's gold hid both). */
#bbx .bbf-t.plain { position: relative; }
#bbx .bbf-t.plain.on.f-hit { border-color: var(--neon-green); background: rgba(var(--neon-green-rgb, 46, 207, 122), .12) !important; } #bbx .bbf .bbf-t.plain.on.f-hit i { color: var(--neon-green) !important; }
#bbx .bbf-t.plain.on.f-miss { border-color: var(--loss, var(--neon-pink)); background: rgba(255, 93, 93, .08) !important; opacity: 1; } #bbx .bbf .bbf-t.plain.on.f-miss i { color: var(--loss, var(--neon-pink)) !important; } #bbx .bbf-t.plain.on.f-miss b { text-decoration: line-through; opacity: .7; }
#bbx .bbf-t.plain.on.f-hit::after, #bbx .bbf-t.plain.on.f-miss::after { position: absolute; top: 50%; right: 4px; transform: translateY(-50%); display: flex; align-items: center; justify-content: center; width: 15px; height: 15px; border-radius: 50%; font-size: 9px; font-weight: 900; line-height: 1; color: #0b0d10; }
#bbx .bbf-t.plain.on.f-hit::after { content: "✓"; background: var(--neon-green); } #bbx .bbf-t.plain.on.f-miss::after { content: "✗"; background: var(--loss, var(--neon-pink)); }
#bbx .bbf-t.plain.out { opacity: .62; filter: none; }
#bbx .bbf-t.empty { height: 34px; border-radius: 8px; }
#bbx .bbk-top b { font-size: 13.5px; white-space: nowrap; } #bbx .bbo-bar { margin: 2px 0 8px; } #bbx .bbf-c em { margin-bottom: 4px; } #bbx .bbf-gs { min-height: 400px; } #bbx .bbo-note { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#bbx .bbo-ch { margin: 2px 0 8px; padding: 8px 12px; gap: 2px 8px; align-items: center; box-shadow: none; border-radius: 10px; } #bbx .bbo-ch .bbo-k { font-size: 10px; letter-spacing: .1em; } #bbx .bbo-cl { gap: 6px; } #bbx .bbo-cl b { font-size: 15px; } #bbx .bbo-cl .bbt-lg { width: 22px; height: 22px; } #bbx .bbo-ch small { font-size: 11.5px; line-height: 1.3; }
/* The screen already leaves room for the nav: no extra pad under the bracket. */
#bbx .bbo-note { padding-bottom: 0 !important; margin-bottom: 0; }
#bbx .bbo-ch.bbo-ch2 { display: grid; grid-template-columns: 56px 1fr; gap: 12px; align-items: center; padding: 10px 14px; text-align: left; }
#bbx .bbo-ch2 .bbo-big { display: flex; align-items: center; justify-content: center; } #bbx .bbo-ch2 .bbo-big .bbt-lg { width: 56px; height: 56px; }
#bbx .bbo-ch2 .bbo-txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; } #bbx .bbo-ch2 .bbo-nm { font-size: 22px; font-weight: 800; line-height: 1.1; color: var(--text); } #bbx .bbo-ch2 small { width: auto; font-size: 12px; }
#bbx .bbx-seg { margin-top: 0; }`;
  document.head.appendChild(st);
  const W = typeof WORKER_URL !== "undefined" ? WORKER_URL : "";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const me = () => (typeof loadMe === "function" ? loadMe() : null);
  const tm = (name, id) => (typeof teamInline === "function" && id ? teamInline(name, id) : esc(name));
  const MULT = { BOWL: 1, R1: 1, QF: 2, SF: 2, NC: 3 };
  const mult = (g) => g.multiplier || MULT[g.round] || 1;
  const fmt = (iso) => new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
  let S = { tab: "picks", win: null, cfg: null, games: [], entry: {}, draft: {}, ticket: null, tb: null, st: null, msg: "" };

  // light (the 20-second live poll): only games and standings change during a
  // game, so settings, your entry and everyone's picks are kept; all picks
  // are fetched again only when a window locks (its picks come out).
  // Every Worker read is capped (8 seconds, the answer included) and tried
  // twice. Dec 22 a phone's board sat "not refreshed in 19 min": an iPhone
  // fetch that never answers (after a network change or waking) had no time
  // limit, so each 20-second refresh hung behind it.
  // The deadline is a race, not only the abort: Dec 23 boards still read
  // "not refreshed in 35 min (a refresh is hanging)", because an abort does
  // not always end a stuck iPhone fetch, and app.js shares one answer for a
  // repeated read (that shared wait ignores this read's abort).
  const getJ = async (url, ms = 8000) => {
    for (let i = 0; i < 2; i++) {
      const ctl = typeof AbortController === "function" ? new AbortController() : null; let t;
      const cap = new Promise((ok) => { t = setTimeout(() => { try { ctl?.abort(); } catch {} ok(undefined); }, ms); });
      try { const j = await Promise.race([fetch(url, ctl ? { signal: ctl.signal } : {}).then((r) => (r.ok ? r.json() : undefined)), cap]); if (j !== undefined) return j; } catch {} finally { clearTimeout(t); }
      if (!i) await new Promise((ok) => setTimeout(ok, 1500));
    }
    return null;
  };
  // The last good board, so a cold open with the Worker unreachable still
  // shows games instead of an empty screen.
  const BBC = "bb_cache_v1";
  async function load(light) {
    // A light refresh reuses your entry only once it has really loaded (Jan 1:
    // one failed read left Jake's W2 sheet "No pick" on every game for the
    // whole visit, as the refresh never asked again).
    const m = me(); light = !!(light && S.cfg && S.entry && m === S.loadedFor && S.entryOk);
    const apF = () => (m ? getJ(`${W}/bb/allpicks?manager=${encodeURIComponent(m)}&t=${Date.now()}`) : null);
    // Every call at once: one round trip, not two (standings and all picks
    // used to wait for the first three).
    const stP = Promise.all([getJ(`${W}/bb/standings?t=${Date.now()}`), light ? S.allp : apF()]);
    const [c, g, e] = await Promise.all([
      light ? { config: S.cfg } : getJ(`${W}/bb/config?t=${Date.now()}`),
      getJ(`${W}/bb/games?t=${Date.now()}`),
      light ? { entry: S.entry } : m ? getJ(`${W}/bb/picks/me?manager=${encodeURIComponent(m)}${typeof loadAuth === "function" && loadAuth()?.manager === m ? `&token=${encodeURIComponent(loadAuth().token)}` : ""}&t=${Date.now()}`) : null,
    ]);
    // A failed read keeps what is on screen (it used to blank the board,
    // which also stopped the live refresh: no game on, nothing to poll).
    let cache = null; if (!g?.games || !c?.config) try { cache = JSON.parse(localStorage.getItem(BBC) || "null"); } catch {}
    S.loadOk = !!g?.games;
    S.cfg = c?.config || S.cfg || cache?.cfg || null; S.games = g?.games || (S.games.length ? S.games : cache?.games || []); S.espn = g?.espn || S.espn || null; S.entry = e?.entry || (!e && m && m === S.loadedFor ? S.entry : {}) || {}; S.entryOk = !!e?.entry || (!e && m === S.loadedFor && !!S.entryOk); if (e && "pass" in e) S.pass = e.pass || null; else if (!light) S.pass = null;
    if (g?.games && S.cfg) try { localStorage.setItem(BBC, JSON.stringify({ at: Date.now(), cfg: S.cfg, games: S.games })); } catch {}
    // An open gamecast for a Bowl Blitz game keeps its score and clock current.
    try { if (typeof sideLive === "object") for (const x of S.games) { const l = x.espnId && sideLive[`bb${x.espnId}`]; if (l) Object.assign(l, { state: x.status === "FINAL" ? "post" : x.status === "LIVE" ? "in" : "pre", completed: x.status === "FINAL", awayScore: x.awayScore ?? null, homeScore: x.homeScore ?? null, detail: x.status === "FINAL" ? "Final" : x.clock || "" }); } } catch {}
    // Kickoffs for app.js's start screen: a game on right now opens Scores.
    try { localStorage.setItem("bb_kicks", JSON.stringify(S.games.map((x) => [Date.parse(x.kickoff) || 0, x.status === "LIVE" ? 1 : x.status === "FINAL" || x.status === "VOID" ? 2 : 0]))); } catch {}
    // First load after opening the app on Picks while a game is live: go to Scores.
    if (!S.bootDone) { S.bootDone = true; if (S.where === "picks" && performance.now() < 15000 && S.games.some((x) => x.status === "LIVE") && typeof showScoreboard === "function") setTimeout(() => showScoreboard(), 0); }
    { const [st0, ap0] = await stP; S.st = st0 || S.st || null; S.allp = ap0 ?? (light ? S.allp : null); } S.loadedFor = m;
    { const sig = (S.cfg?.windows || []).filter((w) => winLocked(w.id)).map((w) => w.id).join(); if (light && sig !== S.lockSig) S.allp = (await apF()) ?? S.allp; S.lockSig = sig; }
    // The season Pot's jackpot line shows the Bowl Blitz pot: $2,000 less
    // the prizes already decided (a window's $200 once its games are final).
    try { const pay = S.cfg?.payouts || { overall: [], windows: {} }, total = (pay.overall || []).reduce((a, b) => a + b, 0) + Object.values(pay.windows || {}).reduce((a, b) => a + b, 0); const paid = Object.entries(pay.windows || {}).reduce((a, [w, v]) => { const g = S.games.filter((x) => x.windowId === w && x.home && x.away); return a + (g.length && g.every((x) => x.status === "FINAL" || x.status === "VOID") ? v : 0); }, 0) + (S.games.find((g) => g.round === "NC")?.status === "FINAL" ? (pay.overall || []).reduce((a, b) => a + b, 0) : 0); window.BB_POT = { total: total || 2000, left: (total || 2000) - paid }; if (typeof renderPayouts === "function") renderPayouts(); } catch {}
    S.draft = { ...(S.entry.picks || {}) };
    // Your entry didn't load: your kicked-off picks are in All Picks, so the
    // sheet still shows them (unsaved games can't be edited until it loads).
    if (!S.entryOk && m && S.allp?.picks?.[m]) for (const [id, p] of Object.entries(S.allp.picks[m])) if (p?.team && !S.draft[id]) S.draft[id] = p; S.ticket = S.entry.ticket ? { ...S.entry.ticket } : {}; S.tb = S.entry.tiebreaker ?? null; S.tbs = { ...(S.entry.tbs || {}), ...(S.entry.tiebreaker != null && S.entry.tbs?.W4 == null ? { W4: S.entry.tiebreaker } : {}) }; S.bk = null; S.bkStage = null; S.bkEditing = false;
    const now = Date.now(), wins = S.cfg?.windows || [];
    // Follow the open week: still on the week we picked for you, and a new
    // one opens (W3 on Jan 2) while the app is open, move with it.
    { const a = activeWin(now); if (!S.win || S.win === S.autoWin) S.win = a; S.autoWin = a; }
  }
  // The week being picked now: the latest window that has opened.
  const activeWin = (now = Date.now()) => { const wins = S.cfg?.windows || []; return ([...wins].reverse().find((w) => now >= Date.parse(w.opensAt)) || wins[0])?.id || null; };
  const started = (g) => g.status === "LIVE" || g.status === "FINAL" || Date.now() >= Date.parse(g.kickoff);
  // A short note at the bottom of the screen, for taps that have nothing to change.
  const toast = (t) => { let el = document.getElementById("bbx-toast"); if (!el) { el = document.createElement("div"); el.id = "bbx-toast"; document.body.appendChild(el); } el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600); };
  // A window locks as a whole at its first kickoff (the Worker enforces it).
  const winLocked = (wid) => S.games.some((g) => g.windowId === wid && g.status !== "VOID" && started(g));
  // A one-time late pass (the Worker's latePass): this window stays open for
  // picking for you until you submit. Everything else treats it as locked.
  const passOn = (wid) => !!S.pass && S.pass === wid;
  const pickLocked = (wid) => winLocked(wid) && !passOn(wid);

  // The banner: the next window's deadline, arcade style.
  function banner() {
    const now = Date.now(), open = S.games.filter((g) => !started(g) && g.status !== "VOID").sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
    if (!open) return "";
    const ms = Date.parse(open.kickoff) - now, d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), mi = Math.floor((ms % 36e5) / 6e4);
    const left = (S.games.filter((g) => g.windowId === open.windowId && !started(g) && !S.draft[g.id])).length;
    return `<div class="bbx-ban"><b>INSERT COIN</b><span>${esc(open.windowId)} next kickoff in ${d ? `${d}d ${h}h` : `${h}h ${mi}m`}${left ? ` · ${left} to pick` : " · all picked"}</span></div>`;
  }

  // The season's own pick card (matchupCardsHtml): logos, ranks, records,
  // the line and WIN buttons; points shown at the round's multiplier.
  // Short names that fit a scoreboard row (Louisiana Tech was cut to "Louisiana Te…").
  const SHORT = { "Louisiana Tech": "La Tech", "Louisiana-Monroe": "UL Monroe", "Louisiana Monroe": "UL Monroe", "Western Kentucky": "W Kentucky", "Western Michigan": "W Michigan", "Eastern Michigan": "E Michigan", "Central Michigan": "C Michigan", "Northern Illinois": "N Illinois", "Coastal Carolina": "Coastal", "Florida Atlantic": "FAU", "Florida International": "FIU", "Middle Tennessee": "MTSU", "Southern Mississippi": "Southern Miss", "Mississippi State": "Miss St", "Massachusetts": "UMass", "Connecticut": "UConn", "James Madison": "James Madison", "Jacksonville State": "Jax St", "Sam Houston": "Sam Houston", "Texas Tech": "Texas Tech", "UL Lafayette": "Louisiana", "Appalachian State": "App St", "Georgia Southern": "Ga Southern", "Georgia State": "Ga State", "Oklahoma State": "Oklahoma St", "Washington State": "Wash St", "San Diego State": "SDSU", "San José State": "SJSU", "San Jose State": "SJSU", "New Mexico State": "NM State", "Bowling Green": "Bowling Grn", "Miami (OH)": "Miami OH" };
  const shortOf = (t) => SHORT[t] || (t || "").replace(/ State$/, " St").replace(/^North /, "N ").replace(/^South /, "S ");
  // The season's game sheet (info, gamecast, box score) for a Bowl Blitz
  // game: registered as a guest game the sheet already knows how to draw.
  async function openInfo(id) {
    const g = S.games.find((x) => x.id === id); if (!g?.espnId || typeof openInsights !== "function") return;
    // Everyone's pick on this game for the gamecast's room (public once its window locks).
    let picks = null;
    {
      const ap = S.allp?.picks; if (ap && S.allp.games?.includes(id)) picks = Object.fromEntries(Object.entries(ap).map(([m, x]) => [m, x?.[id] || null]));
      else { const j = await fetch(`${W}/bb/picks/game/${encodeURIComponent(id)}?manager=${encodeURIComponent(me() || "")}&t=${Date.now()}`).then((r) => r.json()).catch(() => null); picks = j?.picks || null; }
      // Not public yet: just your own pick, so the sheet can say when the rest show.
      if (!picks && me() && S.draft?.[id]?.team) picks = { [me()]: S.draft[id] };
    }
    const out = optedOut(), m = mult(g), base = (p) => (p.mode === "ATS" ? 2 : p.team === g.favorite ? 1 : 3);
    const bb = picks ? {
      picks: Object.fromEntries(Object.entries(picks).filter(([n, p]) => p?.team && !out.has(n))),
      managers: Object.keys(picks).filter((n) => !out.has(n)),
      lock: { hit: 3, miss: -3 }, // flat, never times the round
      worth: (p) => base(p) * m,
      score: (p, res) => { const o = outcomeUi(p, { ...g, ...res }); if (!o) return null; const lk = p.lock && p.mode === "ATS"; return o === "WIN" ? base(p) * m + (lk ? 3 : 0) : o === "LOSS" && lk ? -3 : 0; },
    } : null;
    const gid = `bb${g.espnId}`, st = g.status === "FINAL" ? "post" : g.status === "LIVE" ? "in" : "pre";
    try {
      pastGuests[gid] = { id: gid, eventId: String(g.espnId), away: g.away, home: g.home, awayShort: shortOf(g.awayShort || g.away), homeShort: shortOf(g.homeShort || g.home), awayId: g.awayId, homeId: g.homeId, bb, favorite: g.favorite, spread: Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread ?? 0, kickoff: g.kickoff, kickoffLabel: fmt(g.kickoff), tv: g.network || "", bowl: g.name || "" };
      sideLive[gid] = { found: true, state: st, completed: st === "post", eventId: String(g.espnId), awayScore: g.awayScore ?? null, homeScore: g.homeScore ?? null, detail: g.status === "FINAL" ? "Final" : g.clock || "" };
      openInsights(gid);
    } catch {}
  }
  // A quarterfinal before the first round is done: the bye team against
  // "winner of" the first-round game that feeds it.
  function qfPreview(g) {
    if (g.round !== "QF") return "";
    const br = S.cfg?.titleTicket?.bracket || [], bye = g.home || g.away; if (!bye) return "";
    const x = br.find((t) => t.team === bye); if (!x) return "";
    const q = Object.keys(BK).find((k) => k[0] === "q" && BK[k][0] === x.seed); if (!q) return "";
    const [sa, sb] = BK[BK[q][1]], A = br.find((t) => t.seed === sa), B = br.find((t) => t.seed === sb);
    const r1 = S.games.find((y) => y.round === "R1" && [y.home, y.away].includes(A?.team) && [y.home, y.away].includes(B?.team));
    const done = r1?.status === "FINAL" ? (r1.homeScore > r1.awayScore ? r1.home : r1.away) : null;
    const lgo = (id, sz) => id && typeof logoUrl === "function" ? `<img src="${logoUrl(id)}" alt="" style="width:${sz}px;height:${sz}px;object-fit:contain">` : "";
    const side = (t) => t ? `<span class="${done && done !== t.team ? "out" : ""}">${lgo(t.id, 22)}<i>${t.seed}</i>${esc(shortOf(t.team))}</span>` : "";
    return `<div class="bbq"><div class="bbq-bye">${lgo(x.id, 48)}<b><i>#${x.seed}</i> ${esc(shortOf(x.team))}</b><small>First-round bye</small></div><em>VS</em><div class="bbq-w"><small>WINNER OF</small>${side(A)}${side(B)}${r1 ? `<small>${esc(fmt(r1.kickoff).replace(/:00/, ""))}</small>` : ""}</div></div>`;
  }
  // Live and final: the score and how your pick stands (or scored).
  const outcomeUi = (p, g) => {
    if (!p || !Number.isFinite(Number(g.homeScore)) || !Number.isFinite(Number(g.awayScore))) return null;
    const hs = Number(g.homeScore), as = Number(g.awayScore), fh = g.favorite === g.home, ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number(g.spread) || 0;
    const margin = (fh ? hs - as : as - hs), onFav = p.team === g.favorite;
    if (p.mode === "SU") return margin === 0 ? "PUSH" : (margin > 0) === onFav ? "WIN" : "LOSS";
    const ats = margin - ln; return ats === 0 ? "PUSH" : (ats > 0) === onFav ? "WIN" : "LOSS";
  };
  function resultStrip(g, p) {
    const fin = g.status === "FINAL", o = outcomeUi(p, g), m = mult(g);
    const base = p ? (p.mode === "ATS" ? 2 : p.team === g.favorite ? 1 : 3) : 0;
    const pts = !fin || !o ? null : o === "WIN" ? base * m + (p.lock ? 3 : 0) : o === "LOSS" && p.lock ? -3 : 0;
    const word = !o ? "" : fin ? (o === "WIN" ? `✓ +${pts}` : o === "PUSH" ? "PUSH · 0" : pts < 0 ? `✗ ${pts}` : "✗ 0") : o === "WIN" ? (p.mode === "ATS" ? "COVERING" : "WINNING") : o === "PUSH" ? "EVEN" : (p.mode === "ATS" ? "NOT COVERING" : "LOSING");
    const cls = !o ? "" : o === "WIN" ? "w" : o === "LOSS" ? "l" : "";
    const sc = Number.isFinite(Number(g.awayScore)) ? `${esc(shortOf(g.away))} ${g.awayScore} · ${esc(shortOf(g.home))} ${g.homeScore}` : "Kicked off";
    return `<div class="bbx-res ${fin ? "fin" : "live"}"><span class="bbx-rs">${fin ? "FINAL" : "● LIVE"}</span><span class="bbx-rsc">${sc}</span><span class="bbx-rp ${cls}">${word}</span></div>`;
  }
  const tbGame = (w) => { if (w === "W4") return S.games.find((g) => g.round === "NC") || null; const ln = (g) => Math.abs(Number.isFinite(g.frozenSpread) ? g.frozenSpread : Number.isFinite(g.spread) ? g.spread : 99); return S.games.filter((g) => g.windowId === w && g.round && g.round !== "BOWL" && g.home && g.away && g.status !== "VOID").sort((a, b) => ln(a) - ln(b) || Date.parse(b.kickoff) - Date.parse(a.kickoff))[0] || null; };
  function gameCard(g) {
    const m = mult(g), p = S.draft[g.id], done = pickLocked(g.windowId) || g.status === "VOID" || Date.now() < Date.parse((S.cfg?.windows || []).find((w) => w.id === g.windowId)?.opensAt || 0);
    const kick = (() => { const d = new Date(g.kickoff), o = { timeZone: "America/New_York" }; const wd = d.toLocaleString("en-US", { ...o, weekday: "short" }), md = d.toLocaleString("en-US", { ...o, month: "numeric", day: "numeric" }), t = d.toLocaleString("en-US", { ...o, hour: "numeric", minute: "2-digit" }).replace(":00", ""); return `${wd} ${md} ${t}`; })();
    // One header line: round, kickoff and a TV pill (clipped, never wrapped);
    // the SAVED stamp sits under AT in the card's middle so it adds no height.
    const tv = g.network ? `<span class="bbm-tv">${esc(typeof shortNetwork === "function" ? shortNetwork(g.network) : g.network)}</span>` : "";
    const meta = (right) => `<div class="game-meta bbm"><span class="game-meta-left"><span class="bbm-t ${g.round === "BOWL" ? "bowl" : "cfp"}">${esc(String(g.name || "").replace(/ Game$/, "").replace(/^CFP /, ""))}</span><span class="bbm-k">${esc(kick)}${tv}</span></span><span class="bbm-r"><span class="game-meta-right">${g.round !== "BOWL" ? `<em class="bbx-x${m}" role="button" tabindex="0" data-bbinfo="${m === 1 ? "×1: the first round counts like a bowl." : `×${m}: every pick on this game scores ${m === 2 ? "double" : "triple"} (a lock still adds a flat +3 or −3).`}">×${m}</em>` : ""}${right}${g.espnId && g.home && g.away && typeof openInsights === "function" ? `<button type="button" class="insights-btn ic" data-bbinfo="${esc(g.id)}" aria-label="Info for ${esc(g.away)} at ${esc(g.home)}">i</button>` : ""}</span></span></div>`;
    if (!g.home || !g.away) return `<div class="game-card bbx-tbd" data-bbid="${esc(g.id)}">${meta("")}${qfPreview(g) || `<p class="bbx-none">Teams TBD</p>`}</div>`;
    const ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread;
    const sg = { id: g.id, away: g.away, home: g.home, awayShort: shortOf(g.awayShort || g.away), homeShort: shortOf(g.homeShort || g.home), awayId: g.awayId, homeId: g.homeId, favorite: g.favorite, spread: ln ?? "?" };
    let body = typeof matchupCardsHtml === "function" ? matchupCardsHtml(sg, p ? { team: p.team, mode: p.mode } : null) : "";
    // Points at the multiplier, and the buttons dead once it has kicked off.
    if (m > 1) body = body.replace(/<span class="pk-pts">(\d+)<i>PT<\/i><\/span>/g, (x, n) => `<span class="pk-pts">${Number(n) * m}<i>PT</i></span>`).replace(/, (\d) points"/g, (x, n) => `, ${Number(n) * m} points"`).replace(/, 2 points"/g, `, ${2 * m} points"`);
    // Ranks the season card reads from its own live feed: ESPN's, from the game.
    // Records under the names (the season card's slot, fed from ESPN's game).
    [[g.away, g.awayRecord], [g.home, g.homeRecord]].forEach(([t, r]) => { if (!r) return; const a = body.indexOf(`data-tm="${t}"`), e = a < 0 ? -1 : body.indexOf('<span class="hz-rec">', a); if (e > 0) { const z = body.indexOf("</span>", e) + 7; body = `${body.slice(0, e)}<span class="hz-rec">${esc(r)}</span>${body.slice(z)}`; } });
    [[g.away, g.awayRank], [g.home, g.homeRank]].forEach(([t, r]) => { if (!(r > 0 && r <= 25)) return; const a = body.indexOf(`data-tm="${t}"`), e = a < 0 ? -1 : body.indexOf("</span>", body.indexOf('class="tm-lg"', a)); if (e > 0 && !body.slice(a, e).includes("tm-rk")) body = `${body.slice(0, e)}<b class="tm-rk">#${r}</b>${body.slice(e)}`; });
    if (done) body = body.replace(/<button class="pick-mini-btn/g, '<button disabled class="pick-mini-btn');
    const lockUsed = Object.entries(S.draft).some(([id, x]) => x?.lock && id !== g.id && S.games.find((y) => y.id === id)?.windowId === g.windowId);
    const lockOk = (S.cfg?.lockWindows || ["W1", "W2"]).includes(g.windowId);
    // Late lock: the window has locked but you have no lock in it, so you can
    // still lock one of your ATS picks on a game not yet started (the Worker checks).
    const lateOk = !!S.cfg?.lateLock && winLocked(g.windowId) && !started(g) && g.status !== "VOID" && lockOk && p?.mode === "ATS" && !p.lock && !lockUsed;
    const lk = p?.mode === "ATS" && !done && lockOk ? (p.lock ? `<button type="button" class="lotw-btn hdr on" data-bblock="${esc(g.id)}" title="Your lock: tap to take it off">🔒 LOCKED</button>` : lockUsed ? "" : `<button type="button" class="lotw-btn hdr" data-bblock="${esc(g.id)}" title="Lock: +${2 * m + 3} if it hits, −3 if it misses">🔒 LOCK IT</button>`) : p?.lock ? `<span class="lotw-btn hdr on done" role="button" tabindex="0" data-bbinfo="🔒 Your lock for this window. It can’t change once the window locks.">🔒 LOCK</span>` : lateOk ? `<button type="button" class="lotw-btn hdr" data-bblate="${esc(g.id)}" title="Window is locked, but you can still lock this pick before kickoff: +3 more if it hits, −3 if it misses. It can't be undone.">🔒 LOCK IT</button>` : "";
    const auto = done && !p && g.status !== "VOID" && pickLocked(g.windowId) ? `<p class="bbx-auto">No pick · 0 pts</p>` : "";
    const res = started(g) && g.status !== "VOID" ? resultStrip(g, p || null) : "";
    return `<div class="game-card${done ? " game-locked" : ""}${p ? " game-submitted" : ""}${p?.lock ? " lotw" : ""}" data-bbid="${esc(g.id)}">${meta(lk)}${body}${auto}${res}</div>`;
  }
  const savedLabel = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" }).toUpperCase();

  // The season's Picks layout, piece for piece: the countdown board (next
  // kickoff, YOUR CARD), your place, the bracket where the lock bar sits,
  // the window's game cards, then the tiebreaker card.
  const shortT = (t) => shortOf(t || "");
  function countdownHtml(gs) {
    const next = gs.filter((g) => !started(g) && g.home && g.away).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
    if (!next) return "";
    const ms = Date.parse(next.kickoff) - Date.now(), tot = Math.max(0, Math.floor(ms / 1000));
    const parts = [["DAYS", Math.floor(tot / 86400)], ["HRS", Math.floor((tot % 86400) / 3600)], ["MIN", Math.floor((tot % 3600) / 60)], ["SEC", tot % 60]].filter(([, v], i) => i > 0 || v > 0);
    const cells = parts.map(([k, v]) => `<span class="cd-cell"><b>${String(v).padStart(2, "0")}</b><em>${k}</em></span>`).join('<i class="cd-colon">:</i>');
    const open = gs.filter((g) => g.home && g.away), picked = open.filter((g) => S.draft[g.id]).length;
    const riding = open.reduce((n, g) => { const p = S.draft[g.id]; return n + (p ? (p.mode === "ATS" ? 2 : p.team === g.favorite ? 1 : 3) * mult(g) : 0); }, 0);
    const chip = (ok, txt) => `<span class="cd-chip ${ok ? "ok" : "miss"}">${txt} ${ok ? "✓" : "!"}</span>`;
    const first = gs.filter((g) => g.home).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
    const lg = (id) => id && typeof logoUrl === "function" ? `<img class="cd-logo" src="${logoUrl(id)}" alt="" loading="lazy">` : "";
    return `<div class="picks-countdown bbx-cd${ms < 3600e3 ? " soon" : ""}"><span class="cd-top"><span class="cd-left"><span class="cd-label"><u></u>${next.id === first?.id ? "FIRST UP" : "NEXT UP"}<span class="cd-match">${lg(next.awayId)}<span>${esc(shortT(next.away))} <i>at</i> ${esc(shortT(next.home))}</span>${lg(next.homeId)}</span></span><span class="cd-cells">${cells}</span></span><span class="cd-card"><em>YOUR CARD</em><span class="cd-riding"><b>${riding}</b><i>PTS<br>RIDING</i></span><span class="cd-status">${(() => { const w = (S.cfg?.windows || []).find((x) => x.id === gs[0]?.windowId); return w && Date.now() < Date.parse(w.opensAt || 0) ? `<span class="cd-chip soon">Opens ${esc(new Date(w.opensAt).toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "short" }))}</span>` : chip(picked === open.length, `${picked}/${open.length}`); })()}</span></span></span></div>`;
  }
  // The ticker: the signed-in member's Bowl Blitz at a glance (place and
  // points, win chance, the gap to the lead, this week's record, what the
  // open window still needs and when it locks, the bracket), scrolling. Tap
  // to stop or start it; flick it and it coasts, then picks up its pace.
  function placeHtml() {
    const r = S.st?.rows || [], i = r.findIndex((x) => x.manager === me()), mine = r[i], now = Date.now(); S.tkTag = "";
    // Each item opens what it's about (data-tkgo, see tkAct).
    const it = (cls, k, v, go) => `<span class="tk-i ${cls}"${go ? ` data-tkgo="${esc(go)}" role="button" tabindex="0"` : ""}>${k ? `<i>${k}</i>` : ""}<b>${v}</b></span>`;
    const pts = (v) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v)}`, items = [];
    if (mine) {
      const tied = r.filter((x) => x.overall === mine.overall).length > 1, place = 1 + r.filter((x) => x.overall > mine.overall).length;
      S.tkTag = `<span class="tk-tag${mine.overall < 0 ? " neg" : ""}" data-tkgo="standings" role="button" tabindex="0"><b>${tied ? `T${place}` : ordinal(place).toUpperCase()}</b><span>${mine.overall < 0 ? "−" : ""}${Math.abs(mine.overall)}<small>PTS</small></span></span>`;
      // WIN% as the leaderboard names it (overall), then this week's prize
      // chance right beside it, so the two can't be mistaken for each other.
      if (mine.chance != null) items.push(it("live", "OVERALL WIN%", `${mine.chance >= 99.5 ? "99%+" : mine.chance > 0 && mine.chance < 1 ? "<1%" : `${Math.round(mine.chance)}%`}`, "path"));
      const wkAt = items.length;
      // A prize week just finished: who won it, and where you finished.
      const F = bbWeekFinal(r);
      if (F) { const iWon = F.win.some((x) => x.manager === me()), myW = F.wp(mine), myPl = 1 + F.rows.filter((x) => F.wp(x) > myW).length, mr = mine.rec?.[F.w];
        items.push(it(iWon ? "up" : "lead", `${F.w} FINAL`, `${iWon ? "You win" : `${F.win.map((x) => esc(sh(x.manager))).join(" & ")} ${F.win.length > 1 ? "split" : "wins"}`}${F.prize ? ` $${F.each}` : ""}${F.byTb ? " on the tiebreaker" : ""}`, "standings"));
        if (!iWon) items.push(it("live", `YOUR ${F.w}`, `${ordinal(myPl).toUpperCase()} · ${myW} pts${mr ? ` · ${mr[0]}–${mr[1]}` : ""}`, `score:${F.w}`)); }
      // The lead: how far ahead, tied, or how far back.
      const top = Math.max(...r.map((x) => x.overall)), leaders = r.filter((x) => x.overall === top), next = Math.max(...r.filter((x) => x.overall < top).map((x) => x.overall), -Infinity);
      if (mine.overall === top) items.push(leaders.length > 1 ? it("lead", "TIED FOR 1ST", `with ${leaders.filter((x) => x.manager !== me()).map((x) => esc(sh(x.manager))).join(", ")}`, "standings") : it("lead", "1ST BY", `${Number.isFinite(next) ? top - next : 0}`, "standings"));
      else items.push(it("lead", "LEADER", `${leaders.map((x) => esc(sh(x.manager))).join(", ")} ${top} · you're ${top - mine.overall} back`, "standings"));
      // This week's record, while it's being played.
      const lw = (S.cfg?.windows || []).find((w) => winLocked(w.id) && S.games.some((g) => g.windowId === w.id && g.status !== "FINAL" && g.status !== "VOID")), rec = lw && mine.rec?.[lw.id];
      if (rec) items.push(it(rec[0] >= rec[1] ? "up" : "down", `${lw.id} RECORD`, `${rec[0]}–${rec[1]}`, `score:${lw.id}`));
      // This week's prize: your chance at it, from the week's Path to Win
      // math (cached until a score or the standings change).
      const pw = lw && (S.cfg?.payouts?.windows || { W1: 1, W2: 1 })[lw.id] ? lw.id : null;
      if (pw && S.allp?.games) {
        const c = bbWeekChances(pw)?.[me()], p = c == null ? null : c / 100; if (p != null) items.splice(wkAt, 0, it(p >= 0.5 ? "up" : "live", `${pw} WIN%`, p >= 0.995 ? "99%+" : p > 0 && p < 0.01 ? "<1%" : `${Math.round(p * 100)}%`, `pathw:${pw}`));
      }
      // Best and worst pick so far: a spread pick against the line, a winner
      // pick by the final margin ("Iowa +4 · missed by 17").
      const myP = S.entry?.picks || {}, done = S.games.filter((g) => g.status === "FINAL" && myP[g.id]?.team).map((g) => {
        const p = myP[g.id], hs = Number(g.homeScore), as = Number(g.awayScore), mg = p.team === g.home ? hs - as : as - hs, L = wiLine(g), fav = p.team === g.favorite;
        return { g, p, L, fav, by: p.mode === "ATS" ? (fav ? mg - L : mg + L) : mg };
      }).filter((x) => x.by !== 0);
      const lab = (x) => `${typeof logoUrl === "function" ? `<img class="tk-lg" src="${logoUrl(x.p.team === x.g.home ? x.g.homeId : x.g.awayId)}" alt="" onerror="this.remove()">` : ""}${esc(shortOf(x.p.team))} ${x.p.mode === "ATS" ? `${x.fav ? "−" : "+"}${x.L}` : "to win"}`;
      const worst = done.filter((x) => x.by < 0).sort((a, b) => a.by - b.by)[0], best = done.filter((x) => x.by > 0).sort((a, b) => b.by - a.by)[0];
      if (best) items.push(it("up", "BEST PICK", `${lab(best)} · ${best.p.mode === "ATS" ? "covered" : "won"} by ${best.by}`, `game:${best.g.id}`));
      if (worst) items.push(it("down", "WORST PICK", `${lab(worst)} · ${worst.p.mode === "ATS" ? "missed" : "lost"} by ${-worst.by}`, `game:${worst.g.id}`));
    }
    // The window open for picks: how full the card is, what's missing, and the lock clock.
    const w = (S.cfg?.windows || []).find((x) => !winLocked(x.id) && now >= Date.parse(x.opensAt || 0));
    if (w) {
      const gs = S.games.filter((g) => g.windowId === w.id && g.home && g.away && g.status !== "VOID"), n = gs.filter((g) => S.draft[g.id]?.team).length;
      const lockAt = Math.min(...gs.map((g) => Date.parse(g.kickoff)).filter(Number.isFinite)), left = lockAt - now, d = Math.floor(left / 864e5), h = Math.floor((left % 864e5) / 36e5), mm = Math.floor((left % 36e5) / 6e4);
      if (me()) items.push(it(n === gs.length ? "up" : "due", `${w.id} PICKS MADE`, `${n}/${gs.length}`, `picks:${w.id}`));
      if (Number.isFinite(left) && left > 0) items.push(it(left < 864e5 ? "due" : "live", `${w.id} LOCKS IN`, d ? `${d}D ${h}H` : h ? `${h}H ${mm}M` : `${mm}M`, `picks:${w.id}`));
      if (me() && (S.cfg?.lockWindows || ["W1", "W2"]).includes(w.id) && !gs.some((g) => S.draft[g.id]?.lock)) items.push(it("due", `${w.id} 🔒 LOCK`, "not set", `pend:${w.id}`));
      if (me() && tbGame(w.id) && S.tbs?.[w.id] == null) items.push(it("due", `${w.id} TIEBREAKER`, "not set", `pend:${w.id}`));
    }
    // The bracket: points so far and whether the champion is still alive.
    if (mine && Date.parse(S.cfg?.titleTicket?.locksAt || 0) <= now) {
      const ch = S.ticket?.champion || S.entry?.ticket?.champion, out = ch && S.games.some((g) => g.status === "FINAL" && g.round && g.round !== "BOWL" && (g.home === ch || g.away === ch) && (g.homeScore > g.awayScore ? g.away : g.home) === ch);
      const chId = (S.cfg?.titleTicket?.bracket || []).find((x) => x.team === ch)?.id;
      items.push(it("brk", "🏆 BRACKET", `${mine.ticket || 0} PTS${ch ? ` · champ ${chId && typeof logoUrl === "function" ? `<img class="tk-lg" src="${logoUrl(chId)}" alt="" onerror="this.remove()">` : ""}${esc(shortOf(ch))} ${out ? "out" : "alive"}` : ""}`, "brackets").replace('class="tk-i brk"', `class="tk-i ${out ? "down" : "brk"}"`));
    }
    // Fantasy's playoff games this week (the winners bracket), live:
    // "Jake 112.4 v 98.1 Curt", the leader's side in green.
    for (const m of (S.fx?.live?.matchups || []).filter((x) => x.tier === "WINNERS_BRACKET" && x.away?.owner && x.home?.owner)) {
      const a = Number(m.away.points) || 0, h = Number(m.home.points) || 0, f = (v) => v.toFixed(1), nm = (o, win) => `<span class="${win ? "tk-w" : ""}">${esc(sh(o))}</span>`;
      items.push(it("live", m.final ? "FANTASY FINAL" : "FANTASY PLAYOFF", `${nm(m.away.owner, a > h)} ${f(a)} <s>v</s> ${f(h)} ${nm(m.home.owner, h > a)}`, "fantasy"));
    }
    if (!items.length) items.push(it("live", "BOWL BLITZ", "standings, picks and the bracket"));
    const set = items.join('<span class="tk-sep" aria-hidden="true"></span>') + '<span class="tk-sep" aria-hidden="true"></span>';
    if (TK.anim) S.tkX = tkNow();
    return `<div class="bbx-tk${S.tkPaused ? " paused" : ""}" role="marquee" aria-label="Your Bowl Blitz">${S.tkTag || `<span class="tk-tag"><b>BOWL BLITZ</b></span>`}<div class="tk-vp"><div class="tk-track" style="transform:translateX(${Math.round(S.tkX || 0)}px)"><span class="tk-set">${set}</span><span class="tk-set" aria-hidden="true">${set}</span></div></div></div>`;
  }
  // One animation loop for the ticker: drifts left, coasts after a flick,
  // wraps around; stops while paused, hidden or off screen.
  // The steady drift runs on the compositor (a Web Animation), not a frame
  // loop: the loop redrew the page 60 times a second and was 70% of the idle
  // CPU (Dec 23). The loop runs only for a drag, a flick or a pause.
  const TK = { v: 0, drag: null, last: 0, raf: 0, anim: null, el: null, W: 0, D: 0 };
  const tkSpeed = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : -52);
  const tkNow = () => { const a = TK.anim; if (a && TK.el?.isConnected && TK.D) return -(((Number(a.currentTime) || 0) % TK.D) / TK.D) * TK.W; return S.tkX || 0; };
  const tkStop = () => { if (!TK.anim) return; S.tkX = tkNow(); TK.anim.cancel(); TK.anim = null; if (TK.el?.isConnected) TK.el.style.transform = `translateX(${S.tkX}px)`; };
  function tkCruise(el) {
    const W = el.firstElementChild?.offsetWidth || 0, sp = -tkSpeed(); if (!W || S.tkPaused || !sp || typeof el.animate !== "function") return false;
    let x = S.tkX || 0; while (x <= -W) x += W; while (x > 0) x -= W; S.tkX = x;
    TK.W = W; TK.D = (W / sp) * 1000; TK.el = el; el.style.transform = "";
    TK.anim = el.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${-W}px)` }], { duration: TK.D, iterations: Infinity });
    TK.anim.currentTime = (-x / W) * TK.D; return true;
  }
  function tkLoop(t) {
    TK.raf = 0; const el = document.querySelector("#bbx .bbx-tk .tk-track"); if (!el || document.hidden) return;
    tkStop();
    // Cruising again (no drag, the flick has coasted out): hand back to the compositor.
    if (!TK.drag && Math.abs(TK.v - (S.tkPaused ? 0 : tkSpeed())) <= 2 && tkCruise(el)) { TK.v = tkSpeed(); return; }
    const dt = Math.min(0.05, (t - (TK.last || t)) / 1000); TK.last = t;
    const W = el.firstElementChild?.offsetWidth || 0;
    if (!TK.drag) {
      const base = S.tkPaused ? 0 : tkSpeed();
      // A flick coasts and slows to the cruising pace (or to a stop when paused).
      if (Math.abs(TK.v - base) > 2) TK.v = base + (TK.v - base) * Math.pow(0.06, dt); else TK.v = base;
      S.tkX = (S.tkX || 0) + TK.v * dt;
    }
    if (W) { while (S.tkX <= -W) S.tkX += W; while (S.tkX > 0) S.tkX -= W; }
    el.style.transform = `translateX(${S.tkX}px)`;
    if (TK.v !== 0 || TK.drag || (!S.tkPaused && tkSpeed())) TK.raf = requestAnimationFrame(tkLoop);
  }
  // What a ticker item opens: standings, your Path to Win, the round on the
  // scoreboard, a game, the picks for a window, the lock and tiebreaker
  // pop-up, the bracket standings.
  // Fantasy's live scores for the ticker: the Worker's minute cache, fetched
  // with the board and again each minute while Bowl Blitz is on screen.
  async function loadFx() { try { const r = await fetch(`${W}/fantasy?live=1&t=${Math.floor(Date.now() / 60000)}`); if (r.ok) { const j = await r.json(); const was = JSON.stringify(S.fx?.live?.matchups || null); S.fx = { live: j.live || null }; if (JSON.stringify(S.fx.live?.matchups || null) !== was && document.getElementById("bbx")) paint(); } } catch {} }
  setTimeout(loadFx, 1500); setInterval(() => { if (!document.hidden && document.getElementById("bbx")) loadFx(); }, 60000);
  function tkAct(go) {
    const [k, v] = String(go || "").split(":"); tk("bb-ticker-go", go);
    // Move the app to the page that holds it, so the bottom nav follows.
    const toPicks = () => { if (S.where !== "picks" && typeof showPicksScreen === "function") showPicksScreen(); }, toScores = () => { if (S.where !== "scores" && typeof showScoreboard === "function") showScoreboard(); };
    if (k === "standings" || k === "score") toScores(); if (k === "picks" || k === "pend") toPicks();
    if (k === "standings") { S.tab = "standings"; paint(); return document.querySelector("#bbx .bbx-st, #bbx .rankings-list")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (k === "path") return bbPathRun(me(), false, "ALL");
    if (k === "pathw") return bbPathRun(me(), false, v);
    if (k === "score") { S.tab = "standings"; S.scoreWin = v; return paint(); }
    if (k === "game") return openGameTap(v);
    if (k === "picks") { S.tab = "picks"; S.win = v; paint(); return setTimeout(() => document.querySelector("#bbx .games-list")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }
    if (k === "pend") { S.tab = "picks"; S.win = v; S.pendForce = v; S.popDone = { ...(S.popDone || {}), [v]: false }; return paint(); }
    if (k === "brackets") return openBrackets();
    if (k === "fantasy" && typeof showHistory === "function") return showHistory();
  }
  document.addEventListener("click", (e) => { const g = e.target.closest?.("#bbx .tk-tag[data-tkgo]"); if (g) tkAct(g.dataset.tkgo); });
  document.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const g = e.target.closest?.("#bbx [data-tkgo]"); if (g) { e.preventDefault(); tkAct(g.dataset.tkgo); } });
  const tkKick = () => { if (!TK.raf) { TK.last = 0; TK.raf = requestAnimationFrame(tkLoop); } };
  document.addEventListener("pointerdown", (e) => {
    const vp = e.target.closest?.("#bbx .bbx-tk .tk-vp"); if (!vp) return;
    tkStop(); if (TK.raf) { cancelAnimationFrame(TK.raf); TK.raf = 0; }
    TK.drag = { x0: e.clientX, x: e.clientX, t: performance.now(), sx: S.tkX || 0, moved: false, id: e.pointerId, hist: [], go: e.target.closest?.("[data-tkgo]") || null };
  });
  document.addEventListener("pointermove", (e) => {
    const d = TK.drag; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0; if (Math.abs(dx) > 6) d.moved = true;
    if (d.moved) { S.tkX = d.sx + dx; d.hist.push([performance.now(), e.clientX]); if (d.hist.length > 6) d.hist.shift(); tkKick(); }
  });
  const tkUp = (e) => {
    const d = TK.drag; if (!d || e.pointerId !== d.id) return; TK.drag = null;
    // A tap on an item opens it; a tap between items stops or starts the ticker.
    const go = !d.moved && (d.go || document.elementFromPoint(e.clientX, e.clientY)?.closest?.("#bbx [data-tkgo]"));
    if (go) return tkAct(go.dataset.tkgo);
    if (!d.moved) { S.tkPaused = !S.tkPaused; document.querySelector("#bbx .bbx-tk")?.classList.toggle("paused", S.tkPaused); tk("bb-ticker", S.tkPaused ? "pause" : "play"); TK.v = S.tkPaused ? 0 : tkSpeed(); tkKick(); return; }
    // Flick: the speed over the last few moves, capped.
    const h = d.hist, a = h[0], b = h[h.length - 1]; TK.v = a && b && b[0] > a[0] ? Math.max(-2400, Math.min(2400, ((b[1] - a[1]) / (b[0] - a[0])) * 1000)) : 0;
    tk("bb-ticker", "flick"); tkKick();
  };
  document.addEventListener("pointerup", tkUp); document.addEventListener("pointercancel", tkUp);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tkKick(); });
  const ordinal = (n) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
  // Weekly Picks | Bracket: one switch (bracket ✓ once saved, ! while it is
  // due), and on Picks one line saying where your bracket stands.
  function bracketSwitch() {
    const tt = S.cfg?.titleTicket || {}, tk = S.entry?.ticket || {}, shut = Date.now() >= Date.parse(tt.locksAt || 0);
    const n = Object.values(tk.path || {}).filter(Boolean).length, done = !!tk.champion;
    const open = S.games.filter((g) => g.windowId === S.win && g.home && g.away), picked = open.filter((g) => S.draft[g.id]).length;
    const bk = done ? `<em class="ok">✓</em>` : shut ? `<em>${Object.entries(tk.path || {}).filter(([k, t]) => t && bkFate(k, t) === "hit").length}/11 right</em>` : `<em class="due">${n}/11</em>`;
    return `<div class="bbx-seg"><button type="button" class="${S.tab === "picks" ? "on" : ""}" data-bbtab="picks"><b>Weekly Picks</b><em>${picked}/${open.length}</em></button><button type="button" class="bk${S.tab === "ticket" ? " on" : ""}" data-bbtab="ticket"><b>🏆 Bracket</b>${bk}</button><button type="button" class="hw${S.tab === "rules" ? " on" : ""}" data-bbtab="rules" aria-label="How it works"><b>📋</b></button></div>`;
  }
  function bracketBar() { return bracketSwitch(); }
  // The pick sheet: a row a game with your team's logo, your pick (the line,
  // WIN, the lock), who it is against, when or the score, and the points:
  // at stake before it is final (+4, +7 / −3 on a lock), then what it paid.
  function pickSheet(gs, tg, tv) {
    const rows = gs.filter((g) => g.home && g.away && g.status !== "VOID"), now = Date.now();
    // Never "No pick" on a read that failed: say so and keep trying.
    if (!S.entryOk && me() && !rows.some((g) => S.draft[g.id]?.team)) return `<div class="ps"><div class="ps-h"><b>${esc(S.win)} PICK SHEET</b><span></span></div><p class="bbx-none ps-wait">Loading your picks…</p></div>`;
    const when = (g) => { const d = new Date(g.kickoff), o = { timeZone: "America/New_York" }, soon = Date.parse(g.kickoff) - now < 6 * 864e5; return `${d.toLocaleString("en-US", { ...o, weekday: "short" })}${soon ? "" : ` ${d.toLocaleString("en-US", { ...o, month: "numeric", day: "numeric" })}`} ${d.toLocaleString("en-US", { ...o, hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(" AM", "a").replace(" PM", "p")}`; };
    let w = 0, l = 0, won = 0, riding = 0;
    const lk = `<svg class="ps-lk" viewBox="0 0 16 18" width="10" height="11" aria-label="lock"><path d="M4 8V5.5a4 4 0 0 1 8 0V8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="1.5" y="7.5" width="13" height="9.5" rx="2.2" fill="currentColor"/></svg>`;
    const body = rows.map((g) => {
      const p = S.draft[g.id], fin = g.status === "FINAL", live = g.status === "LIVE", ln = wiLine(g);
      const opp = p?.team ? (p.team === g.home ? g.away : g.home) : null, mine = p?.team ? (p.team === g.home ? g.homeId : g.awayId) : null, oppId = opp ? (opp === g.home ? g.homeId : g.awayId) : null;
      const o = (live || fin) && p?.team ? outcomeUi(p, g) : null, lock = p?.lock && p.mode === "ATS";
      const stake = p?.team ? bbWorth(g, p) + (lock ? 3 : 0) : 0, pts = fin && p?.team ? bbPts(g, p) ?? 0 : null;
      if (fin && o === "WIN") w++; if (fin && o === "LOSS") l++; if (pts != null) won += pts; else if (p?.team) riding += stake;
      const pick = !p?.team ? `<b class="ps-none">No pick</b>` : `<b data-ab="${esc(p.team === g.home ? g.homeAbbr || "" : g.awayAbbr || "")}">${esc(shortOf(p.team))}</b><em>${p.mode === "ATS" ? (ln ? `${p.team === g.favorite ? "−" : "+"}${ln}` : "PK") : "WIN"}${lock ? lk : ""}</em>`;
      // Scores from your side (your team first); a final reads W or L for your team.
      const ms = p?.team ? Number(p.team === g.home ? g.homeScore : g.awayScore) : null, os = p?.team ? Number(p.team === g.home ? g.awayScore : g.homeScore) : null, side = (a, b) => (p?.team ? `${esc(a)}–${esc(b)}` : `${esc(g.awayScore)}–${esc(g.homeScore)}`);
      const st = live ? `<span class="ps-st live">${side(ms ?? 0, os ?? 0)}</span>` : fin ? `<span class="ps-st">${p?.team ? `<b class="${ms > os ? "w" : "l"}">${ms > os ? "W" : "L"}</b> ` : "F "}${side(ms, os)}</span>` : `<span class="ps-st">${esc(when(g))}</span>`;
      const ptsH = !p?.team ? `<span class="ps-pts none">0</span>` : pts != null ? `<span class="ps-pts ${o === "WIN" ? "w" : o === "LOSS" ? "l" : "z"} badge">${o === "LOSS" && pts === 0 ? "✕ 0" : `${pts > 0 ? "+" : pts < 0 ? "−" : ""}${Math.abs(pts)}`}</span>` : `<span class="ps-pts${live ? (o === "WIN" ? " lw" : o === "LOSS" ? " ll" : "") : ""}">+${stake}${lock ? `<small>−3</small>` : ""}</span>`;
      // How far it hit or missed (as the ticker's best and worst pick says it).
      const by = fin && p?.team && Number.isFinite(ms) && Number.isFinite(os) ? (() => { const mg = ms - os, fav = p.team === g.favorite; return p.mode === "ATS" ? (fav ? mg - ln : mg + ln) : mg; })() : null;
      const byTxt = by == null ? "" : by === 0 ? "push" : p.mode === "ATS" ? `${by > 0 ? "covered" : "missed"} by ${String(Math.abs(by)).replace(/\.5$/, "½")}` : `${by > 0 ? "won" : "lost"} by ${Math.abs(by)}`;
      // Who took the same side as you (Jake, Dec 31): picks are public once
      // the week locks, which is when the sheet shows. Alone is gold.
      const con = (() => { const ap = S.allp; if (!p?.team || !ap?.games?.includes(g.id)) return ""; const OUT = optedOut(), all = Object.entries(ap.picks || {}).filter(([n, x]) => !OUT.has(n) && x?.[g.id]?.team), N = all.length; if (N < 2) return ""; const withMe = all.filter(([, x]) => x[g.id].team === p.team), k = withMe.length, others = withMe.map(([n]) => n).filter((n) => n !== me());
        // Short once a result line sits before it ("covered by 6½ · 4 of 7"); names only when there's room.
        const tight = !!byTxt;
        if (k >= N) return `<span class="ps-con">${tight ? `all ${N}` : `everyone · ${N} of ${N}`}</span>`;
        if (k <= 1) return `<span class="ps-con alone">ALONE</span>`;
        return `<span class="ps-con">${tight ? `${k} of ${N}` : `with you ${k} of ${N}${others.length <= 2 ? ` · ${others.map((n) => esc(sh(n))).join(", ")}` : ""}`}</span>`; })();
      return `<button type="button" class="ps-r${fin ? " fin" : ""}${live ? " live" : ""}${o === "WIN" ? " hit" : o === "LOSS" ? " miss" : ""}${g.round && g.round !== "BOWL" ? " cfp" : ""}" data-bbgame="${esc(g.id)}"><span class="ps-lg">${mine ? lgS(mine, 22) : ""}</span><span class="ps-pk"><span class="ps-pl">${pick}${g.round && g.round !== "BOWL" ? `<i class="ps-cfp">CFP${mult(g) > 1 ? ` ×${mult(g)}` : ""}</i>` : ""}</span>${byTxt || con ? `<small class="ps-by">${byTxt ? `<span class="${by > 0 ? "w" : by < 0 ? "l" : ""}">${byTxt}</span>` : ""}${byTxt && con ? " · " : ""}${con}</small>` : ""}</span><span class="ps-vs">${opp ? `${oppId ? lgS(oppId, 14) : ""}<span class="ps-vt">${esc((opp === g.home ? g.homeAbbr : g.awayAbbr) || shortOf(opp))}</span>` : `<span class="ps-vt">${esc(shortOf(g.away))} @ ${esc(shortOf(g.home))}</span>`}</span>${st}${ptsH}</button>`;
    }).join("");
    const tbLine = tg ? `<div class="ps-tb">Tiebreaker · ${esc(shortOf(tg.away))} @ ${esc(shortOf(tg.home))} total <b>${tv ?? "–"}</b>${tg.status === "FINAL" ? ` · actual ${Number(tg.awayScore) + Number(tg.homeScore)}` : ""}</div>` : "";
    return `<div class="ps"><div class="ps-h"><b>${esc(S.win)} PICK SHEET</b><span>${w + l ? `<i>${w}–${l}</i> · ` : ""}<i>${won > 0 ? "+" : ""}${won}</i> won${riding ? ` · <i>${riding}</i> at stake` : ""}</span></div>${body}${tbLine}</div>`;
  }
  function picksTab() {
    if (S.bowlsOpen) return bowlPicker();
    const wins = S.cfg?.windows || [], now = Date.now();
    const chips = wins.map((w) => `<button type="button" class="bbx-w${w.id === S.win ? " on" : ""}${(() => { const wg = S.games.filter((g) => g.windowId === w.id && g.status !== "VOID"); return wg.length && wg.every((g) => g.status === "FINAL") ? " done" : ""; })()}" data-bbwin="${esc(w.id)}"${now < Date.parse(w.opensAt) ? ' data-soon="1"' : ""}><b>${esc(w.id)}</b><small>${esc(w.name)}</small></button>`).join("");
    const gs = S.games.filter((g) => g.windowId === S.win).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    const nc = S.games.find((g) => g.id === S.cfg?.tiebreakerGameId);
    const lg = (id) => id && typeof logoUrl === "function" ? `<img class="tb-logo" src="${logoUrl(id)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'" />` : "";
    // Every week's tiebreaker: its playoff game with the closest line (the
    // title game in W4), total combined points; locks with the week.
    const tg = tbGame(S.win), tv = S.tbs?.[S.win], tLock = pickLocked(S.win) || now < Date.parse(wins.find((w) => w.id === S.win)?.opensAt || 0);
    const tbWhy = { W1: "Breaks a tie for the week 1 $100: closest guess wins.", W2: "Breaks a tie for the week 2 $100: closest guess wins.", W3: "Breaks an overall tie after the title game total.", W4: "Breaks ties for the whole pot: closest guess wins." }[S.win] || "Closest guess wins a tie.";
    const tb = `<div class="tiebreaker-card${tv == null && tg ? " tb-missing" : ""}"${tg && pickLocked(S.win) ? ` data-bbinfo="${tv != null ? `Your ${esc(S.win)} tiebreaker is locked at ${tv}.` : `The ${esc(S.win)} tiebreaker locked at the first kickoff.`}"` : ""}><span class="tiebreaker-label">TIEBREAKER &middot; TOTAL POINTS<em class="tb-st${tv != null ? " ok" : ""}">${tv != null ? `✓ ${tv}` : "not set"}</em></span><div class="tiebreaker-row"><span class="tb-game">${tg && tg.away ? `${lg(tg.awayId)}<span class="tb-tm">${esc(shortT(tg.away))}</span><span class="tb-at">@</span>${lg(tg.homeId)}<span class="tb-tm">${esc(shortT(tg.home))}</span>` : `<span class="tb-tm">${S.win === "W4" ? "Title game" : "Set once the teams are known"}</span>`}</span><input type="number" class="tiebreaker-input" inputmode="numeric" min="0" max="200" placeholder="${tg && pickLocked(S.win) ? "🔒" : "?"}" value="${tv ?? ""}" data-bbtb="1"${!tg || tLock ? " disabled" : ""}><button type="button" class="tiebreaker-save${tv != null && (S.tbDraft == null || S.tbDraft === tv) ? " saved" : ""}" data-bbtbsave="1"${!tg || tLock ? " disabled" : ""}>${tv != null && (S.tbDraft == null || S.tbDraft === tv) ? "✓ SAVED" : "SAVE"}</button></div></div>`;
    // The bowl picker and ESPN status are set and hidden; ?bowls brings them back for Jake.
    const adminOn = me() === "Jake" && /[?&]bowls\b/.test(location.search);
    const add = adminOn ? `<button type="button" class="bbx-add" data-bbbowls="1">＋ Choose bowls (${(S.cfg?.bowls || []).length} in)</button>` : "";
    const ei = S.espn, info = adminOn ? `<p class="bbx-none bbx-ei">ESPN: ${ei ? `${ei.events} games · ${ei.cfpTeams}/${ei.cfp} playoff games with teams · ${new Date(ei.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}${ei.ok && !ei.ok.every(Boolean) ? " · a feed failed" : ""}` : "not reached yet"}</p>` : "";
    const wNow = wins.find((w) => w.id === S.win), soon = wNow && now < Date.parse(wNow.opensAt) ? `<p class="bbx-soon">👀 Preview · ${esc(wNow.id)} picks open ${esc(fmt(wNow.opensAt).replace(/:00/, ""))}</p>` : "";
    // The pass bar: what is left, and Submit, which locks the window again.
    const passBar = passOn(S.win) ? (() => { const gw = gs.filter((g) => g.home && g.away && g.status !== "VOID"), n = gw.filter((g) => S.draft[g.id]?.team).length, needL = (S.cfg?.lockWindows || ["W1", "W2"]).includes(S.win), hasL = gw.some((g) => S.draft[g.id]?.lock);
      return `<div class="bbx-pass"><div><b>🎟 ONE-TIME ${esc(S.win)} PASS</b><small>${n}/${gw.length} picks${needL ? ` · lock ${hasL ? "✓" : "not set"}` : ""}${tg ? ` · tiebreaker ${tv != null ? "✓" : "not set"}` : ""}</small></div><button type="button" data-bbpassdone="1">SUBMIT</button></div>`; })() : "";
    // Once a week kicks off (and no late pass is open), Picks turns into a
    // pick sheet (Jake, Dec 30: Logan flipped Picks and Scores to check his
    // picks): one screen, a row a game, your pick and what it is worth.
    if (pickLocked(S.win) && gs.some((g) => g.home && g.away)) return `${placeHtml()}${bracketBar()}<div class="bbx-ws">${chips}</div>${pickSheet(gs, tg, tv)}${add}${info}`;
    return `${placeHtml()}${countdownHtml(gs)}${bracketBar()}<div class="bbx-ws">${chips}</div>${soon}${passBar}${tb}<div class="games-list">${gs.map(gameCard).join("") || `<p class="bbx-none">No games in this window yet.</p>`}</div>${add}${info}`;
  }

  // The Title Ticket as the CFP bracket: each half's pods (the bye seed
  // against the first-round pair); tap a team to send it to the final, then
  // star your champion. Bracket from config (titleTicket.bracket).
  const logo = (id) => (id && typeof logoUrl === "function" ? `<img class="bbt-lg" src="${logoUrl(id)}" alt="" onerror="this.style.visibility='hidden'">` : `<span class="bbt-lg"></span>`);
  // The full bracket, left to right: First Round, Quarterfinals (the top
  // four seeds start here on byes), Semis, Final. Tap a team to move it on;
  // your two semi winners are your finalists, the final's winner your champ.
  const BK = { g1: [8, 9], g2: [5, 12], g3: [7, 10], g4: [6, 11], q1: [1, "g1"], q2: [4, "g2"], q3: [2, "g3"], q4: [3, "g4"], s1: ["q1", "q2"], s2: ["q3", "q4"], f: ["s1", "s2"] };
  const NEXT = { g1: "q1", g2: "q2", g3: "q3", g4: "q4", q1: "s1", q2: "s1", q3: "s2", q4: "s2", s1: "f", s2: "f" };
  // ESPN's abbreviation (OSU, UGA) from the bracket; else a short stand-in.
  // ESPN's own code for a team (UGA, TENN, IOWA) from the games feed.
  const espnAbbr = (t) => { for (const g of S.games) { if (g.home === t && g.homeAbbr) return g.homeAbbr; if (g.away === t && g.awayAbbr) return g.awayAbbr; } return ""; };
  const abbr = (x) => x.abbr || espnAbbr(x.team) || (/\s/.test(x.team.trim()) ? x.team.split(/\s+/).map((w) => w[0]).join("") : x.team.slice(0, 4)).toUpperCase();
  function bkPath() {
    // Rebuilt from the saved ticket when there is no fuller path on file.
    const t = S.ticket || {};
    if (!S.bk) S.bk = { ...(t.path || {}) };
    return S.bk;
  }
  function slotTeams(k, br, P) {
    const by = (n) => br.find((x) => x.seed === n);
    return BK[k].map((v) => (typeof v === "number" ? by(v) : br.find((x) => x.team === P[v]) || null));
  }
  // Jake's bowl slate: every ESPN bowl, tap to put it in or out, SAVE.
  function bowlPicker() {
    const L = S.bowls;
    if (!L) return `<p class="bbx-none">Loading the bowls from ESPN…</p>`;
    const on = new Set(S.bowlPick), w1 = [...on].filter((id) => { const b = L.find((x) => x.espnId === id); return b && Date.parse(b.kickoff) < Date.parse("2026-12-27T05:00:00Z"); }).length;
    const rows = L.map((b) => `<button type="button" class="bbx-bw${on.has(b.espnId) ? " on" : ""}" data-bbbowl="${esc(b.espnId)}"><span><b>${esc(b.name)}</b><small>${fmt(b.kickoff)}${b.network ? ` · ${esc(b.network)}` : ""}</small></span><span class="bbx-bw-mu">${b.away ? `<em>${tm(b.away, b.awayId)}</em><em>at ${tm(b.home, b.homeId)}</em>` : "TBD"}${b.favorite && b.spread ? `<small>${esc(b.favorite)} −${esc(b.spread)}</small>` : ""}</span><i>${on.has(b.espnId) ? "✓" : "+"}</i></button>`).join("");
    return `<div class="bbx-bwh"><b>${on.size} bowls in</b><small>${w1} through Dec 26 (W1) · ${on.size - w1} after (W2)</small></div>${rows || `<p class="bbx-none">ESPN has no bowls listed yet.</p>`}
      <div class="bbx-bwb"><button type="button" class="bbx-tm" data-bbbowlsx="1">Cancel</button><button type="button" class="bbx-save" data-bbbowlsave="1">SAVE BOWLS</button></div>`;
  }

  // Live bracket: each pick's fate from the CFP finals (won its game in
  // that round = hit, out of the playoff = miss, else still alive).
  const RND = { g: "R1", q: "QF", s: "SF", f: "NC" };
  function bkFate(k, team) {
    const fin = S.games.filter((g) => g.round !== "BOWL" && g.status === "FINAL" && g.home && g.away);
    const won = fin.some((g) => g.round === RND[k[0]] && (g.homeScore > g.awayScore ? g.home : g.away) === team);
    if (won) return "hit";
    return fin.some((g) => (g.home === team || g.away === team) && (g.homeScore > g.awayScore ? g.away : g.home) === team) ? "miss" : "alive";
  }
  function ticketTab() {
    const tt = S.cfg?.titleTicket || {}, br = tt.bracket || [], shut = Date.now() >= Date.parse(tt.locksAt);
    if (br.length < 12) return `<p class="bbx-none">The bracket fills in from ESPN once the 12-team field is set. Pick it through to a champion before ${fmt(tt.locksAt)}.</p><p class="bbx-none">ESPN so far: ${S.games.filter((g) => g.round !== "BOWL" && g.home).length} of 11 playoff games have teams.</p>`;
    const P = bkPath();
    const chip = (k, x) => x ? `<button type="button" class="bbk-t${P[k] === x.team ? ` on${shut ? ` f-${bkFate(k, x.team)}` : ""}` : P[k] ? " out" : ""}" data-bbk="${k}" data-t="${esc(x.team)}"${shut ? " disabled" : ""}><i>${x.seed}</i>${logo(x.id)}<b>${esc(x.team)}</b></button>` : `<span class="bbk-t tbd"><b>—</b></span>`;
    // Where this game's winner goes: the next round's other side (a bye
    // team, your pick from the game beside it, or that game still open).
    const RN = { q: "QUARTERS", s: "SEMIS", f: "FINAL" };
    const nextHtml = (k) => {
      const n = NEXT[k];
      if (!n) { const c = br.find((x) => x.team === P.f); return `<div class="bbk-nx champ"><em>CHAMP</em>${c ? `${logo(c.id)}<b>${esc(abbr(c))}</b>` : `<b>🏆</b>`}</div>`; }
      const other = BK[n].find((v) => v !== k);
      const x = typeof other === "number" ? br.find((t) => t.seed === other) : br.find((t) => t.team === P[other]);
      const label = typeof other === "number" ? "" : (() => { const [a, b] = slotTeams(other, br, P); return a && b ? `${a.seed}/${b.seed}` : ""; })();
      return `<div class="bbk-nx"><em>${RN[n[0]]}</em><small>vs</small>${x ? `${logo(x.id)}<b><i>${x.seed}</i> ${esc(abbr(x))}</b>` : `<b class="tbd">Winner ${label}</b>`}</div>`;
    };
    const game = (k) => { const [a, b] = slotTeams(k, br, P); return `<div class="bbk-g"><div class="bbk-pair">${chip(k, a)}${chip(k, b)}</div>${nextHtml(k)}</div>`; };
    const champ = br.find((x) => x.team === P.f);
    // Two rounds on screen at a time (the one to pick and where its winners
    // go); finishing a round slides the next one in. Round chips go back.
    const R = [["1ST ROUND", ["g1", "g2", "g3", "g4"]], ["QUARTERS", ["q1", "q2", "q3", "q4"]], ["SEMIS", ["s1", "s2"]], ["FINAL", ["f"]]];
    if (S.bkStage == null) S.bkStage = Math.max(0, R.findIndex(([, ks]) => ks.some((k) => !P[k])));
    if (S.bkStage < 0) S.bkStage = 3;
    const view = S.bkStage;
    // Under the final: your whole bracket at a glance, round by round.
    const recap = () => { const tm = (t) => { const x = br.find((y) => y.team === t); return x ? `<span class="bbk-rc-t">${logo(x.id)}<i>${x.seed}</i><b>${esc(abbr(x))}</b></span>` : `<span class="bbk-rc-t tbd"><b>—</b></span>`; };
      const line = (lab, ks) => `<div class="bbk-rc-r"><em>${lab}</em><span>${ks.map((k) => tm(P[k])).join("")}</span></div>`;
      return `<div class="bbk-rc"><div class="bbx-k">YOUR BRACKET</div>${line("1ST RD WINS", ["g1", "g2", "g3", "g4"])}${line("QTR WINS", ["q1", "q2", "q3", "q4"])}${line("FINALISTS", ["s1", "s2"])}${line("CHAMP", ["f"])}</div>`; };
    // Each round has its own shape: first round and quarters with where the
    // winner goes; semis as two labelled games feeding a title preview; the
    // final as a head-to-head pick.
    const seedTxt = (x) => x ? `No. ${x.seed} seed` : "";
    const plainGame = (k, lab) => { const [a, b] = slotTeams(k, br, P); return `<div class="bbk-lab">${lab}</div><div class="bbk-g solo"><div class="bbk-pair">${chip(k, a)}${chip(k, b)}</div></div>`; };
    const finSide = (t) => { const x = br.find((y) => y.team === t); return x ? `<div class="bbk-fp">${logo(x.id)}<b>${esc(x.team)}</b><small>${seedTxt(x)}</small></div>` : `<div class="bbk-fp tbd"><b>?</b><small>Pick a semifinal</small></div>`; };
    const semisCol = () => `${plainGame("s1", "SEMIFINAL 1")}${plainGame("s2", "SEMIFINAL 2")}
      <div class="bbk-proj"><div class="bbx-k">YOUR PROJECTED CHAMPIONSHIP</div><div class="bbk-fps">${finSide(P.s1)}<span>VS</span>${finSide(P.s2)}</div><small>${[P.s1, P.s2].filter(Boolean).length * tt.finalistPts} potential finalist points</small></div>`;
    const finalCol = () => { const [a, b] = slotTeams("f", br, P); const tile = (x) => x ? `<button type="button" class="bbk-h2h${P.f === x.team ? " on" : ""}" data-bbk="f" data-t="${esc(x.team)}"${shut ? " disabled" : ""}>${logo(x.id)}<b>${esc(x.team)}</b><small>${seedTxt(x)}</small><em>${P.f === x.team ? "🏆 YOUR CHAMP" : "Tap to pick"}</em></button>` : `<div class="bbk-h2h tbd"><b>?</b></div>`;
      return `<div class="bbk-lab">NATIONAL CHAMPIONSHIP</div><div class="bbk-h2hs">${tile(a)}<span>VS</span>${tile(b)}</div>`; };
    // Quarterfinals: two games joined by a line into the semifinal they feed.
    const qfCol = () => [["q1", "q2", "s1", "SEMIFINAL 1"], ["q3", "q4", "s2", "SEMIFINAL 2"]].map(([a, b, sk, lab]) => {
      const side = (k) => { const x = br.find((y) => y.team === P[k]); return x ? `<span class="bbk-sp">${logo(x.id)}<b>${esc(x.team)}</b></span>` : `<span class="bbk-sp tbd"><b>Winner</b></span>`; };
      const g2 = (k) => { const [x, y] = slotTeams(k, br, P); return `<div class="bbk-g solo"><div class="bbk-pair">${chip(k, x)}${chip(k, y)}</div></div>`; };
      return `<div class="bbk-qf"><div class="bbk-qg">${g2(a)}${g2(b)}</div><div class="bbk-sf" data-sf="${sk}"><em>${lab}</em>${side(a)}<small>VS</small>${side(b)}</div></div>`; }).join("");
    const col = ([title, ks], i) => `<div class="bbk-c${i === S.bkStage ? " cur" : ""}"><div class="bbk-gs">${i === 1 ? qfCol() : i === 2 ? semisCol() : i === 3 ? finalCol() : ks.map(game).join("")}</div></div>`;
    const n = Object.values(P).filter(Boolean).length, cur = R[S.bkStage], curDone = cur[1].every((k) => P[k]);
    const NM = ["1st Round", "Quarters", "Semis", "Final"], SEC = ["First round", "Quarterfinals", "Semifinals", "National championship"];
    const chips = R.map(([, ks], i) => { const c = ks.filter((k) => P[k]).length; return `<button type="button" class="bbk-r${i === S.bkStage ? " on" : ""}${c === ks.length ? " done" : ""}" data-bbstage="${i}"><span>${NM[i]}</span><b>${c}/${ks.length}</b></button>`; }).join("");
    const pts = tt.finalistPts * 2 + tt.championPts + (tt.perfectPts || 0);
    if (!S.bkSteps) return overviewHtml(P, br, tt, n, shut);
    const next = n === 11 || S.bkStage === 3 ? "Review your bracket →" : S.bkStage === 2 ? "Pick your champion →" : S.bkStage === 1 ? "Continue to semifinals →" : "Continue to quarterfinals →";
    const fates = Object.entries(P).filter(([, t]) => t).map(([k, t]) => bkFate(k, t)), hits = fates.filter((f) => f === "hit").length, alive = fates.filter((f) => f === "alive").length;
    if (shut) return `<div class="bbk-hd"><div class="bbk-ttl"><b>Live bracket</b><span>${hits}/11 right</span></div><div class="bbk-bar"><i style="width:${(hits / 11 * 100).toFixed(1)}%"></i></div><div class="bbk-meta"><span>${alive} pick${alive === 1 ? "" : "s"} still alive</span><span>${champ ? `Champ: ${esc(champ.team)} · ${bkFate("f", champ.team) === "miss" ? "out" : bkFate("f", champ.team) === "hit" ? "won it!" : "alive"}` : "No bracket"}</span></div></div>
      <div class="bbk-rs">${chips}</div><div class="bbk-win"><div class="bbk" style="transform:translateX(-${view * 25}%)">${R.map(col).join("")}</div></div>`;
    return `<div class="bbk-hd"><div class="bbk-ttl"><b>Road to the title</b><span>${n}/11</span></div><div class="bbk-bar"><i style="width:${(n / 11 * 100).toFixed(1)}%"></i></div>
      <div class="bbk-meta"><span>Locks ${esc(fmt(tt.locksAt).replace(/^\w+, /, "").replace(" at ", " · "))}</span><span>${pts} points available</span></div></div>
      <div class="bbk-rs">${chips}</div>
      <div class="bbk-sec">${S.bkStage >= 2 ? `<span><b>${S.bkStage === 2 ? "Predict your finalists" : "Pick your champion"}</b><small class="bbk-subl">${S.bkStage === 2 ? `${tt.finalistPts} points for each correct finalist` : `+${tt.championPts} if your champion wins it`}</small></span>` : `<b>${SEC[S.bkStage]}</b>`}${curDone ? `<em>✓ Complete</em>` : `<small>${cur[1].filter((k) => P[k]).length}/${cur[1].length} picked</small>`}</div>
      <div class="bbk-win"><div class="bbk" style="transform:translateX(-${view * 25}%)">${R.map(col).join("")}</div></div>
      <div class="bbk-go"><button type="button" class="bbx-save bbk-next" data-bbnext="1"${(curDone || n === 11) && !shut ? "" : " disabled"}>${next}</button><small>${S.bkSaving ? "Saving…" : S.bkSaved ? "✓ All changes saved" : "Picks save as you go"}</small></div>`;
  }
  // The whole bracket on one screen, logos only: first round to champion,
  // your picks in gold (green/red once games are final).
  // The full bracket, laid out like the CFP's own: first-round pairs, each
  // bye team waiting in its quarterfinal, semis, the title game. Every team
  // is a tile (white seed, logo on its color); tap one to send it on.
  // Columns run top to bottom as the official bracket does (the 4 seed's
  // pod first), and gold lines join each game to the box it feeds.
  const ORDER = [["1ST ROUND", ["g2", "g1", "g4", "g3"]], ["QUARTERS", ["q2", "q1", "q4", "q3"]], ["SEMIS", ["s1", "s2"]], ["TITLE", ["f"]]];
  // Each game's two sides as shown: a fed slot (the winner of an earlier
  // game) or a fixed team (a bye seed), fed slots on top.
  const SIDES = { g1: [8, 9], g2: [5, 12], g3: [7, 10], g4: [6, 11], q1: ["g1", 1], q2: ["g2", 4], q3: ["g3", 2], q4: ["g4", 3], s1: ["q2", "q1"], s2: ["q4", "q3"], f: ["s1", "s2"] };
  function fullBracket(P, br, shut) {
    const team = (v) => (typeof v === "number" ? br.find((x) => x.seed === v) : br.find((x) => x.team === P[v])) || null;
    const tile = (k, v) => {
      const x = team(v), feed = typeof v === "string" ? ` data-slot="${k}:${v}"` : "";
      if (!x) return `<span class="bbf-t empty"${feed}></span>`;
      const on = P[k] === x.team, cls = `bbf-t${on ? ` on${shut ? ` f-${bkFate(k, x.team)}` : ""}` : P[k] ? " out" : ""}`;
      const col = /^[0-9a-f]{6}$/i.test(x.color || "") ? `#${x.color}` : "var(--card-bg)";
      return `<button type="button" class="${cls} plain"${feed} data-bbk="${k}" data-t="${esc(x.team)}"${shut ? " disabled" : ""} title="${esc(x.team)}">${logo(x.id)}<i>${x.seed}</i><b>${esc(abbr(x))}</b></button>`;
    };
    // When each game kicks off (ET), over its pair, once ESPN has it placed.
    const seedOf = (t) => br.find((x) => x.team === t)?.seed;
    const gameOf = (k) => {
      const rd = RND[k[0]], gs = S.games.filter((g) => g.round === rd);
      if (k === "f") return gs[0];
      const want = SIDES[k].map((v) => (typeof v === "number" ? v : null)).filter(Boolean);
      const has = (g) => [g.homeSeed || seedOf(g.home), g.awaySeed || seedOf(g.away)];
      if (want.length) return gs.find((g) => want.every((n) => has(g).includes(n)));
      const teams = SIDES[k].map((v) => P[v]).filter(Boolean);
      return gs.find((g) => teams.some((t) => t === g.home || t === g.away));
    };
    const when = (k) => { const g = gameOf(k); if (!g?.kickoff || g.status === "FINAL") return ""; const d = new Date(g.kickoff), o = { timeZone: "America/New_York" }; return `<small class="bbf-when">${d.toLocaleString("en-US", { ...o, month: "numeric", day: "numeric" })} ${d.toLocaleString("en-US", { ...o, hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(" PM", "p").replace(" AM", "a")}</small>`; };
    const info = (k) => { const g = gameOf(k); return g?.espnId && g.home && g.away && typeof openInsights === "function" ? `<button type="button" class="bbf-i" data-bbinfo="${esc(g.id)}" aria-label="Game info">i</button>` : ""; };
    const game = (k) => `<div class="bbf-g" data-g="${k}">${when(k)}${info(k)}${SIDES[k].map((v) => tile(k, v)).join("")}</div>`;
    const c = br.find((x) => x.team === P.f);
    // Round chips share the window chips' states: done (picked, or once locked
    // every game final), on (the round in play), dim (still to come).
    const rd = ORDER.map(([, ks]) => shut ? S.games.filter((g) => g.round === RND[ks[0][0]] && g.status === "FINAL").length >= ks.length : ks.every((k) => P[k]));
    const cur = rd.indexOf(false);
    const hd = [["R1", "1st Round"], ["QF", "Quarters"], ["SF", "Semis"], ["NC", "Title"]].map(([a, b], i) => `<button type="button" class="bbx-w hd${rd[i] ? " done" : i === cur ? " on" : ""}" data-bbstage="${i}" data-bbstep="1"><b>${a}</b><small>${b}</small></button>`).join("");
    return `<div class="bbx-ws bbf-hd">${hd}</div><div class="bbf-zw"><button type="button" class="bbf-out" data-bbzoom="0">✕ Full bracket</button><div class="bbf"><svg class="bbf-lines" aria-hidden="true"></svg>${ORDER.map(([t, ks], i) => `<div class="bbf-c${i === 3 ? " fin" : ""}"><div class="bbf-gs">${ks.map(game).join("")}</div></div>`).join("")}</div></div>`;
  }
  // Every game joined to the box it feeds: gold where you have picked the
  // winner, faint where it is still open.
  function drawLines() {
    const box = document.querySelector("#bbx .bbf"), svg = box?.querySelector(".bbf-lines"); if (!svg) return;
    const P = bkPath(), o = box.getBoundingClientRect(); let on = "", off = "";
    for (const [k, n] of Object.entries(NEXT)) {
      const a = box.querySelector(`.bbf-g[data-g="${k}"]`), b = box.querySelector(`[data-slot="${n}:${k}"]`);
      if (!a || !b) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const x1 = ra.right - o.left, y1 = ra.top + ra.height / 2 - o.top, x2 = rb.left - o.left, y2 = rb.top + rb.height / 2 - o.top, xm = x1 + (x2 - x1) / 2;
      const d = `M${x1} ${y1}H${xm}V${y2}H${x2}`; if (P[k]) on += d; else off += d;
    }
    svg.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`); svg.innerHTML = `<path class="off" d="${off}" /><path d="${on}" />`;
  }
  // Pinch the bracket to zoom onto one matchup (it snaps to the game under
  // your fingers); pinch in or "Full bracket" to see it all again.
  function applyZoom() {
    const w = document.querySelector("#bbx .bbf-zw"), box = w?.querySelector(".bbf"); if (!box) return;
    const g = S.bkZoom && box.querySelector(`.bbf-g[data-g="${S.bkZoom}"]`);
    w.classList.toggle("zoomed", !!g);
    if (!g) { box.style.transform = ""; return; }
    const W = box.offsetWidth, H = box.offsetHeight, s = 2.2;
    let cx = g.offsetWidth / 2, cy = g.offsetHeight / 2; for (let n = g; n && n !== box; n = n.offsetParent) { cx += n.offsetLeft; cy += n.offsetTop; }
    const tx = Math.min(0, Math.max(W - W * s, W / 2 - cx * s)), ty = Math.min(0, Math.max(H - H * s, H / 2 - cy * s));
    box.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  }
  let pinch = null;
  document.addEventListener("touchstart", (e) => {
    const w = e.target.closest?.("#bbx .bbf-zw"); if (!w || e.touches.length !== 2) return;
    const [a, b] = e.touches; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => { if (pinch && e.touches.length === 2) e.preventDefault(); }, { passive: false });
  document.addEventListener("touchend", (e) => {
    if (!pinch) return; const t = e.changedTouches[0], o = e.touches[0]; const p0 = pinch; pinch = null;
    if (!t || !o) return;
    const r = Math.hypot(t.clientX - o.clientX, t.clientY - o.clientY) / p0.d;
    if (r > 1.25 && !S.bkZoom) {
      let best = null, bd = 1e9;
      document.querySelectorAll("#bbx .bbf-g").forEach((g) => { const q = g.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - p0.x, q.top + q.height / 2 - p0.y); if (d < bd) { bd = d; best = g; } });
      if (best) { S.bkZoom = best.dataset.g; applyZoom(); tk("bb-zoom", S.bkZoom); }
    } else if (r < 0.8 && S.bkZoom) { S.bkZoom = null; applyZoom(); }
  }, { passive: true });
  // Quarterfinals: a gold line from each picked winner to its semifinal card.
  function drawQfLines() {
    document.querySelectorAll("#bbx .bbk-c.cur .bbk-qf").forEach((qf) => {
      let svg = qf.querySelector(".bbk-ql"); if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "bbk-ql"); qf.prepend(svg); }
      const o = qf.getBoundingClientRect(), sf = qf.querySelector(".bbk-sf").getBoundingClientRect(); let d = "";
      qf.querySelectorAll(".bbk-t.on").forEach((c) => { const r = c.getBoundingClientRect(), x1 = r.right - o.left, y1 = r.top + r.height / 2 - o.top, x2 = sf.left - o.left, y2 = sf.top + sf.height / 2 - o.top, xm = x1 + (x2 - x1) / 2; d += `M${x1} ${y1}H${xm}V${y2}H${x2}`; });
      svg.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`); svg.innerHTML = `<path d="${d}" />`;
    });
  }
  // The finished bracket's home: champion, the connected tree, the final.
  function overviewHtml(P, br, tt, n, shut) {
    const c = br.find((x) => x.team === P.f), a = br.find((x) => x.team === P.s1), b = br.find((x) => x.team === P.s2);
    const pts = tt.finalistPts * 2 + tt.championPts + (tt.perfectPts || 0), fate = shut && c ? bkFate("f", c.team) : null;
    const yr = `${new Date(tt.locksAt).getFullYear()}-${String(new Date(tt.locksAt).getFullYear() + 1).slice(2)}`;
    return `      ${n === 11 && !shut ? "" : `<div class="bbo-bar"><span>${n}/11 picked</span><i><u style="width:${(n / 11 * 100).toFixed(1)}%"></u></i><span>${pts} pts available</span></div>`}
      ${fullBracket(P, br, shut)}
      ${c ? `<div class="bbo-ch bbo-ch2"><span class="bbo-big">${logo(c.id)}</span><span class="bbo-txt"><span class="bbo-k">🏆 YOUR CHAMPION</span><b class="bbo-nm">${esc(c.team)}</b><small>${fate === "hit" ? "🏆 Called it" : fate === "miss" ? "Out of the playoff" : `Final: ${esc(a?.team || "?")} vs ${esc(b?.team || "?")}`}</small></span></div>` : ""}
      <p class="bbx-none bbo-note">${shut ? "Locked." : `${S.bkSaving ? "Saving…" : "✓ Saved"} · <button type="button" class="bbo-steps" data-bbsteps="1">Pick round by round ›</button>`}</p>`;
  }

  // The reveal: your champion, the final you called, and CONFIRM.
  function revealHtml(P, br, tt, n, pts, shut) {
    const f = (t) => br.find((x) => x.team === t) || { team: t };
    const c = f(P.f), a = f(P.s1), b = f(P.s2), big = (x, sz) => x.id && typeof logoUrl === "function" ? `<img src="${logoUrl(x.id)}" alt="" style="width:${sz}px;height:${sz}px;object-fit:contain">` : "";
    const yr = `${new Date(tt.locksAt).getFullYear()}–${String(new Date(tt.locksAt).getFullYear() + 1).slice(2)}`;
    const side = (x) => `<div class="bbr-f${x.team === c.team ? " on" : ""}">${big(x, 40)}<b>${esc(x.team)}</b><small>${tt.finalistPts}${x.team === c.team ? `+${tt.championPts}` : ""} pts${x.team === c.team && tt.perfectPts ? ` · +${tt.perfectPts} if all 11 are right` : ""}</small></div>`;
    return `<div class="bbr"><div class="bbr-k">YOUR NATIONAL CHAMPION</div>${big(c, 96)}<div class="bbr-n">${esc(c.team)}</div><small>${yr} championship prediction</small>
      <div class="bbx-k">YOUR PREDICTED NATIONAL CHAMPIONSHIP</div><div class="bbr-fs">${side(a)}<span>VS</span>${side(b)}</div>
      <div class="bbr-st"><span><b>${n}/11</b>picks completed</span><span><b>${pts}</b>potential points</span></div>
      <button type="button" class="bbx-save" data-bbconfirm="1"${shut ? " disabled" : ""}>${S.entry?.ticket?.confirmed ? "✓ Bracket confirmed" : "Confirm bracket"}</button>
      <button type="button" class="bbr-edit" data-bbedit="1">Review or edit until the first playoff kickoff</button></div>`;
  }

  // The pick grid: before a window locks, how full each card is (counts,
  // never sides), the lock and the bracket.
  function gridCard() {
    const f = S.st?.fill; if (!f) return "";
    const wins = S.cfg?.windows || [], w = wins.find((x) => S.games.some((g) => g.windowId === x.id && g.home && g.away) && !winLocked(x.id) && Date.now() >= Date.parse(x.opensAt)); if (!w) return "";
    const bkOpen = Date.now() < Date.parse(S.cfg?.titleTicket?.locksAt || 0);
    const rows = Object.entries(f).sort((a, b) => a[0].localeCompare(b[0])).map(([m, x]) => { const c = x.windows[w.id] || { picked: 0, of: 0 }, full = c.of && c.picked === c.of; return `<div class="bbx-gr${full ? " ok" : c.picked ? " part" : " none"}"><b>${esc(m)}</b><span>${c.picked}/${c.of}</span><span>${c.lock ? "🔒" : "·"}</span>${bkOpen ? `<span>${x.bracketDone ? "✓" : `${x.bracket}/11`}</span>` : ""}</div>`; }).join("");
    return `<div class="bbx-grid"><div class="bbx-grh"><span class="bbx-k">PICK GRID · ${esc(w.id)}</span><small>locks at first kickoff</small></div><div class="bbx-gr hd"><b></b><span>PICKS</span><span>LOCK</span>${bkOpen ? "<span>BRACKET</span>" : ""}</div>${rows}</div>`;
  }
  // All picks: everyone's pick on each game of the round shown that has
  // kicked off (a game's picks show at its kickoff), colored hit / miss.
  function allPicksHtml() {
    const ap = S.allp, headH = head;
    if (!ap?.games?.length) return headH("ap", "📋 ALL PICKS", false);
    const wins = S.cfg?.windows || [], live = wins.find((w) => S.games.some((g) => g.windowId === w.id && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID")) || wins[wins.length - 1];
    const sw = S.scoreWin || live?.id, gs = ap.games.map((id) => S.games.find((g) => g.id === id)).filter((g) => g && g.windowId === sw).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    if (!gs.length) return headH("ap", "📋 ALL PICKS", false);
    const ab = (t) => esc(String(shortOf(t)).replace(/[^A-Za-z ]/g, "").split(" ").map((w) => w.slice(0, 4)).join(" ").slice(0, 5).toUpperCase());
    const OUT = optedOut(), order = (S.st?.rows || []).map((r) => r.manager).filter((m) => ap.picks[m] && !OUT.has(m));
    // The season's All Picks grid (app.js scoreboard table), window by window:
    // the picked team's logo, the line under a spread pick (a bare logo is
    // straight up), a live lean outline, a points pill at the final, a red
    // cross for no pick; the place by the name; TB and PTS at the end.
    const rowsSt = S.st?.rows || [], OUTs = optedOut(), ranked = rowsSt.filter((r) => !OUTs.has(r.manager));
    const placeTag = (m) => { const r = ranked.find((x) => x.manager === m); if (!r) return ""; const n = 1 + ranked.filter((x) => x.overall > r.overall).length, t = ranked.some((x) => x !== r && x.overall === r.overall); return `<span class="ap-place">${t ? "T" : ""}${n}</span>`; };
    const cell = (g, p) => {
      if (!p?.team) return `<td class="pick-cell miss-none" data-bbgame="${esc(g.id)}" title="No pick submitted"><span class="pick-pill miss">✗</span></td>`;
      const fin = g.status === "FINAL", live = g.status === "LIVE", o = live || fin ? outcomeUi(p, g) : null, pts = fin ? bbPts(g, p) ?? 0 : null, push = fin && o === "PUSH";
      const ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread, id = p.team === g.away ? g.awayId : g.homeId, lk = p.lock && p.mode === "ATS";
      const lean = live && o ? (o === "WIN" ? " lean-hit" : o === "LOSS" ? " lean-miss" : "") : "";
      const cls = (pts === null ? "pending" : pts > 0 ? "correct" : "incorrect") + lean;
      const spread = p.mode === "ATS" ? `<span class="pick-cell-spread">${p.team === g.favorite ? "-" : "+"}${String(ln ?? "").replace(/\.5$/, "½")}</span>` : "";
      const tier = (v) => (typeof ptsTier === "function" ? ptsTier(v) : "");
      const pill = pts === null ? spread : push ? `<span class="pick-pill push">P</span>` : pts > 0 ? `<span class="pick-pill ${tier(pts)}">+${pts}</span>` : `<span class="pick-pill miss">${pts < 0 ? "−" + Math.abs(pts) : "✗"}</span>`;
      const lst = fin ? (pts > 0 ? "hit" : push ? "pend" : "miss") : live ? (o === "WIN" ? "up" : "dn") : "pend";
      // A tap on a pick opens its game (Dec 31: Dewitt tapped a logo, nothing happened).
      return `<td class="pick-cell ${cls}${lk ? " lk" : ""}" data-bbgame="${esc(g.id)}" title="${esc(p.team)} ${p.mode}${p.mode === "ATS" ? ` ${p.team === g.favorite ? "-" : "+"}${ln}` : ""}${pts !== null ? ` · ${pts} pt` : ""}${lk ? " · LOCK" : ""}"><span class="pick-mark">${lk ? `<i class="lk lk-${lst} bb-pk-lk" aria-label="Lock"><svg viewBox="0 0 16 18" width="11" height="12" aria-hidden="true"><path d="M4 8V5.5a4 4 0 0 1 8 0V8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="1.5" y="7.5" width="13" height="9.5" rx="2.2" fill="currentColor"/></svg></i>` : ""}${typeof logoUrl === "function" ? `<img class="pick-cell-logo" src="${logoUrl(id)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'pick-cell-short',textContent:'${esc(shortOf(p.team)).slice(0, 5)}'}))" />` : esc(shortOf(p.team))}</span>${pill}</td>`;
    };
    const tbG = tbGame(sw), tbFin = tbG?.status === "FINAL", tbAct = tbFin ? Number(tbG.awayScore) + Number(tbG.homeScore) : null;
    const tbCell = (m) => { const v = ranked.find((x) => x.manager === m)?.tbGuessW?.[sw]; if (v == null) return `<span class="tb-off pending">–</span>`; if (tbAct == null) return `<span class="tb-off pending" title="Guessed ${v}">${v}</span>`; const d = v - tbAct; return `<span class="tb-off${d === 0 ? " exact" : ""}" title="Guessed ${v}, actual ${tbAct}">${d === 0 ? "0" : `${d > 0 ? "+" : "−"}${Math.abs(d)}`}</span>`; };
    // Playoff games carry a gold CFP tag (with the multiplier) under their logos (Jake, Dec 29).
    const th = gs.map((g) => `<th role="button" tabindex="0" data-bbapsort="g:${esc(g.id)}" class="${g.status === "FINAL" ? "final" : g.status === "LIVE" ? "live" : ""} bb-apth ap-sort${S.apSort?.k === `g:${g.id}` ? " on" : ""}${g.round && g.round !== "BOWL" ? " cfp" : ""}" title="${esc(g.name)}: ${esc(g.away)} at ${esc(g.home)}">${typeof logoUrl === "function" ? `<span class="bb-aps"><img src="${logoUrl(g.awayId)}" alt=""><img src="${logoUrl(g.homeId)}" alt=""></span>` : `${ab(g.away)}@${ab(g.home)}`}${g.round && g.round !== "BOWL" ? `<em class="bb-apcfp" title="College Football Playoff${mult(g) > 1 ? `, points ×${mult(g)}` : ""}">CFP</em>` : ""}${S.apSort?.k === `g:${g.id}` ? `<s class="lb-sar ap-sar">${S.apSort.d === -1 ? "▾" : "▴"}</s>` : ""}</th>`).join("");
    // Every column sorts (Jake, Dec 30): player, each game (the points that
    // pick earned, or would if it ended now), TB (closest first once final)
    // and PTS. A tap sorts, again flips.
    const AS = S.apSort || { k: "pts", d: -1 }, wk = (m) => ranked.find((x) => x.manager === m);
    const gPts = (g, m) => { const p = ap.picks[m]?.[g.id]; if (!p?.team) return -99; const o = outcomeUi(p, g); return o === "WIN" ? bbPts({ ...g, status: "FINAL" }, p) ?? 0 : o === "LOSS" ? (p.lock && p.mode === "ATS" ? -3 : 0) : o === "PUSH" ? 0 : -0.5; };
    const tbV = (m) => { const v = wk(m)?.tbGuessW?.[sw]; if (v == null) return -999; return tbAct == null ? v : -Math.abs(v - tbAct); };
    const AV = { name: (m) => sh(m).toLowerCase(), pts: (m) => wk(m)?.windows?.[sw] ?? 0, tb: tbV }, av = AV[AS.k] || (String(AS.k).startsWith("g:") ? ((id) => (m) => gPts(gs.find((x) => x.id === id) || gs[0], m))(AS.k.slice(2)) : AV.pts);
    const ord0 = new Map(order.map((m, i) => [m, i]));
    order.sort((a, b) => { const x = av(a), y = av(b), c = AS.k === "name" ? (x < y ? -1 : x > y ? 1 : 0) : y - x; return (AS.d === -1 ? c : -c) || ord0.get(a) - ord0.get(b); });
    const sar = (k) => (AS.k === k ? `<s class="lb-sar ap-sar">${AS.d === -1 ? "▾" : "▴"}</s>` : "");
    const rows = order.map((m) => `<tr class="${m === me() ? "is-me" : ""}"><td class="manager-col"><span class="ap-who" role="button" tabindex="0" data-bbwho="${esc(m)}">${esc(sh(m))}</span>${placeTag(m)}</td>${gs.map((g) => cell(g, ap.picks[m][g.id])).join("")}<td class="ap-tbc" role="button" tabindex="0" data-bbtbgo="${esc(sw)}" title="Everyone's ${esc(sw)} tiebreaker">${tbCell(m)}</td><td><strong>${ranked.find((x) => x.manager === m)?.windows?.[sw] ?? 0}</strong></td></tr>`).join("");
    return `${headH("ap", `📋 ALL PICKS · ${esc(sw)}`, !!S.apOpen)}${S.apOpen ? `<div class="scoreboard-table-wrap bb-apw"><table class="scoreboard-table bb-apt"><thead><tr><th class="manager-col ap-sort${AS.k === "name" ? " on" : ""}" role="button" tabindex="0" data-bbapsort="name">Player${sar("name")}</th>${th}<th class="ap-sort${AS.k === "tb" ? " on" : ""}" role="button" tabindex="0" data-bbapsort="tb" title="${esc(sw)} tiebreaker: the guess, then how far off once it is final">${tbAct == null ? "TB" : "TB &plusmn;"}${sar("tb")}</th><th class="ap-sort${AS.k === "pts" ? " on" : ""}" role="button" tabindex="0" data-bbapsort="pts">PTS${sar("pts")}</th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}`;
  }
  // The Pot: if it ended now (top 3 overall, each window's top score), and
  // what is already locked in once a window is all final.
  function potHtml() {
    const rows = S.st?.rows || []; if (!rows.length) return "";
    const pay = S.cfg?.payouts || { overall: [1000, 400, 200], windows: { W1: 200, W2: 200 } };
    const decided = (w) => { const g = S.games.filter((x) => x.windowId === w && x.home && x.away); return g.length && g.every((x) => x.status === "FINAL" || x.status === "VOID"); };
    const any = S.games.some((g) => g.status === "FINAL");
    const money = {}; if (any) { rows.slice(0, 3).forEach((r, i) => { money[r.manager] = { o: pay.overall[i] || 0 }; }); for (const w of Object.keys(pay.windows || {})) { const top = Math.max(...rows.map((r) => r.windows?.[w] || 0)); if (top <= 0) continue; const ws = rows.filter((r) => (r.windows?.[w] || 0) === top); ws.forEach((r) => { (money[r.manager] ||= {})[w] = Math.floor(pay.windows[w] / ws.length); }); } }
    const won = S.st?.payouts || {};
    const list = rows.filter((r) => money[r.manager] || won[r.manager]);
    const line = (r) => { const x = money[r.manager] || {}, tot = (x.o || 0) + Object.keys(pay.windows || {}).reduce((s, w) => s + (x[w] || 0), 0); return `<tr><td class="nm">${esc(r.manager)}</td><td>${x.o ? `$${x.o.toLocaleString("en-US")}` : "·"}</td>${Object.keys(pay.windows || {}).map((w) => `<td class="${decided(w) ? "lk" : ""}">${x[w] ? `$${x[w]}` : "·"}</td>`).join("")}<td class="tot">$${tot.toLocaleString("en-US")}</td></tr>`; };
    return `<div class="bbx-pot"><div class="bbx-poth"><span class="bbx-k">BOWL BLITZ MONEY</span><small>${any ? "if it ended now" : "once games go final"}</small></div>
      <table><tr><th></th><th>OVERALL</th>${Object.keys(pay.windows || {}).map((w) => `<th>${w} TOP${decided(w) ? " ✓" : ""}</th>`).join("")}<th>TOTAL</th></tr>${list.length ? list.map(line).join("") : `<tr><td class="nm" colspan="5">$700 / $300 / $200 overall · $100 top W1 · $100 top W2</td></tr>`}</table></div>`;
  }
  // The season's leaderboard, Bowl Blitz numbers. Before the first kickoff
  // it is the pick board (who has picked how many, bracket in); after, the
  // ranking rows: place, name, live points, chance to win, points.
  const sh = (n) => (typeof shown === "function" ? shown(n) : n);
  // A heading's emoji sits in one fixed box, so 📋, 🏆 and 💵 read the same size.
  const secIc = (label) => String(label).replace(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u, '<span class="sec-ic" aria-hidden="true">$1</span>');
  const head = (k, label, open, extra = "") => `<div class="lb-head"><button type="button" class="rules-heading section-heading all-picks-toggle${open ? " open" : ""}" data-bbfold="${k}" aria-expanded="${open}">${secIc(label)} <span class="all-picks-caret">▾</span></button>${extra}</div>`;
  // Members who opted out of Bowl Blitz (Jake, Dec 18): struck through in
  // orange at the bottom of the standings, out of the places and odds.
  const optedOut = () => new Set(S.cfg?.optOut || ["Jordan", "Conlan", "Skills"]);
  function leaderboardHtml() {
    const s0 = S.st; if (!s0?.rows) return `<p class="bbx-none">Loading…</p>`;
    const OUT = optedOut(), s = { ...s0, rows: s0.rows.filter((r) => !OUT.has(r.manager)) }, outRows = [...OUT].sort((a, b) => sh(a).localeCompare(sh(b))).map((manager) => ({ manager }));
    const open = S.lbOpen !== false, mine = me();
    const pre = !S.games.some((g) => g.home && g.away && started(g));
    // WHAT IF only while a locked week has games left to set (between weeks it only said "No games left").
    const wiOn = S.games.some((g) => winLocked(g.windowId) && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID");
    const wi = `${wiOn ? `<button type="button" class="h2h-btn wi-btn bb-wi" data-bbwhatif="1" title="Set results and see the standings and your path to first">WHAT IF</button>` : ""}<button type="button" class="h2h-btn bb-h2h-btn" data-bbh2h="1" title="Head to head: two members, every public pick">H2H</button>`;
    const lbT = `🏈 BOWL BLITZ <span class="lb-wk">· WEEK ${esc(String(bbBoardWeek() || "").replace(/\D/g, ""))}</span>`;
    if (!open) return head("lb", lbT, false, pre ? "" : wi);
    if (false && pre && s.fill) {
      const w = (S.cfg?.windows || []).find((x) => !winLocked(x.id) && Date.now() >= Date.parse(x.opensAt) && S.games.some((g) => g.windowId === x.id && g.home && g.away)) || (S.cfg?.windows || [])[0];
      const rows = Object.entries(s.fill).map(([n, f]) => { const c = f.windows?.[w.id] || { picked: 0, of: 0 }; const done = c.of && c.picked >= c.of && f.bracketDone; return { n, made: c.picked, total: c.of, lock: c.lock, bk: f.bracketDone, done }; })
        .sort((a, b) => b.done - a.done || b.made - a.made || b.bk - a.bk || sh(a.n).localeCompare(sh(b.n)));
      const allIn = rows.filter((r) => r.done).length;
      const card = (r) => { const stat = r.done ? `<span class="pbd-st ok">ALL IN</span>` : r.made === 0 && !r.bk ? `<span class="pbd-st no">NONE</span>` : `<span class="pbd-st">${r.made < r.total ? `${r.total - r.made} LEFT` : "NO BRACKET"}</span>`; const av = typeof avatarOverrides !== "undefined" && avatarOverrides[r.n] || sh(r.n)[0]; return `<div class="pbd-c${r.n === mine ? " me" : ""}${r.done ? " done" : ""}"><span class="pbd-av" style="--accent:${typeof accentFor === "function" ? accentFor(r.n) : "var(--neon-cyan)"}">${esc(av)}</span><div class="pbd-m"><div class="pbd-top"><b>${esc(sh(r.n))}</b>${stat}</div><div class="pbd-pips" aria-label="${r.made} of ${r.total} picks">${Array.from({ length: r.total }, (_, i) => `<i class="${i < r.made ? "on" : ""}"></i>`).join("")}</div><div class="pbd-meta"><span>${r.made}/${r.total} picks</span><span class="${r.lock && r.bk ? "ok" : ""}">🔒 ${r.lock ? "✓" : "—"} · 🏆 ${r.bk ? "✓" : "—"}</span></div></div></div>`; };
      return `${head("lb", "🏈 BOWL BLITZ", true)}<div class="rankings-list"><div class="pbd-sum"><b>${allIn}</b> of ${rows.length} all in · picks stay hidden until each window locks</div><div class="pbd">${rows.map(card).join("")}</div></div>`;
    }
    const pay = s.payouts || {}, top = s.rows[0]?.overall || 0;
    const liveOn = S.games.some((g) => g.status === "LIVE");
    // WIN%: the chance at the prize week being played (W1, then W2), as the
    // ticker shows it; overall once the prize weeks are done.
    const LW = !pre && bbLiveWeek(), LWC = LW ? bbWeekChances(LW) : null;
    // The week column (WK1, then WK2...): that week's points beside the total,
    // the same week as the record under each name.
    const RW = bbBoardWeek(), RWK = `WK${RW.replace(/\D/g, "")}`;
    const sgn = (v) => `${v < 0 ? "−" : ""}${Math.abs(v)}`;
    // A prize week that is over says so at the top (Dec 27: W1 ended and the
    // board looked mid-week): the latest finished one, its winner on points
    // and then that week's tiebreaker, the prize, and the runners-up.
    const F = bbWeekFinal(s.rows), finCard = !F ? "" : (() => { const rec = (r) => (r.rec?.[F.w] ? ` · ${r.rec[F.w][0]}-${r.rec[F.w][1]}` : "");
      return `<div class="bbx-wfin" role="button" tabindex="0" data-bbwin="${esc(F.w)}"><span class="bbx-wfin-k">${esc(F.w)} FINAL</span><span class="bbx-wfin-w"><b>${F.win.map((r) => esc(sh(r.manager).toUpperCase())).join(" & ")}</b><small>${F.best} pts${F.win.length === 1 ? rec(F.win[0]) : ""}${F.byTb ? " · won the tiebreaker" : ""}${F.next.length ? ` · next ${F.next.map((r) => esc(sh(r.manager))).join(", ")} ${F.nextPts}` : ""}</small></span>${F.prize ? `<em class="bbx-wfin-p">$${F.each}${F.win.length > 1 ? " each" : ""}</em>` : ""}</div>`; })();
    // Sorted by total points to start (Jake, Dec 29), and every column
    // sorts on a tap (again flips it). # is the place in what it is sorted by
    // (overall for name and live), so the medals follow the sort.
    const SK = S.lbSort || { k: "pts", d: -1 };
    const V = { place: (r) => r.overall, name: (r) => sh(r.manager).toLowerCase(), live: (r) => r.live || 0, wp: (r) => (LWC ? LWC[r.manager] ?? -1 : r.chance ?? -1), wk: (r) => r.windows?.[RW] || 0, pts: (r) => r.overall }, v = V[SK.k] || V.pts;
    const ord0 = new Map(s.rows.map((r, i) => [r.manager, i]));
    const list = [...s.rows].sort((a, b) => { const x = v(a), y = v(b), c = SK.k === "name" ? (x < y ? -1 : x > y ? 1 : 0) : y - x; return (SK.d === -1 ? c : -c) || ord0.get(a.manager) - ord0.get(b.manager); });
    const pm = SK.k === "name" || SK.k === "live" ? V.pts : v;
    const place = (i) => { const m0 = pm(list[i]); return { n: 1 + list.filter((r) => pm(r) > m0).length, tied: list.some((r, j) => j !== i && pm(r) === m0) }; };
    const th = (k, label, cls, tag = "span") => `<${tag} class="${cls} lb-sort${SK.k === k ? " on" : ""}" role="button" tabindex="0" data-bbsort="${k}" aria-label="Sort by ${label}">${label}${SK.k === k ? `<s class="lb-sar">${(SK.k === "name" ? SK.d === -1 : SK.d === -1) ? "▾" : "▴"}</s>` : ""}</${tag}>`;
    const hd = `<div class="ranking-row rank-hd"><div class="ranking-main">${th("place", "#", "ranking-place" + (SK.k === "pts" ? " on" : ""))}${th("name", "PLAYER", "ranking-name")}${th("live", "LIVE", "rank-live mid", "i")}<span class="rank-wp lb-sort${SK.k === "wp" ? " on" : ""}" role="button" tabindex="0" data-bbsort="wp"><span class="rank-wp-bar"></span><b>${LWC ? `${LW} WIN%` : "WIN%"}${SK.k === "wp" ? `<s class="lb-sar">${SK.d === -1 ? "▾" : "▴"}</s>` : ""}</b></span>${pre ? "" : th("wk", esc(RWK), "rank-wk")}${th("pts", "PTS", "ranking-score")}<i class="bb-chev" aria-hidden="true">›</i></div></div>`;
    const top1 = list.length ? pm(list[0]) : 0;
    const rows = list.map((r, i) => {
      const pl = place(i), pct = LWC ? LWC[r.manager] ?? null : r.chance, tier = i > 0 && pm(r) !== pm(list[i - 1]);
      const fw = pre && s.fill?.[r.manager], wNow = fw && (S.cfg?.windows || []).find((x) => !winLocked(x.id) && Date.now() >= Date.parse(x.opensAt) && fw.windows?.[x.id]?.of), cw = wNow && fw.windows[wNow.id];
      // Under the name, as all season: this round's record on final games (and
      // out, or top 3 only, once first is out of reach).
      const rw = bbBoardWeek(), wl = r.rec?.[rw];
      const sub = pre ? "" : [`${rw} ${wl ? `${wl[0]}-${wl[1]}` : "0-0"}`, r.alive && !r.alive.first ? (r.alive.top3 ? "top 3 only" : "out") : ""].filter(Boolean).join(" · ");
      const isOut = LWC ? pct === 0 : r.alive && !r.alive.top3;
      const wp = pct == null || pre ? `<span class="ranking-dots" aria-hidden="true"></span>` : `<span class="rank-wp${pct >= 50 ? " hot" : ""}${isOut ? " out" : ""}" title="${LWC ? `Chance to win ${LW}'s prize` : "Chance to finish first"}"><span class="rank-wp-bar"><i style="width:${Math.max(pct, pct > 0 ? 2 : 0).toFixed(1)}%"></i></span><b>${isOut ? "OUT" : pct > 99.5 ? "99%+" : pct > 0 && pct < 1 ? "<1%" : `${Math.round(pct)}%`}</b></span>`;
      return `<div class="ranking-row${i === 0 && pm(r) > 0 ? " rank-1" : ""}${top1 > 0 && pm(r) === top1 ? " leads" : ""}${tier ? " tier-break" : ""}${r.manager === mine ? " is-me" : ""}"><div class="ranking-main" role="button" tabindex="0" data-bbwho="${esc(r.manager)}"><span class="ranking-place${pm(r) > 0 && pl.n <= 3 ? ` medal m${pl.n}` : ""}">${pl.tied ? "T" : ""}${pl.n}</span><span class="ranking-name"><span class="rank-nameline"><span class="rank-who">${esc(sh(r.manager).toUpperCase())}</span></span><span class="ranking-lock">${sub}</span></span><i class="rank-live mid${r.live > 0 ? " on" : r.live < 0 ? " neg" : r.live === 0 ? " zero" : ""}">${r.live ? `${r.live > 0 ? "+" : "−"}${Math.abs(r.live)}` : liveOn && r.live === 0 ? "0" : "–"}</i>${wp}${pre ? "" : `<span class="rank-wk">${sgn(r.windows?.[RW] || 0)}</span>`}<span class="ranking-score">${r.overall < 0 ? `−${Math.abs(r.overall)}` : r.overall}</span><i class="bb-chev" aria-hidden="true">›</i></div></div>`;
    }).join("") + outRows.map((r) => `<div class="ranking-row bb-out"><div class="ranking-main" role="button" tabindex="0" data-bbout="${esc(sh(r.manager))}"><span class="ranking-place">–</span><span class="ranking-name"><span class="rank-nameline"><span class="rank-who">${esc(sh(r.manager).toUpperCase())}</span></span></span><span class="bb-out-tag">OPTED OUT</span></div></div>`).join("");
    // The week's tiebreaker under the table (Jake, Dec 31): the game with
    // logos, the score and total, then everyone's guess and how far off,
    // closest first with 1st/2nd/3rd. Until it is final: PENDING.
    const tbSec = (() => { if (pre) return ""; const g = tbGame(RW); if (!g?.home || !g?.away) return "";
      const fin = g.status === "FINAL", live = g.status === "LIVE", tot = fin ? Number(g.awayScore) + Number(g.homeScore) : null;
      const side = (t, id, sc) => `<span class="bbtb-tm">${lgS(id, 16)}<b>${esc(shortOf(t))}</b>${sc != null && (fin || live) ? `<i>${sc}</i>` : ""}</span>`;
      const gl = `<div class="bbtb-g">${side(g.away, g.awayId, g.awayScore)}<span class="bbtb-at">@</span>${side(g.home, g.homeId, g.homeScore)}${fin ? `<span class="bbtb-tot"><small>TOTAL</small><b>${tot}</b></span>` : `<span class="bbtb-pend">PENDING</span>`}</div>`;
      if (!fin) return `<div class="bbtb"><div class="bbx-k bbtb-k">${esc(RW)} TIEBREAKER</div>${gl}</div>`;
      const gs = s.rows.map((r) => ({ m: r.manager, v: r.tbGuessW?.[RW] })).map((x) => ({ ...x, off: x.v == null ? null : Math.abs(x.v - tot) })).sort((a, b) => (a.off ?? 1e9) - (b.off ?? 1e9) || sh(a.m).localeCompare(sh(b.m)));
      const ord = (n) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
      const liA = gs.map((x) => { const n = x.off == null ? null : 1 + gs.filter((y) => y.off != null && y.off < x.off).length; return { n, h: `<div class="bbtb-r${n != null && n <= 3 ? ` p${n}` : ""}${x.m === mine ? " is-me" : ""}"><span class="bbtb-n">${n == null ? "–" : ord(n)}</span><span class="bbtb-who">${esc(sh(x.m))}</span><span class="bbtb-v">${x.v == null ? "no guess" : `${x.v} <small>(${x.off === 0 ? "exact" : x.off})</small>`}</span></div>` }; });
      // Folded to 1st place (and anyone tied with it) to start (Jake, Dec 31);
      // the chevron shows everyone.
      const open = !!S.tbOpen, lis = liA.filter((x, i) => open || x.n === 1 || i === 0).map((x) => x.h);
      return `<div class="bbtb"><button type="button" class="bbtb-hd" data-bbtbx aria-expanded="${open}"><span class="bbx-k bbtb-k">${esc(RW)} TIEBREAKER</span><span class="bbtb-cv">${open ? "LESS" : `ALL ${gs.length}`} <i>${open ? "▴" : "▾"}</i></span></button>${gl}<div class="bbtb-l">${lis.join("")}</div></div>`; })();
    return `${head("lb", lbT, true, pre ? "" : wi)}<div class="rankings-list${liveOn ? "" : " nolive"}">${finCard}${hd}${rows}${tbSec}</div><p class="bbx-none bbx-hint">Tap a name for picks and Path to win.</p><p class="bbx-none bbx-ties" role="button" tabindex="0" data-bbinfo="Overall tie: the closest guess on the title game total wins; still tied, most playoff picks right. A W1 or W2 prize tie goes to that window’s tiebreaker guess.">Ties: closest title game total, then most playoff picks right. ⓘ</p>`;
  }
  // 📋 How it works: the rules and scoring on one page, plain and short.
  function rulesTab() {
    const pay = S.cfg?.payouts || { overall: [1000, 400, 200], windows: { W1: 200, W2: 200 } }, tt = S.cfg?.titleTicket || {};
    const m = (n) => `$${Number(n).toLocaleString("en-US")}`, ov = pay.overall || [];
    const total = ov.reduce((a, b) => a + b, 0) + Object.values(pay.windows || {}).reduce((a, b) => a + b, 0);
    const fp = tt.finalistPts ?? 5, cp = tt.championPts ?? 10, pp = tt.perfectPts ?? 20;
    const sec = (k, t, rows) => `<section class="bbh-s"><h3><span>${k}</span>${t}</h3>${rows}</section>`;
    const tbl = (rows) => `<div class="bbh-t">${rows.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b>${c ? `<small>${c}</small>` : ""}</div>`).join("")}</div>`;
    return `<div class="bbh">
      ${sec("🏈", "The game", `<p>Pick every playoff game plus 14 bowls (25 games), and fill out a playoff bracket. Most points wins.</p>`)}
      <section class="bbh-s bbh-q"><h3><span>❓</span>Got a question?</h3><textarea rows="2" maxlength="600" placeholder="Ask about the rules, the pot, anything" data-bbq="1">${esc(S.qDraft || "")}</textarea><div class="bbh-qr"><small>${S.qMsg ? esc(S.qMsg) : "Goes straight to Jake."}</small><button type="button" data-bbqsend="1">SEND</button></div></section>
      ${sec("💵", `${m(200)} buy in · ${m(total)} pot`, tbl([...ov.map((v, i) => [`${["🥇 1st", "🥈 2nd", "🥉 3rd", "4th"][i]} overall`, m(v)]), ...Object.entries(pay.windows || {}).map(([w, v]) => [`🎯 Top score, week ${w.slice(1)}`, m(v)])]))}
      ${sec("✅", "Weekly picks", tbl([["Favorite to win", "1"], ["Against the spread", "2"], ["Underdog to win", "3"], ["No pick", "0"]]))}
      ${sec("✖️", "Multipliers", tbl([["Bowls · first round", "×1"], ["Quarters · semis", "×2"], ["Title game", "×3"]]))}
      ${sec("🔒", "Locks", `<p>One lock in week 1 and one in week 2, on an against the spread pick. Hit: <b>+3</b> on top of the pick. Miss: <b>−3</b>. A flat 3 either way, never doubled: a locked quarterfinal pick that covers is 4 + 3 = 7.</p>`)}
      ${sec("🏆", "Bracket", tbl([["Each finalist you call", `+${fp}`], ["Champion", `+${cp}`], ["Perfect bracket bonus", `+${pp}`, "all 11 bracket games right"], ["Perfect bracket total", `${fp * 2 + cp + pp}`], ["No bracket", "0"]]))}
      ${sec("⏰", "Deadlines", `<p>The bracket locks at the first playoff kickoff (${esc(fmt(tt.locksAt || "2026-12-19T01:00:00Z").replace(/:00/, ""))}). Each week locks when its first game kicks off. Lines freeze when a week opens.</p>`)}
      ${sec("🤝", "Tiebreakers", `<p>Every week has one: guess the total points of that week's tightest playoff game (the title game in week 4). It sits at the bottom of the picks. A tie for a week's $100 goes to the closest guess that week. An overall tie goes to the title game guess, then the semis guess, then most playoff picks right.</p>`)}
      ${sec("👀", "Privacy", `<p>Nobody sees your picks until that game kicks off.</p>`)}
    </div>`;
  }
  function standingsTab() {
    const s = S.st;
    if (!s) return `<p class="bbx-none">Loading…</p>`;
    const pay = s.payouts || {};
    return `<ol class="bbx-st">${s.rows.map((r, i) => `<li class="${r.manager === me() ? "me" : ""}" data-bbwho="${esc(r.manager)}" role="button" tabindex="0"><i>${i + 1}${r.move > 0 ? `<s class="bbx-mv up">▲${r.move}</s>` : r.move < 0 ? `<s class="bbx-mv dn">▼${-r.move}</s>` : ""}</i><b>${esc(r.manager)}${r.manager !== me() ? `<button type="button" class="bbx-vsb" data-bbwho="${esc(r.manager)}">VS</button>` : ""}${r.chance != null ? `<small class="bbx-ch">WIN ${r.chance < 1 && r.chance > 0 ? "<1" : Math.round(r.chance)}%</small>` : ""}${pay[r.manager] ? ` <u>$${pay[r.manager]}</u>` : ""}</b><span>${r.overall}${r.live ? `<small class="bbx-lv ${r.live > 0 ? "up" : "dn"}">${r.live > 0 ? "+" : ""}${r.live} live</small>` : ""}<small>${r.ticket ? `incl. ticket ${r.ticket}` : ""}</small></span>${!S.games.some((g) => g.status === "FINAL") ? "" : (() => { const w = S.games.some((g) => g.status === "FINAL") ? s.whatif?.players?.[r.manager] : null, N = s.whatif?.scenarios; if (w) return `<em class="${w.canFirst ? "" : w.canTop3 ? "t3" : "out"}">${w.canFirst ? `CAN WIN · ${Math.round((w.first / N) * 100)}%` : w.canTop3 ? "TOP 3 ONLY" : "OUT"}<small>${N} outcomes left</small></em>`; return `<em class="${r.alive?.first ? "" : r.alive?.top3 ? "t3" : "out"}">${r.alive?.first ? "ALIVE" : r.alive?.top3 ? "TOP 3" : "OUT"}<small>max +${r.maxRemaining}</small></em>`; })()}</li>`).join("")}</ol>
      <p class="bbx-none bbx-ties" role="button" tabindex="0" data-bbinfo="Overall tie: the closest guess on the title game total wins; still tied, most playoff picks right. A W1 or W2 prize tie goes to that window’s tiebreaker guess.">Ties: closest title game total, then most playoff picks right. ⓘ</p>`;
  }

  // Scores: every Bowl Blitz game with teams, live first, then finals
  // (newest first), then what is coming up.
  function gamesBoard() {
    // The season's scorebugs, 2-up: kickoff or LIVE/FINAL, TV, both teams
    // with logo, line on the favorite, score, and your pick's points.
    // One window at a time: the window in play (first with a game not final), or the one you tapped.
    const wins = S.cfg?.windows || [];
    const live = wins.find((w) => S.games.some((g) => g.windowId === w.id && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID")) || wins[wins.length - 1];
    const sw = S.scoreWin || live?.id;
    // The round you're on is outlined; a round with a game on right now gets
    // the live dot before its number, the same amber dot the live cards show.
    const onAir = new Set(wins.filter((w) => S.games.some((g) => g.windowId === w.id && g.status === "LIVE")).map((w) => w.id));
    const chips = `<div class="bbx-ws bbx-sws">${wins.map((w) => `<button type="button" class="bbx-w${w.id === sw ? " on" : ""}${onAir.has(w.id) ? " live" : ""}" data-bbswin="${esc(w.id)}" aria-current="${w.id === sw}"${onAir.has(w.id) ? ' title="A game in this round is on now"' : ""}><b>${esc(w.id)}</b><small>${esc(w.name)}</small></button>`).join("")}</div>`;
    const gs = S.games.filter((g) => g.home && g.away && g.windowId === sw).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    // An empty round still swipes (it used to strand you on W3): the whole
    // block, chips and all, is the swipe area.
    if (!gs.length) return `<div data-bbswipe="1">${chips}<div class="bbx-bugs bbx-empty"><p class="bbx-none">No games with teams yet. They fill in as the playoff field is set.</p></div></div>`;
    const lg = (id) => id && typeof logoUrl === "function" ? `<img class="bug-logo" src="${logoUrl(id)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'" />` : "";
    const nm = (t) => (typeof bugName === "function" ? bugName(shortOf(t)) : esc(shortOf(t)));
    const bug = (g) => {
      const live = g.status === "LIVE", fin = g.status === "FINAL", m = mult(g), ln = Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread;
      const k = new Date(g.kickoff), day = k.toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "short" }), tm = k.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(/\s?(AM|PM)/, (m, x) => `<small class="ampm">${x[0].toLowerCase()}</small>`); // 12:30p: room for the day and date
      const clk = live && g.clock ? String(g.clock).replace(/^(\d+:\d+) - (\d)\w*.*$/, "Q$2 $1").replace(/^(\d+:\d+) - (\d?OT)$/i, "$2 $1").replace(/^Halftime$/i, "HALF").replace(/^End of (\d)\w*( Quarter)?$/i, "END Q$1").replace(/^End of (\d?)OT$/i, "END $1OT").toUpperCase() : "";
      // Before kickoff: day, date and time (Sat 12/27 3:30 PM, Eastern).
      const md = k.toLocaleDateString("en-US", { timeZone: "America/New_York", month: "numeric", day: "numeric" });
      // Within the coming week the day alone says it (Jake, Dec 27: "Wed
      // 12/30 7:30" cut the time on the tiebreaker game); later, the date too.
      const soon = Date.parse(g.kickoff) - Date.now() < 6 * 864e5;
      const status = fin ? "FINAL" : live ? (clk || "LIVE") : `<span class="bug-day">${day}${soon ? "" : ` ${md}`}</span> ${tm}`;
      // The bowl's own logo first in the head (Jake, Dec 27), from the
      // Worker's Wikipedia lookup; app.js fills the slot when it arrives.
      const bwn = /bowl/i.test(g.name || "") ? String(g.name).trim() : "", bwl = bwn && typeof bowlLogoFor === "function" ? bowlLogoFor(bwn) : null;
      // Playoff games wear one gold playoff mark instead of the host bowl's
      // logo (Jake, Jan 1): consistent and readable on the dark box.
      const isCfp = g.round && g.round !== "BOWL";
      const cfpU = isCfp && typeof cfpLogoUrl === "function" ? cfpLogoUrl() : null;
      const bowlI = isCfp && cfpU ? `<span class="bug-bowl cfp logo pro-keep" title="College Football Playoff"><img src="${esc(cfpU)}" alt="College Football Playoff"></span>` : isCfp ? `<span class="bug-bowl cfp" title="College Football Playoff" aria-label="College Football Playoff"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><ellipse cx="12" cy="12" rx="10.5" ry="6.6" transform="rotate(-35 12 12)" fill="currentColor"/><path d="M8.2 15.8 15.8 8.2" stroke="var(--bg)" stroke-width="1.4" stroke-linecap="round"/><path d="M10 11.6l1.4 1.4M11.4 10.2l1.4 1.4M12.8 8.8l1.4 1.4" stroke="var(--bg)" stroke-width="1.2" stroke-linecap="round"/><path d="M5.4 14.2c.9 1.7 2.2 3 3.9 3.9M18.6 9.8c-.9-1.7-2.2-3-3.9-3.9" stroke="var(--bg)" stroke-width="1" fill="none" stroke-linecap="round"/></svg></span>` : bwn ? `<span class="bug-bowl" data-bowl="${esc(bwn)}">${bwl ? `<img src="${esc(bwl)}" alt="" onerror="this.remove()">` : ""}</span>` : "";
      // A playoff card before kickoff has no room for the network beside its
      // pill and the day, date and time: it's in the game sheet.
      // The TV pill steps aside when the head already holds the bowl's logo and
      // your points (a phone box cut its own clock, "Q3 8:1…").
      const tv = !fin && g.network && !(g.round !== "BOWL" && !live) && !(effectivePickUi(g) && /bowl/i.test(g.name || "")) ? `<span class="bug-tv">${esc(typeof shortNetwork === "function" ? shortNetwork(g.network) : g.network)}</span>` : "";
      const p = effectivePickUi(g), worth = p ? (p.mode === "ATS" ? 2 : p.team === g.favorite ? 1 : 3) * m + (p.lock ? 3 : 0) : 0;
      // Live, as all season: the pill leans green with what the pick earns
      // right now, or reads 0 (−3 on a lock) while it is not covering.
      const o = (live || fin) && p && Number.isFinite(Number(g.awayScore)) ? outcomeUi(p, g) : null, lkm = p?.lock && p.mode === "ATS";
      const tier = (v) => (typeof ptsTier === "function" ? ptsTier(v) : "t2");
      const fpts = fin && o ? (o === "WIN" ? worth : o === "LOSS" && lkm ? -3 : 0) : null;
      // Final, as all season: what you scored (+2 green, 0 or −3 pink, P on a push).
      const pill = !p ? "" : fin && o ? (o === "PUSH" ? `<span class="stake push">P</span>` : fpts > 0 ? `<span class="stake ${tier(fpts)}">+${fpts}</span>` : `<span class="stake miss">${fpts < 0 ? "−" + Math.abs(fpts) : "0"}</span>`) : o === "WIN" ? `<span class="stake lean ${tier(worth)}">+${worth}</span>` : o ? `<span class="stake lean miss">${lkm && o === "LOSS" ? "−3" : "0"}</span>` : `<span class="stake pending ${p.mode === "ATS" ? "t2" : p.team === g.favorite ? "t1" : "t3"}">${worth}<span class="stake-u">PT</span></span>`;
      // Who has the ball, as all season (not at a break); RZ in the red zone.
      const brk = /half|end of/i.test(String(g.clock || "")), ball = (id) => live && !brk && g.possession && String(g.possession) === String(id) ? `<i class="bug-ball${g.redZone ? " rz" : ""}" title="${g.redZone ? "Has the ball in the red zone" : "Has the ball"}"></i>` : ""; // red zone: the ball turns red (no RZ tag, so the name keeps its room)
      const row = (t, id, sc, oth) => { const lead = (live || fin) && Number(sc) > Number(oth); return `<div class="bug-row${lead ? " leading" : ""}${p && p.team === t ? ` mine${fin && o ? (o === "WIN" ? " hit" : o === "LOSS" ? " miss" : "") : ""}` : ""}"><span class="bug-mark">${lg(id)}${(() => { const rk = t === g.away ? g.awayRank : g.homeRank; return rk > 0 && rk <= 25 ? `<i class="bug-rk">${rk}</i>` : ""; })()}</span><span class="bug-team"><span class="tm-nm" data-ab="${esc(t === g.away ? g.awayAbbr || "" : g.homeAbbr || "")}">${nm(t)}</span>${ball(id)}</span>${p && p.team === t ? `<span class="bug-fav bug-pk">${p.mode === "ATS" ? (Number.isFinite(ln) && ln ? `${g.favorite === t ? "-" : "+"}${ln}` : "<b>PK</b>") : "<b>WIN</b>"}</span>` : g.favorite === t && Number.isFinite(ln) ? `<span class="bug-fav">-${ln}</span>` : `<span class="bug-fav dog"></span>`}<span class="bug-score">${live || fin ? esc(sc ?? "–") : "–"}</span></div>`; };
      // On the border, as all season: your lock (top right, its state) and
      // the window's tiebreaker game (TB top left, its total once final).
      // The window's tiebreaker game: its CFP pill reads TB, then the running
      // total live and the final total; a tap says your guess and where you stand.
      const isTb = tbGame(g.windowId)?.id === g.id, tbNow = isTb && (live || fin) && Number.isFinite(Number(g.awayScore)) ? Number(g.awayScore) + Number(g.homeScore) : null;
      const myTb = isTb ? ((S.st?.rows || []).find((r) => r.manager === me())?.tbGuessW?.[g.windowId] ?? S.tbs?.[g.windowId] ?? S.entry?.tbs?.[g.windowId] ?? null) : null;
      const tbClose = isTb && fin && tbNow != null ? (() => { const gs = (S.st?.rows || []).filter((r) => !optedOut().has(r.manager) && r.tbGuessW?.[g.windowId] != null).map((r) => [r.manager, Math.abs(r.tbGuessW[g.windowId] - tbNow)]); if (!gs.length) return ""; const best = Math.min(...gs.map((x) => x[1])); return ` Closest: ${gs.filter((x) => x[1] === best).map((x) => sh(x[0])).join(", ")} (off by ${best}).`; })() : "";
      const tbSay = !isTb ? "" : `${g.windowId} tiebreaker: on a tie for the ${g.windowId} prize, the closest guess at this game's total points wins.${tbNow != null ? ` ${fin ? "Final" : "Total so far"}: ${tbNow}.` : ""}${myTb != null ? ` You guessed ${myTb}${tbNow == null ? "." : fin ? `: ${myTb === tbNow ? "exact" : `off by ${Math.abs(myTb - tbNow)}`}.` : myTb > tbNow ? `: ${myTb - tbNow} to go.` : myTb === tbNow ? ": right on it now." : `: over by ${tbNow - myTb}.`}` : ""}${tbClose}`;
      const lkSt = !lkm ? null : fin && o ? (o === "WIN" ? "hit" : o === "LOSS" ? "miss" : "pend") : live && o ? (o === "WIN" ? "up" : o === "LOSS" ? "dn" : "pend") : "pend";
      // Everyone playing took the same team (picks public once the week locks):
      // the box gets a purple wash (Jake, Dec 29: same team, same spread or win).
      const unan = (() => { const ap = S.allp; if (!ap?.games?.includes(g.id)) return ""; const OUT = optedOut(), ps = Object.entries(ap.picks || {}).filter(([n]) => !OUT.has(n)).map(([, x]) => x?.[g.id]), k = (q) => (q?.team ? `${q.team}|${q.mode}|${q.lock ? "L" : ""}` : ""); return ps.length > 1 && ps.every((q) => k(q) && k(q) === k(ps[0])) ? ps[0].team : ""; })(); // same team, the same way (spread or to win), and all locked or none (Jake: a lock is a different pick)
      const lkB = lkm ? `<i class="lk lk-${lkSt} bug-lk" role="button" data-bblk="${esc(`Your lock: ${shortOf(p.team)} ${p.team === g.favorite ? "−" : "+"}${ln} · ${({ pend: fin ? "push" : "not started", up: "covering now", dn: "not covering now", hit: "hit", miss: "missed" })[lkSt]}`)}" title="Your lock"><svg viewBox="0 0 16 18" width="15" height="17" aria-hidden="true"><path d="M4 8V5.5a4 4 0 0 1 8 0V8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="1.5" y="7.5" width="13" height="9.5" rx="2.2" fill="currentColor"/><rect x="7" y="10.5" width="2" height="3.6" rx="1" fill="rgba(0,0,0,.45)"/></svg></i>` : "";
      return `<div class="scorebug${live ? " is-live" : ""}${fin ? " is-final" : ""}${!live && !fin ? " upcoming pregame" : ""}${isTb ? " tb" : ""}${unan ? " unan" : ""}" data-bbgame="${esc(g.id)}" role="button" tabindex="0"${unan ? ` title="Everyone picked ${esc(shortOf(unan))}"` : ""}><div class="bug-head">${bowlI}${g.round !== "BOWL" ? (isTb ? `<span class="bbx-cfp tb" role="button" data-bbtb="${esc(tbSay)}" title="${esc(g.windowId)} tiebreaker${m > 1 ? ` · points ×${m}` : ""}">TB${tbNow != null ? ` ${tbNow}` : m > 1 ? ` ×${m}` : ""}</span>` : `<span class="bbx-cfp" title="College Football Playoff${m > 1 ? `: points ×${m}` : ""}">CFP${m > 1 ? ` ×${m}` : ""}</span>`) : m > 1 ? `<span class="bug-gnum">×${m}</span>` : ""}<span class="bug-status">${status}</span>${tv}${lkB}${pill}</div>${row(g.away, g.awayId, g.awayScore, g.homeScore)}${row(g.home, g.homeId, g.homeScore, g.awayScore)}</div>`;
    };
    return `<div data-bbswipe="1">${chips}<div class="live-scores-list bbx-bugs"><div class="bug-grid${gs.some((g) => g.status === "LIVE") ? " has-live" : ""}">${gs.map(bug).join("")}</div></div></div>`;
  }
  const effectivePickUi = (g) => { const p = S.draft[g.id]; return p && p.team ? p : null; };

  // Action pending: picks are in but the window's tiebreaker or lock is not,
  // and nothing has kicked off. A floating card with the tiebreaker game,
  // a box to enter it, and a lock reminder. Dismiss hides it until next visit.
  function pendingPop() {
    const old = document.getElementById("bbx-pend");
    const w = (S.cfg?.windows || []).find((x) => x.id === S.win), gs = S.games.filter((g) => g.windowId === S.win && g.home && g.away && g.status !== "VOID");
    const made = gs.filter((g) => S.draft[g.id]?.team).length, tg = tbGame(S.win); let needTb = !!tg && S.tbs?.[S.win] == null; const needLock = (S.cfg?.lockWindows || ["W1", "W2"]).includes(S.win) && !gs.some((g) => S.draft[g.id]?.lock);
    // Late lock: the window has locked, but with no lock in it you can still
    // lock an ATS pick on a game not yet started, so the pop-up offers it.
    const late = !!S.cfg?.lateLock && winLocked(S.win) && needLock && gs.some((g) => S.draft[g.id]?.mode === "ATS" && !started(g));
    const show = document.getElementById("bbx") && S.tab === "picks" && w && (!winLocked(S.win) || late) && Date.now() >= Date.parse(w.opensAt || 0) && S.pendForce === S.win && (needTb || needLock); // only when asked for (a ticker tap): no pop-up on its own (Jake, Dec 20)
    if (late) needTb = false;
    if (!show) { old?.remove(); return; }
    const lg = (id) => id && typeof logoUrl === "function" ? `<img src="${logoUrl(id)}" alt="" onerror="this.style.visibility='hidden'">` : "";
    const html = `<div class="bpd-card" role="dialog" aria-label="Action pending"><div class="bpd-top"><span class="bpd-k">⚠ ACTION PENDING · ${esc(S.win)}</span><button type="button" class="bpd-x" data-bbpend="x" aria-label="Close">✕</button></div>
      ${needTb ? `<b class="bpd-h">Tiebreaker</b><div class="bpd-m"><span>${lg(tg.awayId)}<i>${esc(tg.away)}</i></span><em>vs</em><span>${lg(tg.homeId)}<i>${esc(tg.home)}</i></span></div><small class="bpd-s">Total combined points. Closest guess wins a tie.</small><div class="bpd-in"><input type="number" inputmode="numeric" min="0" max="200" placeholder="e.g. 51" data-bbtb="1" value="${S.tbDraft ?? ""}"><button type="button" data-bbtbsave="1">Save</button></div>` : ""}
      ${needLock ? (() => { const ats = gs.filter((g) => S.draft[g.id]?.mode === "ATS" && Date.now() < Date.parse(g.kickoff)); const ln = (g) => Math.abs(Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread || 0); const row = (g) => { const t = S.draft[g.id].team, fav = t === g.favorite, id = t === g.home ? g.homeId : g.awayId; const lbl = `${t} ${fav ? "−" : "+"}${ln(g)}`; if (S.lockAsk === g.id) return `<div class="bpd-ask"><div class="bpd-aq">${lg(id)}<b>Lock ${esc(lbl)}?</b></div><small>+3 if it covers, −3 if not. Your only lock for ${esc(S.win)}.</small><div class="bpd-yn"><button type="button" class="no" data-bblockno="1">Cancel</button><button type="button" data-bblockyes="${esc(g.id)}">🔒 Yes, lock it</button></div></div>`; return `<div class="bpd-ar">${lg(id)}<span><b>${esc(lbl)}</b><small>${esc((() => { const n = String(g.name || "").replace(/^CFP /, "CFP "); const m = n.match(/(\S+(?:\s\S+)?) Bowl$/); return /Bowl$/.test(n) ? `${n.split(" ").slice(-2).join(" ")}` : n; })())}</small></span><button type="button" data-bblockask="${esc(g.id)}">🔒 Lock</button></div>`; };
        return `<div class="bpd-sec${needTb ? " div" : ""}"><b class="bpd-h">🔒 Set your lock</b><small class="bpd-s">${winLocked(S.win) ? "Picks are locked, but you have no lock yet: lock one ATS pick on a game not started. It can't be undone. " : "Pick one ATS pick: "}<b>+3</b> if it covers, <b>−3</b> if not.</small>${ats.length ? `<div class="bpd-al">${ats.map(row).join("")}</div>` : `<div class="bpd-lock">You have no ATS picks this week yet. Pick a line (not WIN) on any game, then lock it.</div><button type="button" class="bpd-go" data-bbpend="go">Show my picks</button>`}</div>`; })() : ""}
      <button type="button" class="bpd-later" data-bbpend="later">Later</button></div>`;
    let el = old; if (!el) { el = document.createElement("div"); el.id = "bbx-pend"; el.className = "bpd"; document.body.appendChild(el); el.addEventListener("click", (e) => { const d = e.target.closest("[data-bbpend]"); const ask = e.target.closest("[data-bblockask]"); if (ask) { S.lockAsk = ask.dataset.bblockask; return pendingPop(); }
      if (e.target.closest("[data-bblockno]")) { S.lockAsk = null; return pendingPop(); }
      const yes = e.target.closest("[data-bblockyes]"); if (yes) { const id = yes.dataset.bblockyes, p0 = S.draft[id]; if (!p0) return; const ch = {}; for (const [k, x] of Object.entries(S.draft)) if (x?.lock && k !== id && S.games.find((g) => g.id === k)?.windowId === S.win) { x.lock = false; ch[k] = x; } p0.lock = true; ch[id] = p0; S.lockAsk = null; tk("bb-pending-lock", S.games.find((g) => g.id === id)?.windowId || ""); paint(); save(ch); return; } if (d || e.target === el) { if (d?.dataset.bbpend === "go") setTimeout(() => document.querySelector("#bbx .games-list")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); S.popDone = { ...(S.popDone || {}), [S.win]: true }; S.pendForce = null; el.remove(); tk("bb-pending-dismiss"); } if (e.target.closest("[data-bbtbsave]")) { const v = S.tbDraft; if (v != null) save({}, { tiebreaker: v, tbWindow: S.win }); } }); tk("bb-pending-shown", needTb && needLock ? "tb+lock" : needTb ? "tb" : "lock"); }
    if (el.querySelector("input") !== document.activeElement) el.innerHTML = html;
  }
  // What a member read, not just tapped (Jake, Dec 23: a visit log was only
  // its taps). A section counts while it crosses the middle of the
  // screen; on leaving Bowl Blitz (or the app) each one read for 3 seconds
  // or more is logged once, "leaderboard 42" (seconds).
  const DW = { on: new Set(), sum: {}, io: null, t: 0 };
  const DW_SEL = [[".sc-board", "board"], [".sc-lb", "leaderboard"], [".sc-ap", "allpicks"], [".sc-more", "brackets"], [".games-list", "picks"], [".tiebreaker-card", "tiebreaker"], [".bbx-cd", "countdown"], [".bbf", "bracket"]];
  // A second ticks only while nothing covers the page (a sheet or a
  // gamecast has its own time in the log).
  const dwCovered = () => [...document.querySelectorAll("#bbx-sh, .modal-overlay:not(.hidden), #bbx-pend, .pr-sh")].some((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
  const dwTick = () => { if (!DW.on.size) { clearInterval(DW.t); DW.t = 0; return; } if (document.hidden || dwCovered()) return; for (const k of DW.on) DW.sum[k] = (DW.sum[k] || 0) + 1000; };
  const dwFlush = () => { DW.on.clear(); const out = Object.entries(DW.sum).filter(([, ms]) => ms >= 3000).sort((a, b) => b[1] - a[1]); DW.sum = {}; for (const [k, ms] of out) tk("bb-seen", `${k} ${Math.round(ms / 1000)}`); return out.length; };
  // On hide the app has already sent its log: send again with these in it.
  const dwBye = () => { try { if (dwFlush() && typeof presenceSend === "function") presenceSend(true); } catch {} };
  function dwWatch() {
    if (!("IntersectionObserver" in window)) return;
    DW.io?.disconnect(); DW.on.clear();
    DW.io = new IntersectionObserver((es) => {
      for (const e of es) { const k = e.target.dataset.dw; if (!k) continue; if (e.isIntersecting) DW.on.add(k); else DW.on.delete(k); }
      if (DW.on.size && !DW.t) DW.t = setInterval(dwTick, 1000);
      // Bowl Blitz is off screen now (another tab): log what was read.
      if (!DW.on.size && !document.getElementById("bbx")?.offsetParent) dwFlush();
    }, { rootMargin: "-49% 0px -49% 0px", threshold: 0 });
    for (const [sel, k] of DW_SEL) for (const el of document.querySelectorAll(`#bbx ${sel}`)) { el.dataset.dw = k; DW.io.observe(el); }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) dwBye(); else setTimeout(dwWatch, 300); });
  addEventListener("pagehide", dwBye);
  // A team name that does not fit its scorebug shows the team's short code
  // (ALA, TENN), as a TV bug does, never a stub like "Al…"; the rank and the
  // logo stay. Checked after each paint and when the screen changes size.
  // Writes, then reads, then writes (Jan 1 performance audit): a write and a
  // read per name forced a layout for every name, 1.4 s a minute of a live
  // game on a mid phone, the biggest cost on the screen. One layout now.
  function bugFit() {
    const els = [...document.querySelectorAll("#bbx .scorebug .tm-nm[data-ab], #bbx .ps-pk b[data-ab]")];
    for (const el of els) { if (!el.dataset.full) el.dataset.full = el.textContent; if (el.textContent !== el.dataset.full) el.textContent = el.dataset.full; }
    const cut = els.map((el) => !!el.dataset.ab && el.scrollWidth > el.clientWidth);
    els.forEach((el, i) => { if (cut[i]) { el.textContent = el.dataset.ab; el.title = el.dataset.full; } });
  }
  addEventListener("resize", () => { clearTimeout(bugFit.t); bugFit.t = setTimeout(bugFit, 150); });
  // A theme switch changes the font and the room: fit again.
  try { new MutationObserver(() => { clearTimeout(bugFit.t); bugFit.t = setTimeout(bugFit, 50); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); } catch {}
  // Web fonts land after the first paint and widen the names: fit again then.
  try { document.fonts?.ready.then(() => bugFit()); document.fonts?.addEventListener?.("loadingdone", () => bugFit()); } catch {}
  // The late pass pop-up (Jake asked for this one): once per visit while the
  // pass is open, tapped away or to Picks.
  function passPop() {
    if (!S.pass || S.passShown || document.getElementById("bbx-passpop")) return; S.passShown = true;
    const w = (S.cfg?.windows || []).find((x) => x.id === S.pass), el = document.createElement("div"); el.id = "bbx-passpop"; el.className = "bbx-passpop";
    el.innerHTML = `<div class="bbx-passpop-c" role="dialog" aria-label="One-time pass"><b>🎟 ONE-TIME PASS</b><h3>${esc(S.pass)}${w?.name ? ` ${esc(w.name)}` : ""} is open for you</h3><p>Jake reopened ${esc(S.pass)} so you can get your picks in. Make every pick, set your lock and your tiebreaker, then tap <b>SUBMIT</b> at the top of your picks.</p><p class="bbx-passpop-n">Once you submit, ${esc(S.pass)} locks again for good. Nobody else can pick.</p><div class="bbx-passpop-b"><button type="button" data-bbpassgo="1">MAKE MY PICKS</button><button type="button" class="later" data-bbpassx="1">Later</button></div></div>`;
    el.addEventListener("click", (e) => { if (e.target.closest("[data-bbpassgo]")) { el.remove(); tk("bb-pass-go", S.pass); return tkAct(`picks:${S.pass}`); } if (e.target.closest("[data-bbpassx]") || e.target === el) { el.remove(); tk("bb-pass-later", S.pass); } });
    document.body.appendChild(el); tk("bb-pass-shown", S.pass);
  }
  async function passDone() {
    const w = S.pass; if (!w) return;
    if (!confirm(`Submit your ${w} picks? ${w} locks again and you can't change them after.`)) return;
    const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
    try { const r = await fetch(`${W}/bb/pass-done`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: m, token: tok }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Couldn't submit"); S.pass = null; tk("bb-pass-done", w); paint(); toast(`${w} submitted and locked. Good luck.`); }
    catch (err) { toast(String(err?.message || err)); }
  }
  // Make a's children match b's, touching only what differs (b is consumed).
  function morph(a, b) {
    const ac = [...a.childNodes], bc = [...b.childNodes];
    for (let i = 0; i < Math.max(ac.length, bc.length); i++) {
      const x = ac[i], y = bc[i];
      if (!y) { x.remove(); continue; }
      if (!x) { a.appendChild(y); continue; }
      if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.id !== y.id)) { a.replaceChild(y, x); continue; }
      if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
      if (x.isEqualNode(y)) continue;
      for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
      for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(x.nodeName)) { if (document.activeElement !== x && "value" in y && x.value !== y.value) x.value = y.value; if (x.nodeName !== "SELECT") continue; }
      morph(x, y);
    }
  }
  function paint() {
    const el = document.getElementById("bbx"); if (!el) return; setTimeout(passPop, 400);
    setTimeout(tkKick, 0); setTimeout(dwWatch, 0); setTimeout(bugFit, 0);
    // A rank badge that lands on its logo moves just off its bottom-right corner.
    setTimeout(() => { for (const b of document.querySelectorAll("#bbx .game-card .tm-rk")) { const img = b.parentElement?.querySelector("img"); if (!img) continue; b.classList.remove("off"); const a = b.getBoundingClientRect(), r = img.getBoundingClientRect(); const ox = Math.min(a.right, r.right) - Math.max(a.left, r.left), oy = Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top); if (ox > 3 && oy > 3) b.classList.add("off"); } }, 60);
    // The ticker sticks just under the app header, whatever its height (the notch).
    try { const h = document.querySelector(".home-header"); const hs = h && getComputedStyle(h); document.documentElement.style.setProperty("--bb-hdr", `${h && /sticky|fixed/.test(hs.position) && h.closest("#app-scroll") ? h.offsetHeight : 0}px`); } catch {}
    // The countdown tick repaints once when the window locks (its first
    // kickoff), so the pick buttons lock in place without a refresh.
    S.lockedAtPaint = winLocked(S.win);
    setTimeout(pendingPop, 0);
    requestAnimationFrame(() => { const b = document.querySelector("#bbx .bbf"); if (b) b.style.transform = ""; drawLines(); drawQfLines(); applyZoom(); });
    const body = S.tab === "picks" ? picksTab() : S.tab === "ticket" ? ticketTab() : S.tab === "rules" ? rulesTab() : `${placeHtml()}<div class="sc-grid"><div class="sc-board">${gamesBoard()}</div><div class="sc-lb">${leaderboardHtml()}</div><div class="sc-ap">${allPicksHtml()}</div><div class="sc-more">${bracketsHead()}<div id="bbx-spot"></div></div><div class="sc-ol">${outlookHtml()}</div></div>`;
    // The bracket wears the same switch as Picks (Bracket lit), so it is
    // plainly one of the two views; round by round keeps its Full bracket way back.
    const back = S.tab === "ticket" || S.tab === "rules" ? `${placeHtml()}${countdownHtml(S.games.filter((g) => g.windowId === S.win))}${bracketSwitch()}${S.tab === "ticket" && S.bkSteps ? `<div class="bbk-top"><span></span><b>🏆 ROUND BY ROUND</b><button type="button" class="bbk-full" data-bbsteps="0">Full bracket</button></div>` : ""}` : "";
    // A repaint keeps your place: the page holds its scroll (and its height
    // while the logos reload) so a pick change never jumps you.
    const sc = document.getElementById("app-scroll") || document.scrollingElement, y = sc ? sc.scrollTop : 0, bd = el.querySelector(".bbx-body");
    if (bd && y) bd.style.minHeight = `${bd.offsetHeight}px`;
    // The season's Pot (win totals, trophies, money) rides on the Bowl Blitz
    // Scores page: its own nodes, parked back in the season page between paints.
    const potHd = document.getElementById("payouts-toggle")?.closest(".lb-head"), potP = document.getElementById("payouts-panel"), home = document.querySelector("#scoreboard-screen > .wrap");
    if (home && potHd && el.contains(potHd)) { home.appendChild(potHd); if (potP) home.appendChild(potP); }
    el.querySelector(".bbx-body").className = `bbx-body t-${S.tab || "standings"}`;
    // Only what changed (Jan 1 performance audit): a live score used to
    // rebuild the whole screen every 20 seconds (45 logos, 1.4 s of style
    // work a minute on a mid phone, stalls up to 431 ms). The new screen is
    // built inert in a template and matched node by node; logos and rows
    // that did not change stay put. Taps are delegated, so kept nodes work.
    { const tpl = document.createElement("template"); tpl.innerHTML = `${back}${S.msg ? `<p class="bbx-msg">${esc(S.msg)}</p>` : ""}${body}`; morph(el.querySelector(".bbx-body"), tpl.content); }
    el.querySelectorAll("[data-bbtab]").forEach((b) => b.classList.toggle("on", b.dataset.bbtab === S.tab));
    const spot = el.querySelector("#bbx-spot");
    if (spot && potHd) { spot.append(potHd); if (potP) spot.append(potP); const t = document.getElementById("payouts-toggle"); if (!S.potShown) { S.potShown = true; if (t && !t.classList.contains("open")) t.click(); } }
    if (sc && y) { sc.scrollTop = y; requestAnimationFrame(() => { sc.scrollTop = y; }); setTimeout(() => { if (bd) bd.style.minHeight = ""; }, 600); }
  }

  // The playoffs wear the Pro look: on a Retro build, switch it on while
  // the sheet is open and back off when it closes.
  let proAdded = false;
  function proOn() {
    const h = document.documentElement; if (h.classList.contains("pro")) return;
    h.classList.add("pro"); proAdded = true;
    if (!document.getElementById("bbx-pro")) { const l = document.createElement("link"); l.id = "bbx-pro"; l.rel = "stylesheet"; l.href = "themes/pro.css"; document.head.appendChild(l); }
  }
  function close() { document.getElementById("bbx")?.remove(); if (proAdded) { document.documentElement.classList.remove("pro"); proAdded = false; } }
  async function open() {
    document.getElementById("bbx")?.remove();
    const el = document.createElement("div");
    el.id = "bbx"; el.className = "bbx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Bowl Blitz");
    el.innerHTML = `<div class="bbx-top"><span class="bbx-h">🏈 BOWL BLITZ</span><button type="button" class="bbx-x" data-bbx="1" aria-label="Close">✕</button></div>
<div class="bbx-body"><p class="bbx-none">Loading…</p></div>`;
    document.body.appendChild(el);
    try { window.noteUse?.("bowl-blitz-open"); } catch {}
    await load(); paint();
    // The countdown ticks like the season's (only the board is redrawn).
    clearInterval(S.tick); S.tick = setInterval(() => { const cd = document.querySelector("#bbx .bbx-cd"); if (!cd) { if (!document.getElementById("bbx")) clearInterval(S.tick); return; } const gs = S.games.filter((g) => g.windowId === S.win); const h = countdownHtml(gs); if (h) cd.outerHTML = h; if (winLocked(S.win) !== S.lockedAtPaint) paint(); }, 1000);
  }

  // The bracket saves itself after every tap (debounced); CONFIRM marks it.
  let tkTimer = null;
  function saveTicket(confirmed) {
    clearTimeout(tkTimer);
    const run = async () => {
      const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
      const tk = { ...(S.ticket || {}), ...(confirmed ? { confirmed: true } : {}) };
      if (!confirmed) delete tk.confirmed;
      S.bkSaving = true; S.msg = "";
      try { const r = await fetch(`${W}/bb/ticket`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: m, token: tok, ticket: tk }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Couldn't save"); S.entry = { ...S.entry, ticket: j.entry?.ticket || tk }; S.bkSaved = true; }
      catch (err) { S.msg = String(err.message || "Couldn't save"); S.bkSaved = false; if (typeof track === "function") track("bb-save-error", { event: true, d: `bracket: ${S.msg}`.slice(0, 60) }); }
      S.bkSaving = false; paint();
    };
    if (confirmed) return run();
    tkTimer = setTimeout(run, 600);
  }

  // A bottom sheet over the page (game picks, a player's card, What If).
  function sheet(title, html) {
    let m = document.getElementById("bbx-sh");
    if (!m) { m = document.createElement("div"); m.id = "bbx-sh"; m.className = "bbx-sh"; m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-bbshx]")) m.remove(); }); document.body.appendChild(m); }
    m.innerHTML = `<div class="bbx-shc" role="dialog" aria-label="${esc(title)}"><div class="bbx-shh"><b>${esc(title)}</b><button type="button" data-bbshx="1" aria-label="Close">✕</button></div><div class="bbx-shb">${html}</div></div>`;
    return m;
  }
  const lgS = (id, sz = 22) => id && typeof logoUrl === "function" ? `<img src="${logoUrl(id)}" alt="" style="width:${sz}px;height:${sz}px;object-fit:contain">` : "";
  const pickTxt = (g, p) => !p ? "—" : `${esc(shortOf(p.team))} ${p.mode === "ATS" ? `${p.team === g.favorite ? "−" : "+"}${esc(g.spread ?? "")}` : "to win"}${p.lock ? " 🔒" : ""}`;
  async function openGame(id) {
    const g = S.games.find((x) => x.id === id); if (!g) return;
    sheet(g.name, `<p class="bbx-none">Loading…</p>`);
    const j = await fetch(`${W}/bb/picks/game/${encodeURIComponent(id)}?manager=${encodeURIComponent(me() || "")}&t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    const head = `<div class="bbx-shg">${lgS(g.awayId, 28)}<b>${esc(shortOf(g.away))}</b><span>${g.status === "SCHEDULED" ? "at" : `${esc(g.awayScore ?? "")} – ${esc(g.homeScore ?? "")}`}</span><b>${esc(shortOf(g.home))}</b>${lgS(g.homeId, 28)}</div><p class="bbx-none">${fmt(g.kickoff)} · ×${mult(g)}${g.favorite ? ` · ${esc(shortOf(g.favorite))} −${esc(g.frozenSpread ?? g.spread ?? "")}` : ""}</p>`;
    if (!j?.picks) return sheet(g.name, `${head}<p class="bbx-none">Everyone's picks show when this window locks (its first kickoff).</p>`);
    const groups = {}; for (const [m, p] of Object.entries(j.picks)) { const k = p ? pickTxt(g, p).replace(" · AUTO", "") : "No pick"; (groups[k] ||= []).push(`${esc(m)}${p?.auto ? "*" : ""}`); }
    sheet(g.name, `${head}${Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([k, ns]) => `<div class="bbx-shr"><b>${k}</b><span>${ns.join(", ")}</span></div>`).join("")}<p class="bbx-none">* AUTO: no pick, so the favorite to win.</p>`);
  }
  // Player sheet: the season's sheet (app.js rank sheet), same header,
  // rows, VS ME and swipe, filled with Bowl Blitz picks.
  const pCache = {};
  const loadP = async (who) => {
    const c = pCache[who]; if (c && Date.now() - c.at < 20000) return c.j;
    const j = await fetch(`${W}/bb/player?who=${encodeURIComponent(who)}&manager=${encodeURIComponent(me() || "")}&t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    if (j && !j.error) pCache[who] = { at: Date.now(), j }; return j;
  };
  // The header line, tapped: where their points come from.
  const bbBreakdown = (who) => { const r = S.st?.rows?.find((x) => x.manager === who); if (!r) return `${sh(who)}: no points yet`; const w = Object.entries(r.windows || {}).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`); return `${sh(who)}: ${r.overall ?? 0} pts = ${[...w, `bracket ${r.ticket ?? 0}`].join(" + ")}${r.maxRemaining != null ? ` · up to ${r.maxRemaining} more` : ""}`; };
  function openPlayer(who) {
    if (typeof window.openBbRankSheet !== "function") return openPlayerOld(who);
    const out = optedOut(), list = (S.st?.rows || []).filter((r) => !out.has(r.manager)).map((r) => ({ name: r.manager }));
    window.openBbRankSheet(list.some((r) => r.name === who) ? list : [{ name: who }], who);
  }
  // Day, date and time for a game not started (Sat 12/27 3:30 PM, Eastern).
  const kShort = (iso) => { try { return new Date(iso).toLocaleString("en-US", { weekday: "short", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).replace(":00", "").replace(/,/g, ""); } catch { return ""; } };
  const bbWorth = (g, p) => (p.mode === "ATS" ? 2 : p.team === g.favorite ? 1 : 3) * mult(g);
  // A game not final yet: what the pick is worth if it hits, and for a
  // lock what it costs if it misses (flat +3 / −3, never multiplied: the
  // UCF lock read +2 / −3 when it is +5 / −3).
  const bbStake = (g, p) => { const lk = p.lock && p.mode === "ATS"; return `<b class="pts">+${bbWorth(g, p) + (lk ? 3 : 0)}</b>${lk ? `<small class="pts-lk">−3</small>` : ""}`; };
  const bbPts = (g, p) => { const o = outcomeUi(p, g); if (!o) return null; const m = mult(g), b = p.mode === "ATS" ? 2 : p.team === g.favorite ? 1 : 3; return o === "WIN" ? b * m + (p.lock && p.mode === "ATS" ? 3 : 0) : o === "LOSS" && p.lock && p.mode === "ATS" ? -3 : 0; };
  // The Chief's "this week's games" while Bowl Blitz runs.
  window.bbChiefGames = () => S.games.filter((g) => g.home && g.away).sort((x, y) => Date.parse(x.kickoff) - Date.parse(y.kickoff)).slice(0, 30).map((g) => ({ id: g.id, away: g.away, home: g.home, awayShort: shortOf(g.away), homeShort: shortOf(g.home), favorite: g.favorite, spread: Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread, status: g.status === "FINAL" ? "final" : g.status === "LIVE" ? `live ${g.clock || ""}`.trim() : `not started (${fmt(g.kickoff)}, ${g.name}, ${g.windowId})`, score: g.status === "LIVE" || g.status === "FINAL" ? `${shortOf(g.away)} ${g.awayScore}, ${shortOf(g.home)} ${g.homeScore}` : "" }));
  // One scorer for everything outside this file too (Ask the Chief).
  window.bbScoring = { outcome: (p, g) => outcomeUi(p, g), points: (g, p) => bbPts(g, p), worth: (g, p) => bbWorth(g, p), mult: (g) => mult(g), line: (g) => (Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread) };
  const tierOf = (v) => (typeof ptsValueTier === "function" ? ptsValueTier(v) : "");
  window.bbDrawRankSheet = async (el, who, i, list, vsOn, keep) => {
    el._rsArgs = [who, i, list, vsOn, true];
    const rows = S.st?.rows || [], row = rows.find((r) => r.manager === who);
    const place = row ? 1 + rows.filter((r) => r.overall > row.overall && !optedOut().has(r.manager)).length : i + 1;
    const tied = row && rows.some((r) => r !== row && r.overall === row.overall && !optedOut().has(r.manager));
    const ch = row?.chance, chTxt = ch == null ? "" : ch > 0 && ch < 1 ? "<1%" : `${Math.min(99, Math.round(ch))}%`;
    const canVs = who !== me() && me() && Object.values(S.draft || {}).some((p) => p?.team);
    const vs = canVs && vsOn;
    // Their CFP champion pick sits by the name once the bracket locks.
    // Always one champion slot: theirs once the bracket locks (yours always),
    // HIDDEN before the lock, NONE if no bracket.
    const champ = (tk0) => { const tk = tk0 || (who === me() ? S.entry?.ticket : null), shut = Date.now() >= Date.parse(S.cfg?.titleTicket?.locksAt || 0); if (!tk?.champion) return `<span class="bb-champ off">🏆 ${!shut && who !== me() ? "HIDDEN" : pCache[who] || who === me() ? "NONE" : "…"}</span>`; const g = S.games.find((x) => x.home === tk.champion || x.away === tk.champion), id = g ? (g.home === tk.champion ? g.homeId : g.awayId) : (S.cfg?.titleTicket?.bracket || []).find((t) => t.team === tk.champion)?.id; return `<span class="bb-champ" title="CFP champion pick · final ${esc(shortOf(tk.finalistA))} vs ${esc(shortOf(tk.finalistB))}">🏆${lgS(id, 14)}${esc(shortOf(tk.champion))}</span>`; };
    const head = (sub) => `
      <button type="button" class="rs-x" data-rs="x" aria-label="Close">✕</button>
      <div class="rs-top rs-one">
        <button type="button" class="rs-nav" data-rs="prev" aria-label="Previous player">‹</button>
        <span class="ranking-place${row?.overall > 0 && place <= 3 ? ` medal m${place}` : ""}">${tied ? "T" : ""}${place}</span>
        <span class="rs-name"><b>${esc(String(typeof shown === "function" ? shown(who) : who).toUpperCase())}</b><small class="bb-sub" data-bbsub="1" role="button" tabindex="0">${sub} · <span class="rs-pts">${row?.overall ?? 0} PTS</span><span class="bb-champ-l">${champ(pCache[who]?.j?.ticket)}</span></small></span>
        ${chTxt ? `<span class="rs-win"><b class="rs-pct${ch >= 50 ? " hot" : ""}">${chTxt}</b><small>WIN</small></span>` : ""}
        ${canVs ? `<button type="button" class="rs-vs${vs ? " on" : ""}" data-rs="vs" aria-pressed="${vs}">VS ME</button>` : ""}
        ${S.allp?.games ? `<button type="button" class="rs-vs bb-path" data-bbpath="${esc(who)}">PATH</button>` : ""}
        <button type="button" class="rs-nav" data-rs="next" aria-label="Next player">›</button>
      </div>
      <span class="rs-count">${i + 1} / ${list.length}</span><div class="rs-dots" aria-hidden="true">${list.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>`;
    const body = el.querySelector(".rs-body"), top = body.scrollTop;
    const cached = pCache[who]?.j;
    el.querySelector(".rs-head").innerHTML = head(row?.live ? `${row.live > 0 ? "+" : ""}${row.live} LIVE` : "BOWL BLITZ");
    if (!cached) body.innerHTML = `<p class="rs-empty" style="text-align:center;color:var(--text-dim);padding:18px 0">Loading…</p>`;
    const j = cached || await loadP(who);
    if (!el.classList.contains("open") && !el.classList.contains("closing") && el.dataset.bbWho && el.dataset.bbWho !== who) return;
    el.dataset.bbWho = who;
    if (!el.dataset.bbWired) {
      el.dataset.bbWired = "1";
      el.addEventListener("click", (e) => { const sb = e.target.closest("[data-bbsub]"); if (sb) { e.stopPropagation(); tk("bb-sub", el.dataset.bbWho); return toast(bbBreakdown(el.dataset.bbWho)); } const pb = e.target.closest("[data-bbpath]"); if (pb) { e.stopPropagation(); if (typeof closeRankSheet === "function") closeRankSheet(); tk("bb-path", pb.dataset.bbpath); return bbPathRun(pb.dataset.bbpath); } const r = e.target.closest("[data-bbsg]"); if (!r) return; e.stopPropagation(); if (typeof closeRankSheet === "function") closeRankSheet(); openGameTap(r.dataset.bbsg); });
    }
    // A hidden card (the Worker refused): their numbers instead.
    if (j?.error === "Hidden" && row) { const pc = (v) => v == null ? "–" : v > 0 && v < 1 ? "<1%" : `${Math.round(v)}%`, wins = Object.entries(row.windows || {}).map(([w, v]) => `<span><b>${v}</b><small>${esc(w)}</small></span>`).join("");
      body.innerHTML = `<div class="bb-hid"><div class="bb-hid-st"><span><b>${row.overall ?? 0}</b><small>POINTS</small></span>${wins}<span><b>${row.ticket ?? 0}</b><small>BRACKET</small></span><span><b>${pc(row.chance)}</b><small>WIN</small></span><span><b>${pc(row.top3Chance)}</b><small>TOP 3</small></span>${row.maxRemaining != null ? `<span><b>${row.maxRemaining}</b><small>MAX LEFT</small></span>` : ""}</div><p>Picks stay hidden for you (league rule). Points, odds and the standings are all here.</p></div>`; return; }
    if (!j || j.error || !Array.isArray(j.picks)) { body.innerHTML = `<p style="text-align:center;color:var(--text-dim);padding:18px 0">${esc(j?.error || "Couldn't load.")}</p>`; return; }
    if (!cached) loadP(who); // keep it fresh for the next swipe
    const gOf = (x) => ({ ...x, ...(S.games.find((y) => y.id === x.id) || {}), spread: Number.isFinite(x.frozenSpread) ? x.frozenSpread : x.spread }); // the frozen line is the one that scores
    let wins = 0, losses = 0;
    // Every game with both teams: kicked off (their pick, public) and still
    // to come (yours shown, theirs HIDDEN), as the season sheet lists them.
    const kicked = new Map(j.picks.map((x) => [x.id, x]));
    const all = [...j.picks, ...S.games.filter((g) => g.home && g.away && !kicked.has(g.id) && g.status !== "FINAL" && g.status !== "VOID").map((g) => ({ ...g, pick: who === me() ? S.draft?.[g.id] || null : undefined, pts: null, upcoming: true }))];
    const imps = row?.impact || {}, topId = row?.swing?.id;
    const items = all.map((x) => {
      const g = gOf(x), p = x.pick, hid = p === undefined, fin = g.status === "FINAL" || g.status === "VOID", live = !fin && g.status === "LIVE", up = !fin && !live;
      const side = p ? (p.team === g.away ? "away" : "home") : null;
      const aS = Number.isFinite(Number(g.awayScore)) && (live || fin) ? Number(g.awayScore) : null, hS = aS === null ? null : Number(g.homeScore);
      let pts = null, liveNow = null, imp = `<span class="rd-pts none">–</span>`;
      if (p && fin) { pts = x.pts ?? bbPts(g, p) ?? 0; const o = outcomeUi(p, g); if (o === "WIN") wins++; else if (o === "LOSS") losses++; imp = o === "PUSH" ? `<span class="rd-pts push">PUSH</span>` : pts > 0 ? `<span class="rd-pts ${tierOf(pts)}">+${pts}</span>` : `<span class="rd-pts miss">${pts < 0 ? "−" + Math.abs(pts) : "0"}</span>`; }
      else if (p && live && aS !== null) { const o = outcomeUi(p, g); const w =  o === "WIN" ? bbWorth(g, p) + (p.lock && p.mode === "ATS" ? 3 : 0) : o === "LOSS" && p.lock && p.mode === "ATS" ? -3 : 0; liveNow = w; imp = w > 0 ? `<span class="rd-pts lean ${tierOf(w)}">+${w}</span>` : `<span class="rd-pts lean miss">${w < 0 ? "−" + Math.abs(w) : "0"}</span>`; }
      // How much this pick matters: their chance to win if it hits / misses.
      const iv = !fin && (p || hid) ? imps[g.id] : null; let span = 0;
      if (iv) { span = iv[0] - iv[1]; const tier = g.id === topId ? "t1" : span >= 16 ? "t2" : span >= 8 ? "t3" : "t4"; const pc = (v) => (v > 0 && v < 1 ? "<1" : Math.round(v)) + "%"; imp = span < 2 && live && row?.chance != null ? (liveNow > 0 ? `<span class="ps-hm t4" title="All but settled"><b class="up">${pc(row.chance)}</b><b class="dn">—</b></span>` : `<span class="ps-hm t4" title="All but settled"><b class="up">—</b><b class="dn">${pc(row.chance)}</b></span>`) : span < 2 ? `<span class="ps-heat t5" title="Barely moves it">—</span>` : `<span class="ps-hm ${tier}"><b class="up">${pc(iv[0])}</b><b class="dn">${pc(iv[1])}</b></span>`; }
      const terms = (q) => q.mode === "ATS" ? `${q.team === g.favorite ? "−" : "+"}${esc(g.spread ?? "")}` : "SU";
      const short = (t) => esc(shortOf(t === g.away ? (g.awayShort || g.away) : (g.homeShort || g.home)));
      const tid = (t) => (t === g.away ? g.awayId : g.homeId);
      const pickHtml = hid ? `<span class="rd-pickcard bb-hm"><span class="rd-pickteam">${lgS(g.awayId, 18).replace("<img ", '<img class="rd-logo" ')}<span class="rd-team">${short(g.away)}</span></span><i>@</i><span class="rd-pickteam">${lgS(g.homeId, 18).replace("<img ", '<img class="rd-logo" ')}<span class="rd-team">${short(g.home)}</span></span></span>` : !p ? `<span class="ps-hid">NO PICK</span>` : `<span class="rd-pickcard${p.lock ? " lk" : ""}"><span class="rd-pickteam">${lgS(tid(p.team), 22).replace("<img ", '<img class="rd-logo" ')}<span class="rd-team">${short(p.team)}</span></span><span class="rd-pickmeta"><span class="rd-mode ${p.mode === "ATS" ? "ats" : "su"}">${terms(p)}${p.lock ? " 🔒" : ""}<span class="rd-mode-pt">${bbWorth(g, p)}PT</span></span></span></span>`;
      const mine = side === "away" ? aS : hS, theirs = side === "away" ? hS : aS;
      const sc = aS === null ? "" : p ? ` <b>${mine}–${theirs}</b>` : ` <b>${aS}–${hS}</b>`;
      const opp = p ? short(p.team === g.away ? g.home : g.away) : `${short(g.away)} @ ${short(g.home)}`;
      let sub = `${p ? `vs ${opp}` : hid ? "Pick hidden" : opp}${up ? ` · <b>${esc(kShort(g.kickoff))}</b>` : ""}${fin ? ` · <span class="ps-when"><b class="ps-fin">FINAL</b>${sc}</span>` : live ? ` · <span class="ps-when"><b class="ps-live">LIVE</b>${sc}${g.clock ? ` · ${esc(String(g.clock).replace(/ - (\d)\w* ?Quarter| - (\d)\w*$/i, (m, a, b) => ` Q${a || b}`).replace(/^(\d+:\d+) Q(\d)$/, "Q$2 $1"))}` : ""}${liveNow != null ? ` <b class="ps-lp${liveNow > 0 ? "" : " z"}" title="Points this pick is earning right now">${liveNow > 0 ? "+" + liveNow : liveNow < 0 ? "−" + Math.abs(liveNow) : "+0"}<small>NOW</small></b>` : ""}</span>` : ""}${mult(g) > 1 ? ` · ×${mult(g)}` : ""}`;
      // The window's tiebreaker game: their guess, and how far off once final.
      if (tbGame(g.windowId)?.id === g.id) { const gv = who === me() ? (S.entry?.tbs?.[g.windowId] ?? row?.tbGuessW?.[g.windowId]) : row?.tbGuessW?.[g.windowId]; if (gv != null) { const tot = fin ? Number(g.awayScore) + Number(g.homeScore) : null, d = tot == null ? null : gv - tot; sub += ` · <span class="ps-tb" title="${esc(g.windowId)} tiebreaker guess${tot != null ? `; the total was ${tot}` : ""}">TB ${esc(gv)}${d == null ? "" : d === 0 ? ` · <b class="ex">exact</b>` : ` · <b>${d > 0 ? "+" : "−"}${Math.abs(d)}</b>`}</span>`; } else if (Date.now() >= Date.parse(g.kickoff)) sub += ` · <span class="ps-tb">TB –</span>`; }
      // VS ME: both sides, the game in the middle.
      let vsRow = "", cmp = null, vp = null;
      if (vs) {
        const m = S.draft?.[g.id]?.team ? S.draft[g.id] : null;
        cmp = p && m ? (m.team !== p.team ? "diff" : m.mode === p.mode && !!m.lock === !!p.lock ? "same" : "sdiff") : p || m ? "diff" : null;
        if (fin) vp = [p ? bbPts(g, p) || 0 : 0, m ? bbPts(g, m) || 0 : 0];
        const stake = (q) => { if (!q) return `<b class="pts none">0</b>`; if (fin) { const v = bbPts(g, q) || 0; return `<b class="pts ${v > 0 ? "up" : v < 0 ? "dn" : "zero"}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</b>`; } return bbStake(g, q); };
        const sd = (q, cls) => !q ? `<span class="h2-s ${cls} none"><span class="h2-stake">${stake(q)}</span><span class="h2-tm"><b>NO PICK</b></span></span>` : `<span class="h2-s ${cls}"><span class="h2-stake">${stake(q)}</span><span class="h2-tm">${lgS(tid(q.team), 22)}<span><b>${short(q.team)}</b><small>${q.mode === "ATS" ? terms(q) : "TO WIN"}${q.lock ? " · 🔒" : ""}</small></span></span></span>`;
        const score = aS === null ? "" : `${aS}–${hS}`;
        const mid = `<span class="h2-g">${live ? `<b class="live">LIVE ${score}</b>` : fin ? `<b>FINAL ${score}</b>` : `<b>${esc(fmt(g.kickoff))}</b>`}<small class="h2-mu">${esc(g.awayAbbr || shortOf(g.away))} @ ${esc(g.homeAbbr || shortOf(g.home))}</small></span>`;
        vsRow = `<div class="h2-row ${cmp || ""}${live ? " live" : ""}${fin ? " final" : ""}" data-bbsg="${esc(g.id)}" role="button" tabindex="0">${sd(p, "them")}${mid}${sd(m, "you")}</div>`;
      }
      const tcell = live ? `<b class="live">LIVE</b>` : fin ? `<b>FINAL</b>` : `<b>${esc(fmt(g.kickoff))}</b>`;
      return { p, hid, up, span, iv, live, fin, cmp, vp, vsRow, w: g.windowId, pts, o: p && fin ? outcomeUi(p, g) : null, t: Date.parse(g.kickoff) || 0, html: (first) => `<div class="ps-row ${fin ? "final" : live ? "live" : ""}${p?.lock ? " lk" : ""} go" data-bbsg="${esc(g.id)}" role="button" tabindex="0"><span class="ps-t">${first ? tcell : ""}</span><div class="ps-pick">${pickHtml}<span class="ps-sub">${sub}</span></div><div class="rd-result">${imp}</div></div>` };
    });
    el.querySelector(".rs-head").innerHTML = head(`${wins}-${losses}${row?.live ? ` · ${row.live > 0 ? "+" : ""}${row.live} LIVE` : ""}`);
    let out = "";
    if (vs) {
      const l = items.filter((r) => r.vsRow && !r.up).sort((a, b) => (b.live - a.live) || b.t - a.t);
      const tot = l.reduce((t, r) => r.vp ? [t[0] + r.vp[0], t[1] + r.vp[1]] : t, [0, 0]);
      const nD = l.filter((r) => r.cmp === "diff").length, nS = l.filter((r) => r.cmp === "sdiff").length;
      out = `<div class="h2-sum"><span class="h2-sum-n"><small>${esc(who.toUpperCase())}</small><b class="${tot[0] > tot[1] ? "ahead" : ""}">${tot[0]}</b></span><span class="h2-sum-k">POINTS SO FAR</span><span class="h2-sum-n you"><small>YOU</small><b class="${tot[1] > tot[0] ? "ahead" : ""}">${tot[1]}</b></span><span class="h2-sum-d">${nD} different pick${nD === 1 ? "" : "s"} · ${nS + nD} scoring difference${nS + nD === 1 ? "" : "s"}</span></div>${l.map((r) => r.vsRow).join("") || `<p style="text-align:center;color:var(--text-dim);padding:14px 0">Picks show as each game kicks off.</p>`}`;
    } else {
      // Biggest swing, as all season: their pick, then the chance if it hits or misses.
      const sw = row?.swing, sg = sw && S.games.find((g) => g.id === sw.id), sp = sg && (j.picks.find((x) => x.id === sg.id)?.pick || (who === me() ? S.draft?.[sg.id] : null));
      if (sg && sw.ifHit - sw.ifMiss >= 2) {
        const tm = sp ? sp.team : null, img = lgS(tm ? (tm === sg.away ? sg.awayId : sg.homeId) : sg.homeId, 34).replace(/ style="[^"]*"/, "");
        const ttl = sp ? `${esc(shortOf(tm))} ${sp.mode === "ATS" ? `${tm === sg.favorite ? "−" : "+"}${esc(Number.isFinite(sg.frozenSpread) ? sg.frozenSpread : sg.spread ?? "")}` : "to win"}${sp.lock ? " 🔒" : ""}` : `${esc(shortOf(sg.away))} @ ${esc(shortOf(sg.home))}`;
        const sml = sp ? `vs ${esc(shortOf(tm === sg.away ? sg.home : sg.away))} · ${bbWorth(sg, sp)} PT` : esc(sg.name);
        out += `<div class="bs" data-bbsg="${esc(sg.id)}" role="button" tabindex="0"><span class="bs-k">BIGGEST SWING</span><div class="bs-main">${img}<span class="bs-t"><b>${ttl}</b><small>${sml}</small></span><span class="bs-o"><small>IF HIT</small><b class="up">${Math.round(sw.ifHit)}%</b></span><span class="bs-o"><small>IF MISS</small><b class="dn">${Math.round(sw.ifMiss)}%</b></span></div></div>`;
      }
      // Live, then upcoming (biggest swing first), then final; the first
      // open section's label carries the HIT / MISS heads.
      let headed = false; const cols = items.some((r) => r.iv && !r.fin);
      const sec = (k, l) => { if (!l.length) return ""; const hd = cols && k !== "FINAL" && !headed ? (headed = true) : false; return `<div class="ps-grp ${k.toLowerCase()}"${hd ? ' title="Their chance to win if this pick hits or misses"' : ""}><span>${k} · ${l.length}</span>${hd ? '<em class="up">HIT</em><em class="dn">MISS</em>' : ""}</div>${l.map((r, n) => r.html(n === 0)).join("")}`; };
      // Their pick history by week (Jake, Jan 2): ALL or one week, each
      // chip with that week's points; a week shows its record and points.
      const made0 = items.filter((r) => r.p || (r.hid && r.iv)), wks = (S.cfg?.windows || []).map((w) => w.id), has = (w) => made0.some((r) => r.w === w);
      if (S.rsWk !== "ALL" && S.rsWk && !has(S.rsWk)) S.rsWk = "ALL"; const RW = S.rsWk || "ALL";
      const wPts = (w) => made0.filter((r) => r.w === w && r.fin).reduce((a, r) => a + (r.pts || 0), 0);
      if (made0.length && wks.some(has)) out = `<div class="pr-scope bbw-scope rs-wk" role="tablist">${["ALL", ...wks].map((w) => `<button type="button" role="tab" class="${RW === w ? "on" : ""}" aria-selected="${RW === w}" data-rswk="${w}"${w !== "ALL" && !has(w) ? " disabled" : ""}>${w}${w !== "ALL" && has(w) ? ` <i>${wPts(w)}</i>` : ""}</button>`).join("")}</div>${RW === "ALL" ? out : ""}`;
      const made = RW === "ALL" ? made0 : made0.filter((r) => r.w === RW);
      if (RW !== "ALL") { const f = made.filter((r) => r.fin), wn = f.filter((r) => r.o === "WIN").length, ls = f.filter((r) => r.o === "LOSS").length, ps = f.filter((r) => r.o === "PUSH").length; out += `<div class="rs-wsum"><b>${esc(RW)}</b><span>${wn}–${ls}${ps ? `–${ps}` : ""}</span><span><b>${wPts(RW)}</b> PTS</span>${made.some((r) => !r.fin) ? `<span>${made.filter((r) => !r.fin).length} to play</span>` : ""}</div>`; }
      if (!el.dataset.rsWired) { el.dataset.rsWired = "1"; el.addEventListener("click", (e) => { const c = e.target.closest("[data-rswk]"); if (!c || c.disabled) return; S.rsWk = c.dataset.rswk; tk("bb-card-week", S.rsWk); const a = el._rsArgs; if (a) window.bbDrawRankSheet(el, ...a); }); }
      out += sec("LIVE", made.filter((r) => r.live).sort((a, b) => b.span - a.span || a.t - b.t)) + sec("UPCOMING", made.filter((r) => r.up).sort((a, b) => b.span - a.span || a.t - b.t)) + sec("FINAL", made.filter((r) => r.fin).sort((a, b) => b.t - a.t));
      if (!made.length) out += `<p style="text-align:center;color:var(--text-dim);padding:14px 0">Picks show as each game kicks off.</p>`;
    }
    body.innerHTML = `<div class="ps-detail">${out}</div>`;
    body.scrollTop = keep ? top : 0;
  };
  // A game tap: the full gamecast (field and play log) when ESPN has it.
  function openGameTap(id) { const g = S.games.find((x) => x.id === id); if (g?.espnId && typeof openInsights === "function") return openInfo(id); return openGame(id); }
  async function openPlayerOld(who) {
    sheet(who, `<p class="bbx-none">Loading…</p>`);
    const j = await fetch(`${W}/bb/player?who=${encodeURIComponent(who)}&manager=${encodeURIComponent(me() || "")}&t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    if (!j || j.error) return sheet(who, `<p class="bbx-none">${esc(j?.error || "Couldn't load.")}</p>`);
    const rows = j.picks.map((x) => `<div class="bbx-shr"><b>${esc(x.name)} <small>×${x.mult}</small></b><span>${pickTxt(x, x.pick)}</span><em class="${x.pts > 0 ? "w" : x.pts !== null ? "l" : ""}">${x.pts === null ? "live" : x.pts > 0 ? `+${x.pts}` : x.pts}</em></div>`).join("");
    const tk = j.ticket ? `<div class="bbx-shr"><b>🏆 Bracket</b><span>${esc(j.ticket.finalistA)} vs ${esc(j.ticket.finalistB)} · champ ${esc(j.ticket.champion)}${j.ticket.auto ? " (AUTO)" : ""}</span></div>` : `<p class="bbx-none">Bracket shows once it locks (first CFP kickoff).</p>`;
    const row = S.st?.rows?.find((r) => r.manager === who), sw = row?.swing, sg = sw && S.games.find((g) => g.id === sw.id);
    const head = row ? `<div class="bbx-pch"><span><b>${row.chance != null ? `${row.chance < 1 && row.chance > 0 ? "<1" : Math.round(row.chance)}%` : "—"}</b>CHANCE TO WIN</span><span><b>${row.overall}</b>POINTS</span><span><b>${row.top3Chance != null ? `${Math.round(row.top3Chance)}%` : "—"}</b>TOP 3</span></div>` : "";
    const swing = sg ? `<div class="bbx-swing"><span class="bbx-k">BIGGEST SWING</span><b>${esc(sg.name)}</b><span><em class="w">IF HIT ${sw.ifHit}%</em><em class="l">IF MISS ${sw.ifMiss}%</em></span></div>` : "";
    // VS ME: their pick and yours on every game that has kicked off.
    const mine = who !== me() ? j.picks.map((x) => { const g = S.games.find((y) => y.id === x.id) || x, my = S.draft[x.id] || null, same = my && x.pick && my.team === x.pick.team && my.mode === x.pick.mode; return `<div class="bbx-vs${same ? " same" : ""}"><span>${pickTxt(x, x.pick)}</span><b>${esc(shortOf(x.away))} @ ${esc(shortOf(x.home))}</b><span>${pickTxt(x, my)}</span></div>`; }).join("") : "";
    const vs = mine ? `<div class="bbx-k bbx-vsh"><span>${esc(who.toUpperCase())}</span><span>VS ME</span><span>YOU</span></div>${mine}` : "";
    sheet(who, `${head}${swing}${tk}${rows || `<p class="bbx-none">Picks show as each game kicks off.</p>`}${vs}`);
  }
  // What If, as all season: set results for any game whose picks are public
  // (its window has locked), watch the standings move, and see the path to
  // first for one member (you by default): best and worst finish, how many
  // of the remaining combinations put them first, and what to root for.
  const WI = { sel: {}, who: null, all: false, open: false };
  const wiLine = (g) => Number(Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread) || 0;
  const wiOpts = (g) => { const fav = g.favorite, sp = wiLine(g), sh = (t) => shortOf(t); if (!fav) return [{ k: "aw", team: sh(g.away), lab: "Wins" }, { k: "hw", team: sh(g.home), lab: "Wins" }]; const dog = fav === g.home ? g.away : g.home; const o = [{ k: "dw", team: sh(dog), lab: "Wins" }]; if (Math.ceil(sp) - 1 >= 1) o.push({ k: "fw", team: sh(fav), lab: "Wins · no cover" }); o.push({ k: "fc", team: sh(fav), lab: "Covers" }); if (Number.isInteger(sp) && sp > 0) o.push({ k: "push", team: sh(fav), lab: "Push" }); return o; };
  const wiRes = (g, k) => { const fav = g.favorite || g.home, sp = wiLine(g), fh = fav === g.home; if (k === "aw" || k === "hw") return { ...g, status: "FINAL", homeScore: k === "hw" ? 24 : 21, awayScore: k === "hw" ? 21 : 24 }; const by = k === "dw" ? -3 : k === "fw" ? Math.max(1, Math.ceil(sp) - 1) : k === "push" ? sp : Math.floor(sp) + 7; const f = 21 + Math.max(0, by), d = 21 + Math.max(0, -by); return { ...g, status: "FINAL", homeScore: fh ? f : d, awayScore: fh ? d : f }; };
  const wiText = (g, k) => { const o = wiOpts(g).find((x) => x.k === k); return !o ? "" : o.k === "push" ? `${shortOf(g.favorite)} push` : `${o.team} ${o.lab.toLowerCase()}`; };
  // Odds per result, the same model as the board's chance (the Worker's
  // marginDist): the favorite's final margin is normal around the line
  // (sd 15.5, from the market line) before kickoff; once live, around the lead plus the line's
  // share of the time left, narrower as the clock runs.
  const ncdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  const fracLeft = (g) => { const c = String(g?.clock || ""); if (/half/i.test(c)) return 0.5; if (/OT/i.test(c)) return 0.04; const q = Number((c.match(/(\d)(?:st|nd|rd|th)/i) || [])[1]); if (!q) return 1; const t = c.match(/(\d+):(\d+)/), inQ = t ? Number(t[1]) + Number(t[2]) / 60 : /end/i.test(c) ? 0 : 15; return Math.max(0.01, Math.min(1, ((4 - q) * 15 + inQ) / 60)); };
  // The market line now, from the scoring favorite's side (the frozen line
  // still decides covers); sd 15.5, as the Worker's engine (marginDist there).
  const mktLine = (g) => { const fav = g.favorite || g.home; return Number.isFinite(g.mktSpread) && g.mktFav ? (g.mktFav === fav ? g.mktSpread : -g.mktSpread) : wiLine(g); };
  const marginDist = (g) => { const ln = mktLine(g), fav = g.favorite || g.home, as = Number(g.awayScore), hs = Number(g.homeScore); if (g.status !== "LIVE" || g.awayScore == null || !Number.isFinite(as) || !Number.isFinite(hs)) return { mu: ln, sd: 15.5 }; const f = fracLeft(g), lead = fav === g.home ? hs - as : as - hs; return { mu: lead + ln * f, sd: Math.max(1.5, 15.5 * Math.sqrt(f)) }; };
  // Each result's chance, over the results wiOpts offers (they sum to 1).
  const wiProbs = (g) => { const os = wiOpts(g), { mu, sd } = marginDist(g), L = wiLine(g), P = (x) => ncdf((x - mu) / sd), isInt = Number.isInteger(L) && L > 0;
    const raw = os.map((o) => o.k === "aw" || o.k === "hw" ? (o.k === "hw") === ((g.favorite || g.home) === g.home) ? 1 - P(0) : P(0) : o.k === "dw" ? P(0) : o.k === "fw" ? Math.max(0, P(isInt ? L - 0.5 : L) - P(0)) : o.k === "push" ? P(L + 0.5) - P(L - 0.5) : 1 - P(isInt ? L + 0.5 : L));
    const t = raw.reduce((a, b) => a + b, 0) || 1; return Object.fromEntries(os.map((o, i) => [o.k, raw[i] / t])); };
  const wiProb = (g, k) => wiProbs(g)[k] ?? 0;
  // The result the score shows right now (a live game), for the "now" mark.
  const wiNow = (g) => { if (g.status !== "LIVE" || g.awayScore == null) return null; const fav = g.favorite || g.home, as = Number(g.awayScore), hs = Number(g.homeScore), m = fav === g.home ? hs - as : as - hs, L = wiLine(g); if (!g.favorite) return m > 0 ? (fav === g.home ? "hw" : "aw") : m < 0 ? (fav === g.home ? "aw" : "hw") : null; return m < 0 ? "dw" : m === 0 ? null : m > L ? "fc" : m === L ? "push" : "fw"; };
  // 🧭 Your outlook (Jake, Dec 29): the Worker's short write-up from your
  // seat (where you stand, the games that move your chance most and why),
  // at the bottom of Scores, folded until tapped. Refetched when the board
  // changes (the Worker caches it until a game goes final or kicks off).
  function loadOutlook() {
    const m = me(); if (!m || optedOut().has(m)) return;
    const sig = `${m}|${S.games.filter((g) => g.status === "FINAL").length}|${S.games.filter((g) => g.status === "LIVE").map((g) => g.id).join()}`;
    if (S.olSig === sig && S.ol) return; S.olSig = sig; S.olBusy = true;
    getJ(`${W}/bb/outlook?manager=${encodeURIComponent(m)}&t=${Date.now()}`, 25000).then((j) => { S.olBusy = false; S.ol = j || { none: true, why: "failed" }; tk("bb-outlook", j?.text ? "ok" : j?.why || "failed"); paint(); });
  }
  function outlookHtml() {
    const m = me(); if (!m || optedOut().has(m)) return "";
    const open = !!S.olOpen, body = !open ? "" : S.ol?.text ? `<p class="bbx-ol">${esc(S.ol.text)}</p>` : S.olBusy || !S.ol ? `<p class="bbx-none">Writing your outlook…</p>` : `<p class="bbx-none">${S.ol.why === "no games left" ? "No games left to play." : "Your outlook isn't ready yet. Try again in a minute."}</p>`;
    if (open && S.ol && !S.olBusy) setTimeout(loadOutlook, 0);
    return `${head("ol", "🧭 YOUR OUTLOOK", open)}${body}`;
  }
  // 🏆 Brackets: the bracket standings on their own, from Scores.
  const bracketsHead = () => `<div class="lb-head"><button type="button" class="rules-heading section-heading all-picks-toggle bb-brk-h" data-bbbrk="1"><span class="sec-ic" aria-hidden="true">🏆</span>BRACKETS <span class="all-picks-caret">›</span></button></div>`;
  async function openBrackets() {
    sheet("Bracket standings", `<p class="bbx-none">Loading…</p>`);
    const j = await fetch(`${W}/bb/brackets?manager=${encodeURIComponent(me() || "")}&t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    S.brk = j;
    if (!document.getElementById("bbx-sh")) return;
    if (!j || j.error) return sheet("Bracket standings", `<p class="bbx-none">${esc(j?.error || "Couldn't load.")}</p>`);
    if (!j.locked) return sheet("Bracket standings", `<p class="bbx-none">Everyone's bracket shows once brackets lock at the first playoff kickoff (${esc(fmt(j.locksAt))}).</p>`);
    const br = S.cfg?.titleTicket?.bracket || [], idOf = (t) => br.find((x) => x.team === t)?.id, sc = j.scoring || {};
    const logo = (t, sz, out) => { const id = idOf(t); return id ? lgS(id, sz).replace("<img ", `<img class="${out ? "out" : ""}" `) : ""; };
    const rows = j.rows || [], tied = (r) => rows.filter((x) => x.pts === r.pts).length > 1, place = (r) => 1 + rows.filter((x) => x.pts > r.pts).length;
    // One row per member: their two finalists, the champion's chip in gold,
    // a ⭐ while their path is still perfect (PERFECT once it is done).
    const chip = (t, champ, out) => `<span class="bk-t${champ ? " ch" : ""}${out ? " out" : ""}" title="${esc(t)}${champ ? ", their champion" : ""}${out ? " (out)" : ""}">${logo(t, 16, out)}<u>${esc(shortOf(t))}</u>${out ? `<em class="x" aria-label="out">✕</em>` : ""}</span>`;
    const li = rows.map((r) => { const nm = `<b>${esc(sh(r.manager).toUpperCase())}${r.perfect === "done" ? ` <em class="bk-pf done" title="Perfect bracket">PERFECT</em>` : r.perfect === "alive" ? ` <em class="bk-pf" title="Every path pick right so far: still perfect">⭐</em>` : ""}</b>`;
      return `<li class="${r.manager === me() ? "me" : ""}${r.ticket ? " go" : ""}"${r.ticket ? ` data-bbbk="${esc(r.manager)}" role="button" tabindex="0"` : ""}><i>${tied(r) ? "T" : ""}${place(r)}</i>${nm}${!r.ticket ? `<span class="bk-none">No bracket</span>` : `<span class="bk-fs">${[r.ticket.finalistA, r.ticket.finalistB].sort((a, b) => (b === r.ticket.champion) - (a === r.ticket.champion)).map((t) => chip(t, t === r.ticket.champion, (r.finalistsOut || []).includes(t) || (t === r.ticket.champion && r.champOut))).join("")}</span>`}<span class="bk-n">${r.pts}</span><span class="bk-n dim">${r.max}</span></li>`; }).join("");
    const nPerfect = rows.filter((r) => r.perfect).length;
    sheet("Bracket standings", `<div class="bk-hd"><span>#</span><span>PLAYER</span><span>FINALISTS</span><span>PTS</span><span>MAX</span></div><ol class="bk-st">${li}</ol><p class="bbx-none bk-note">${nPerfect ? `⭐ ${nPerfect === 1 ? "1 bracket is" : `${nPerfect} brackets are`} still perfect (every path pick right so far). ` : "No perfect brackets left. "}Gold is their champion. Finalist ${sc.finalist ?? 5} each, champion ${sc.champion ?? 10}, perfect path ${sc.perfect ?? 20}. MAX is points plus every pick still alive; a red ✕ is a team already out. Tap a row for the full bracket.</p>`);
    wireBrackets();
  }
  // One member's full bracket, read only: a column per round with their
  // winner for each game (green when right, a red ✕ when wrong, plain
  // while open), the champion in gold.
  function openBracketOf(who) {
    const r = S.brk?.rows?.find((x) => x.manager === who); if (!r?.ticket) return;
    const br = S.cfg?.titleTicket?.bracket || [], P = r.path || {};
    // Every game with both its teams, as the bracket is drawn: seeded teams in
    // the first round, byes coming in at the quarters, later rounds filled from
    // this member's own picks. Their pick in each game is marked (green ✓
    // right, red ✕ wrong, plain while open); the other team is muted.
    const seedT = (v) => br.find((y) => y.seed === v) || null, pickT = (k) => (P[k] ? br.find((y) => y.team === P[k].team) || null : null);
    const side = (v) => (typeof v === "number" ? seedT(v) : pickT(v));
    const tile = (k, x) => { if (!x) return `<span class="bkv-t none">–</span>`; const p = P[k], mine = p && p.team === x.team, champ = k === "f" && mine;
      return `<span class="bkv-t${mine ? ` pick ${p.fate}` : " other"}${champ ? " ch" : ""}" title="${esc(x.team)}${mine ? `: their pick, ${p.fate === "hit" ? "right" : p.fate === "miss" ? "wrong" : "still open"}` : ""}">${x.id ? lgS(x.id, 16) : ""}<i>${x.seed}</i><b>${esc(abbr(x))}</b>${mine && p.fate === "hit" ? `<em class="ok">✓</em>` : ""}${mine && p.fate === "miss" ? `<em class="x" aria-label="missed">✕</em>` : ""}</span>`; };
    const game = (k) => `<div class="bkv-g">${SIDES[k].map((v) => tile(k, side(v))).join("")}</div>`;
    const cols = ORDER.map(([h, ks]) => [h, ks]);
    const hits = Object.values(P).filter((x) => x.fate === "hit").length, miss = Object.values(P).filter((x) => x.fate === "miss").length;
    sheet(`${sh(who)}'s bracket`, `<button type="button" class="bkv-back" data-bbbrk="1">‹ All brackets</button>
      <div class="bkv">${cols.map(([h, ks]) => `<div class="bkv-c"><small>${h === "1ST ROUND" ? "1ST RD" : h}</small><div class="bkv-ts">${ks.map(game).join("")}</div></div>`).join("")}</div>
      <p class="bkv-sum">${r.perfect === "done" ? `<em class="bk-pf done">PERFECT</em> ` : r.perfect === "alive" ? "⭐ Still perfect · " : ""}<b>${hits}</b> right · <b>${miss}</b> wrong · ${Object.keys(P).length - hits - miss} open · <b>${r.pts}</b> pts (max ${r.max})</p>
      <p class="bbx-none">Champion <b class="bkv-gold">${esc(shortOf(r.ticket.champion))}</b>${r.champOut ? " (out)" : ""} · finalists ${esc(shortOf(r.ticket.finalistA))} and ${esc(shortOf(r.ticket.finalistB))}.</p>`);
    wireBrackets();
  }
  function wireBrackets() {
    const m = document.getElementById("bbx-sh"); if (!m || m.dataset.bkWired) return;
    m.dataset.bkWired = "1";
    m.addEventListener("click", (e) => {
      const row = e.target.closest("[data-bbbk]"); if (row) { tk("bb-bracket-of", row.dataset.bbbk); return openBracketOf(row.dataset.bbbk); }
      if (e.target.closest(".bkv-back[data-bbbrk]")) { tk("bb-brackets"); return openBrackets(); }
    });
  }
  const wiTk = (id, k) => { const g = S.games.find((x) => x.id === id); return !g ? String(id) : `${shortOf(g.away)} @ ${shortOf(g.home)}: ${k ? wiText(g, k) : "cleared"}`; };
  function openWhatIf(who) {
    if (who) { WI.who = who; WI.open = true; }
    const ap = S.allp;
    if (!ap?.games) return sheet("What If", `<p class="bbx-none">Loading…</p>`);
    const OUT = optedOut(), rows0 = (S.st?.rows || []).filter((r) => !OUT.has(r.manager)), M = rows0.map((r) => r.manager);
    const openAll = S.games.filter((g) => ap.games.includes(g.id) && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID").sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    if (!openAll.length) return sheet("What If", `<p class="bbx-none">No games left to play in a locked window. What If opens up again once the next window locks.</p>`);
    for (const id of Object.keys(WI.sel)) if (!openAll.some((g) => g.id === id)) delete WI.sel[id];
    const focus = M.includes(WI.who) ? WI.who : M.includes(me()) ? me() : M[0];
    // The race these results decide: a prize week (its points, its own
    // tiebreaker) or overall. A week whose games are the only ones left opens
    // on its prize; otherwise overall. (Dec 27: a W1 tie showed 50/50 although
    // the W1 tiebreaker game was already final.)
    const races = [...new Set(openAll.map((g) => g.windowId))].filter((w) => bbPrizeWeeks().includes(w)).sort();
    if (WI.race !== "ALL" && !races.includes(WI.race)) WI.race = races.length === 1 && openAll.every((g) => g.windowId === races[0]) ? races[0] : "ALL";
    const RW = WI.race === "ALL" ? null : WI.race, open = openAll.filter((g) => !RW || g.windowId === RW);
    const rowOf = Object.fromEntries(rows0.map((r) => [r.manager, r]));
    const base = Object.fromEntries(rows0.map((r) => [r.manager, RW ? r.windows?.[RW] || 0 : r.overall]));
    const gain = {}, cfpHit = {}; for (const g of open) { gain[g.id] = {}; cfpHit[g.id] = {}; for (const o of wiOpts(g)) { const r = wiRes(g, o.k); gain[g.id][o.k] = Object.fromEntries(M.map((n) => { const p = ap.picks?.[n]?.[g.id]; return [n, p?.team ? bbPts(r, p) || 0 : 0]; })); cfpHit[g.id][o.k] = M.map((n) => { const p = ap.picks?.[n]?.[g.id]; return g.round && g.round !== "BOWL" && p?.team && outcomeUi(p, r) === "WIN" ? 1 : 0; }); } }
    const totals = (sel) => Object.fromEntries(M.map((n) => [n, base[n] + open.reduce((t, g) => t + (sel[g.id] ? gain[g.id][sel[g.id]][n] : 0), 0)]));
    // Ties, as the league breaks them. A prize week: the closest guess on its
    // tiebreaker game, the real total once that game is final, else its total
    // modeled as the board does (about 52, sd 14; a live game from its score
    // and the time left). Overall: the title game total, then the W3 guess,
    // then playoff picks right (the results set here count). What is still
    // undecided splits. tbShare gives each tied member's share of first.
    const tg = RW ? tbGame(RW) : null, tgFin = tg?.status === "FINAL", tgTot = tgFin ? Number(tg.awayScore) + Number(tg.homeScore) : null;
    const guess = M.map((n) => (RW ? rowOf[n]?.tbGuessW?.[RW] ?? null : null)), off = M.map((n, m) => (tgFin && guess[m] != null ? Math.abs(guess[m] - tgTot) : null));
    const tbMemo = new Map();
    const tbShare = (T, cfp) => {
      if (T.length === 1) return [[T[0], 1]];
      const keep = (L, key) => { const b = Math.max(...L.map(key)); return L.filter((m) => key(m) === b); };
      if (!RW) { let L = T; for (const key of [(m) => -(rowOf[M[m]]?.tbDiff ?? 1e9), (m) => -(rowOf[M[m]]?.tbW?.W3 ?? 1e9), (m) => (rowOf[M[m]]?.correctCfp || 0) + (cfp ? cfp[m] : 0)]) { L = keep(L, key); if (L.length === 1) break; } return L.map((m) => [m, 1 / L.length]); }
      if (!tg || tgFin || T.every((m) => guess[m] == null)) { const L = keep(T, (m) => -(off[m] ?? 1e9)); return L.map((m) => [m, 1 / L.length]); }
      const key = T.join(","); if (tbMemo.has(key)) return tbMemo.get(key);
      const lv = tg.status === "LIVE" && Number.isFinite(Number(tg.awayScore)), t0 = lv ? Number(tg.awayScore) + Number(tg.homeScore) : 0, fl = lv ? fracLeft(tg) : 1, mu = t0 + 52 * fl, sd = Math.max(1, 14 * Math.sqrt(fl));
      const acc = T.map(() => 0); let mass = 0;
      for (let t = t0; t <= t0 + 160; t++) { const p = ncdf((t + 0.5 - mu) / sd) - ncdf((t - 0.5 - mu) / sd); if (p < 1e-7) { if (t > mu) break; continue; } const ds = T.map((m) => (guess[m] == null ? 1e9 : Math.abs(guess[m] - t))), b = Math.min(...ds), n = ds.filter((d) => d === b).length; ds.forEach((d, i) => { if (d === b) acc[i] += p / n; }); mass += p; }
      const out = T.map((m, i) => [m, mass ? acc[i] / mass : 1 / T.length]); tbMemo.set(key, out); return out;
    };
    const cfpOf = (sel) => M.map((n, m) => open.reduce((t, g) => t + (sel[g.id] ? cfpHit[g.id][sel[g.id]][m] : 0), 0));
    // Places: a tie the tiebreaker settles gets its own places; one it can't yet stays T.
    const placeOf = (tot, sel) => { const P = {}, cf = cfpOf(sel), grp = (T, p) => { if (T.length === 1) { P[M[T[0]]] = { p, t: false }; return; } const sh2 = tbShare(T, cf), w1 = sh2.filter((x) => x[1] === 1); if (w1.length === 1) { P[M[w1[0][0]]] = { p, t: false, tb: true }; grp(T.filter((m) => m !== w1[0][0]), p + 1); } else for (const m of T) P[M[m]] = { p, t: true }; };
      const vals = [...new Set(M.map((n) => tot[n]))].sort((a, b) => b - a); let p = 1; for (const v of vals) { const T = M.map((n, m) => (tot[n] === v ? m : -1)).filter((m) => m >= 0); grp(T, p); p += T.length; } return P; };
    const nowP0 = placeOf(base, {}), proj = totals(WI.sel), projP0 = placeOf(proj, WI.sel);
    const nowP = Object.fromEntries(M.map((n) => [n, nowP0[n].p])), projP = Object.fromEntries(M.map((n) => [n, projP0[n].p]));
    // The path: every combination of the games not set, each weighted by its
    // odds (a sample drawn by those odds past 40k, so a phone never stalls).
    // A tie for first is split, as on the board. Flat arrays in the loop.
    const free = open.filter((g) => !WI.sel[g.id]), combos = free.reduce((t, g) => t * wiOpts(g).length, 1), sample = combos > 40000, N = sample ? 30000 : combos;
    const fi = M.indexOf(focus), fixed = M.map((n) => proj[n]);
    const fo = free.map((g) => wiOpts(g)), fg = free.map((g, k) => fo[k].map((o) => M.map((n) => gain[g.id][o.k][n] || 0)));
    const fixedCfp = cfpOf(WI.sel), fh = free.map((g, k) => fo[k].map((o) => cfpHit[g.id][o.k]));
    const fp = free.map((g, k) => { const pr = wiProbs(g); return fo[k].map((o) => pr[o.k] || 0); }), fc = fp.map((ps) => { let c = 0; return ps.map((x) => (c += x)); });
    const sn = free.map((g, k) => fo[k].map(() => 0)), sf = free.map((g, k) => fo[k].map(() => 0)), winP = M.map(() => 0);
    let best = 99, worst = 0, firsts = 0, mass = 0, winIdx = null, winW = -1; const idx = free.map(() => 0), tot = new Array(M.length);
    for (let c = 0; c < N; c++) {
      if (sample) for (let k = 0; k < idx.length; k++) { const r = Math.random() * fc[k][fc[k].length - 1]; let q = 0; while (q < fc[k].length - 1 && r > fc[k][q]) q++; idx[k] = q; }
      let w = 1; if (!sample) for (let k = 0; k < idx.length; k++) w *= fp[k][idx[k]];
      for (let m = 0; m < M.length; m++) tot[m] = fixed[m];
      for (let k = 0; k < idx.length; k++) { const gk = fg[k][idx[k]]; for (let m = 0; m < M.length; m++) tot[m] += gk[m]; }
      let top = -1e9; for (let m = 0; m < M.length; m++) if (tot[m] > top) top = tot[m];
      const T = []; for (let m = 0; m < M.length; m++) if (tot[m] === top) T.push(m);
      let cf = null; if (!RW && T.length > 1) { cf = fixedCfp.slice(); for (let k = 0; k < idx.length; k++) { const h = fh[k][idx[k]]; for (const m of T) cf[m] += h[m]; } }
      const shr = tbShare(T, cf); let mine = 0; for (const [m, x] of shr) { winP[m] += w * x; if (m === fi) mine = x; }
      let pl = 1; for (let m = 0; m < M.length; m++) if (tot[m] > tot[fi]) pl++;
      if (pl === 1 && !mine) pl = 2;
      if (w > 0) { if (pl < best) best = pl; if (pl > worst) worst = pl; }
      const share = w * mine; mass += w; firsts += share;
      for (let k = 0; k < idx.length; k++) { sn[k][idx[k]] += w; sf[k][idx[k]] += share; }
      if (mine === 1 && w > winW) { winW = w; winIdx = idx.slice(); }
      if (!sample) for (let k = 0; k < idx.length; k++) { idx[k]++; if (idx[k] < fo[k].length) break; idx[k] = 0; }
    }
    const wp = Object.fromEntries(M.map((n, m) => [n, mass ? winP[m] / mass : 0]));
    const winSel = winIdx ? Object.fromEntries(free.map((g, k) => [g.id, fo[k][winIdx[k]].k])) : null;
    const stat = Object.fromEntries(free.map((g, k) => [g.id, Object.fromEntries(fo[k].map((o, q) => [o.k, { n: sn[k][q], first: sf[k][q], p: fp[k][q] }]))]));
    const pct = (x) => `${x > 0 && x < 0.01 ? "<1" : Math.round(x * 100)}%`, ord = (p) => `${p}${p % 100 >= 11 && p % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][p % 10] || "th"}`;
    const tips = free.map((g) => { const os = wiOpts(g).filter((o) => o.k !== "push" && stat[g.id][o.k].p >= 0.03).map((o) => ({ k: o.k, rate: stat[g.id][o.k].n ? stat[g.id][o.k].first / stat[g.id][o.k].n : 0 })); if (os.length < 2) return { swing: 0 }; const b = os.reduce((x, y) => (y.rate > x.rate ? y : x)), w = os.reduce((x, y) => (y.rate < x.rate ? y : x)); return { g, b, swing: b.rate - w.rate }; }).filter((t) => t.swing > 0.005).sort((x, y) => y.swing - x.swing).slice(0, 5);
    // The ideal path (Jake, Dec 29): in each game still open, the result
    // that gives the player whose path this is the best chance at first,
    // marked BEST on its button (the same math as Root for below, so they agree); "Set the best path" sets them all.
    const ideal = !firsts ? {} : Object.fromEntries(free.map((g) => { const os = wiOpts(g).filter((o) => o.k !== "push" && stat[g.id][o.k].n > 0 && stat[g.id][o.k].p >= 0.03), rt = (o) => stat[g.id][o.k].first / stat[g.id][o.k].n; if (os.length < 2) return [g.id, null]; const b = os.reduce((x, y) => (rt(y) > rt(x) ? y : x)), w = os.reduce((x, y) => (rt(y) < rt(x) ? y : x)); return [g.id, rt(b) - rt(w) > 0.005 ? b.k : null]; }));
    WI.ideal = ideal;
    const nm = (n) => esc(sh(n)), isMe = focus === me();
    const tgName = tg ? `${esc(shortOf(tg.away))} @ ${esc(shortOf(tg.home))}` : "";
    const tbNote = RW ? (!tg ? `A tie on ${RW} points splits.` : tgFin ? `A tie on ${RW} points goes to the ${RW} tiebreaker: ${tgName} totaled ${tgTot}, closest guess wins.` : `A tie on ${RW} points goes to the ${RW} tiebreaker, ${tgName}'s total (closest guess wins), modeled on that total until it is final.`) : "A tie goes to the title game total, then the W3 guess, then playoff picks right; a tie those can't settle yet splits.";
    const order = M.slice().sort((x, y) => proj[y] - proj[x] || projP[x] - projP[y] || nowP[x] - nowP[y]);
    const tiedAt = (n) => M.some((x) => x !== n && proj[x] === proj[n]);
    // A tied row shows the tiebreaker guess (and how far off once final).
    const tbTag = (n) => { if (!RW || !tiedAt(n)) return ""; const m = M.indexOf(n), v = guess[m]; return `<small class="bbw-tbn${projP0[n].tb ? " win" : ""}">TB ${v ?? "–"}${off[m] != null ? ` · off ${off[m]}` : ""}</small>`; };
    const shownRows = WI.all ? order : order.filter((n, i) => i < 3 || n === focus);
    const stand = shownRows.map((n) => { const mv = nowP[n] - projP[n], d = proj[n] - base[n]; return `<li class="${n === focus ? "me" : ""}" data-wirow="${esc(n)}" role="button" tabindex="0" aria-label="Show ${esc(nm(n))}'s path"><i>${projP0[n].t ? "T" : ""}${projP[n]}</i><b>${nm(n)}${tbTag(n)}</b><s class="bbx-mv ${mv > 0 ? "up" : mv < 0 ? "dn" : ""}">${mv ? `${mv > 0 ? "▲" : "▼"}${Math.abs(mv)}` : ""}</s><span>${proj[n]}${d ? `<small class="bbx-lv ${d > 0 ? "up" : "dn"}">${d > 0 ? "+" : ""}${d}</small>` : ""}</span><em class="bbw-wp">${pct(wp[n])}</em></li>`; }).join("");
    const path = `<div class="bbw-path"><div class="bbx-k">${isMe ? "YOUR" : `${nm(focus).toUpperCase()}'S`} PATH TO ${RW ? `THE ${RW} PRIZE` : "FIRST"}</div><div class="bbw-bw"><span><small>BEST</small><b>${best < 99 ? ord(best) : "–"}</b></span><span><small>WORST</small><b>${worst ? ord(worst) : "–"}</b></span><span><small>CHANCE</small><b>${pct(mass ? firsts / mass : 0)}</b></span></div>
      ${tips.length ? `<div class="bbw-sub">Root for</div><ul class="bbw-root">${tips.map((t) => `<li><b>${esc(wiText(t.g, t.b.k))}</b><small>${esc(t.g.name)}</small><em>${pct(t.b.rate)}</em><button type="button" data-wiset="${esc(t.g.id)}" data-wik="${t.b.k}">Set</button></li>`).join("")}</ul>` : firsts ? "" : `<p class="bbx-none">No remaining results ${RW ? `win ${isMe ? "you" : nm(focus)} the ${RW} prize` : `put ${isMe ? "you" : nm(focus)} first`}${open.some((g) => WI.sel[g.id]) ? " with these choices" : ""}.</p>`}
      ${Object.values(ideal).some(Boolean) ? `<button type="button" class="bbw-try" data-wibest="1">Set the best path</button>` : ""}${winSel && open.some((g) => !WI.sel[g.id]) ? `<button type="button" class="bbw-try" data-witry="1">Show a winning scenario</button>` : ""}
      <p class="bbw-note">${sample ? `${N.toLocaleString()} of ${combos.toLocaleString()} combinations sampled` : `Every combination of the ${free.length} game${free.length === 1 ? "" : "s"} not set, ${combos.toLocaleString()} in all`}, weighted by the odds (the line, and the score for a live game), the same model as the board. ${tbNote} ${RW ? `Only ${RW} points count here.` : "Only games in locked windows count, so this can differ from the board's chance."}</p>
      <label class="bbw-who">Path for <select data-wiwho="1">${M.map((n) => `<option value="${esc(n)}"${n === focus ? " selected" : ""}>${nm(n)}</option>`).join("")}</select></label></div>`;
    const games = open.map((g) => { const k = WI.sel[g.id], mp = ap.picks?.[focus]?.[g.id], live = g.status === "LIVE";
      // Tapping their pick sets the game to it hitting (it was a dead tap, Dec 22).
      const myK = !mp?.team ? "" : !g.favorite ? (mp.team === g.home ? "hw" : "aw") : mp.team === g.favorite ? "fc" : "dw";
      const tag = mp?.team ? `<button type="button" class="bbw-my${k === myK ? " on" : ""}" data-wiset="${esc(g.id)}" data-wik="${myK}" aria-label="Set ${esc(nm(focus))}'s pick to hit">${nm(focus).slice(0, 6)}: ${esc(shortOf(mp.team))} ${mp.mode === "ATS" ? `${mp.team === g.favorite ? "−" : "+"}${wiLine(g)}` : "SU"}${mp.lock ? " 🔒" : ""}${k === myK ? " ✓" : " · set it"}</button>` : "";
      return `<div class="bbw-g${k ? " set" : ""}"><div class="bbw-gh"><b>${lgS(g.awayId, 16)}${esc(shortOf(g.away))} <u>at</u> ${lgS(g.homeId, 16)}${esc(shortOf(g.home))}</b><small>${live ? `LIVE ${g.awayScore}–${g.homeScore}` : esc(fmt(g.kickoff))}</small></div>${tag}<div class="bbw-ob">${wiOpts(g).map((o) => { const pays = (gain[g.id][o.k][focus] || 0) > 0; return `<button type="button" class="${k === o.k ? "on" : ""}${!k && wiNow(g) === o.k ? " now" : ""}${!k && ideal[g.id] === o.k ? " ideal" : ""}${pays ? " pays" : ""}" data-wig="${esc(g.id)}" data-wik="${o.k}">${o.team ? `<b>${esc(o.team)}</b>` : ""}<small>${o.lab}</small>${pays ? `<em class="bbw-pts">+${gain[g.id][o.k][focus]}</em>` : ""}${!k && ideal[g.id] === o.k ? `<i class="bbw-best">BEST</i>` : ""}</button>`; }).join("")}</div></div>`; }).join("");
    const set = open.filter((g) => WI.sel[g.id]).length; WI.winSel = winSel;
    const keep = document.querySelector("#bbx-sh .bbw-top") ? document.querySelector("#bbx-sh .bbx-shb")?.scrollTop || 0 : 0;
    // A tie at the top that a final tiebreaker settles, said in one line.
    const topT = M.filter((n) => proj[n] === proj[order[0]]), tieWin = topT.length > 1 && projP0[order[0]].tb ? order[0] : null;
    const tieLine = !tieWin ? "" : `<p class="bbw-tie">Tied at ${proj[tieWin]}: <b>${nm(tieWin)}</b> wins the ${RW ? `${RW} tiebreaker (total ${tgTot})` : "tiebreaker"}.</p>`;
    // The future (Jake, Dec 31): your chance to win it all if your picks in
    // a later week all hit and/or your bracket comes in. The Worker plays
    // the rest of the contest with that forced (/bb/whatif-future).
    const futW = (S.cfg?.windows || []).filter((w) => S.games.some((g) => g.windowId === w.id && g.status !== "FINAL" && g.status !== "VOID")).map((w) => w.id), F0 = WI.fut || (WI.fut = { w: [], bk: false });
    const futOn = F0.w.length || F0.bk, fr = WI.futRes, pc0 = (x) => (x == null ? "–" : `${x > 0 && x < 1 ? "<1" : Math.round(x)}%`);
    const futHtml = isMe && futW.length ? `<div class="bbw-fut"><div class="bbx-k">THE FUTURE · IF YOU GET IT RIGHT</div><div class="bbw-futc">${futW.map((w) => `<button type="button" class="${F0.w.includes(w) ? "on" : ""}" data-wifut="${w}">Perfect ${w}</button>`).join("")}<button type="button" class="${F0.bk ? "on" : ""}" data-wifut="bk">My bracket hits</button></div>${!futOn ? `<p class="bbw-note">Pick a week or your bracket to see your chance to win it all if it all goes your way.</p>` : !fr || fr.busy ? `<p class="bbw-note">Playing it out…</p>` : `<div class="bbw-futr"><span><small>WIN IT ALL</small><b>${pc0(fr.base)} <i>→</i> ${pc0(fr.chance)}</b></span><span><small>TOP 3</small><b>${pc0(fr.baseTop3)} <i>→</i> ${pc0(fr.top3)}</b></span></div><p class="bbw-note">Now, then with ${[...F0.w.map((w) => `every ${w} pick hitting`), F0.bk ? "your bracket coming in" : ""].filter(Boolean).join(" and ")}; everyone else as the board plays it.</p>`}</div>` : "";
    const scope = races.length ? `<div class="pr-scope bbw-scope" role="tablist">${[...races, "ALL"].map((w) => `<button type="button" role="tab" class="${w === WI.race ? "on" : ""}" aria-selected="${w === WI.race}" data-wirace="${w}">${w === "ALL" ? "OVERALL" : `${w} PRIZE`}</button>`).join("")}</div>` : "";
    const m = sheet("What If", `${scope}<div class="bbw-top"><div class="bbx-k bbw-sk"><span>${RW ? `${RW} POINTS` : "STANDINGS"} ${set ? `IF SO · ${set} SET` : "NOW"}</span><span>PTS</span><span>1ST</span></div><ol class="bbx-st bbw-st">${stand}</ol>${tieLine}${M.length > shownRows.length || WI.all ? `<button type="button" class="bbw-more" data-wiall="1">${WI.all ? "Top 3 only" : `Everyone (${M.length})`}</button>` : ""}</div>
      <div class="bbx-k bbw-gk"><span>PICK THE RESULTS</span><small>${set}/${open.length} set</small>${set ? `<button type="button" class="bbw-clear" data-wiclear="1">Clear</button>` : ""}</div><p class="bbw-hint">Tap a result for any game to see the standings move.${Object.values(ideal).some(Boolean) ? ` <b class="bbw-bestk">BEST</b> is the result that helps ${isMe ? "you" : nm(focus)} most.` : ""}</p>${games}${path}${futHtml}`);
    const bd = m.querySelector(".bbx-shb"); if (bd && keep) bd.scrollTop = keep;
    if (!m.dataset.wiWired) { m.dataset.wiWired = "1"; m.addEventListener("click", (e) => {
      if (!m.querySelector(".bbw-st")) return;
      const b = e.target.closest("[data-wig]"); if (b) { WI.sel[b.dataset.wig] = WI.sel[b.dataset.wig] === b.dataset.wik ? undefined : b.dataset.wik; if (!WI.sel[b.dataset.wig]) delete WI.sel[b.dataset.wig]; tk("bb-whatif-set", wiTk(b.dataset.wig, WI.sel[b.dataset.wig])); return openWhatIf(); }
      const st = e.target.closest("[data-wiset]"); if (st) { WI.sel[st.dataset.wiset] = st.dataset.wik; tk("bb-whatif-root", wiTk(st.dataset.wiset, st.dataset.wik)); return openWhatIf(); }
      // A standings row shows that member's path (Dec 19: rows looked tappable and did nothing).
      const wr = e.target.closest("[data-wirow]"); if (wr) { if (WI.who !== wr.dataset.wirow) { WI.who = wr.dataset.wirow; tk("bb-whatif-who", WI.who); openWhatIf(); } return; }
      const fu = e.target.closest("[data-wifut]"); if (fu) { const F = WI.fut || (WI.fut = { w: [], bk: false }), k = fu.dataset.wifut; if (k === "bk") F.bk = !F.bk; else F.w = F.w.includes(k) ? F.w.filter((x) => x !== k) : [...F.w, k].sort(); tk("bb-whatif-future", `${F.w.join("+") || "-"}${F.bk ? " bracket" : ""}`); WI.futRes = null; if (F.w.length || F.bk) { WI.futRes = { busy: true }; const tok = typeof loadAuth === "function" && loadAuth()?.manager === me() ? loadAuth().token : undefined; fetch(`${W}/bb/whatif-future`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: me(), token: tok, windows: F.w, bracket: F.bk }) }).then((r) => r.json()).catch(() => null).then((j) => { WI.futRes = j && !j.error ? j : { busy: false, chance: null }; if (document.querySelector("#bbx-sh .bbw-st")) openWhatIf(); }); } return openWhatIf(); }
      if (e.target.closest("[data-wibest]")) { for (const [id, kk] of Object.entries(WI.ideal || {})) if (kk) WI.sel[id] = kk; tk("bb-whatif-best", WI.who || me()); return openWhatIf(); }
      if (e.target.closest("[data-witry]")) { Object.assign(WI.sel, WI.winSel || {}); tk("bb-whatif-try", WI.who || me()); return openWhatIf(); }
      const rc = e.target.closest("[data-wirace]"); if (rc) { if (WI.race !== rc.dataset.wirace) { WI.race = rc.dataset.wirace; tk("bb-whatif-race", WI.race); openWhatIf(); } return; }
      if (e.target.closest("[data-wiclear]")) { tk("bb-whatif-clear", Object.keys(WI.sel).length); WI.sel = {}; return openWhatIf(); }
      if (e.target.closest("[data-wiall]")) { WI.all = !WI.all; tk("bb-whatif-all", WI.all ? "open" : "close"); return openWhatIf(); }
    }); m.addEventListener("change", (e) => { const s = e.target.closest("[data-wiwho]"); if (s) { WI.who = s.value; tk("bb-whatif-who", s.value); openWhatIf(); } }); }
  }
  // The Path to win window: title bar, win chance meter, standings that
  // reorder as points land, and the DOS terminal the steps type into.
  function prShell(name, M, pts, p0, scope) {
    const me = esc(sh(name)).toUpperCase(), token = ++prToken;
    const m = document.createElement("div"); m.className = "pr-screen"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", `Path to win for ${sh(name)}`);
    m.innerHTML = `<div class="pr-win"><div class="pr-bar"><span class="pr-grip" aria-hidden="true"></span><span class="pr-bar-t">PATH TO WIN <i>·</i> ${me}</span><button type="button" class="pr-skip">SKIP</button><button type="button" class="pr-close" aria-label="Close">✕</button></div>
      ${scope ? `<div class="pr-scope" role="tablist">${[...bbPrizeWeeks(), "ALL"].map((w) => `<button type="button" role="tab" class="${w === scope ? "on" : ""}" aria-selected="${w === scope}" data-prscope="${w}">${w === "ALL" ? "OVERALL" : `${w} PRIZE`}</button>`).join("")}</div>` : ""}
      <div class="pr-meter"><span class="pr-meter-l">WIN CHANCE</span><span class="pr-meter-bar"><i></i></span><b class="pr-meter-v">--</b></div>
      <div class="pr-stand"><div class="pr-stand-h"><span>#</span><span>${scope && scope !== "ALL" ? `${scope} ` : ""}STANDINGS</span>${M.length > 5 ? `<button type="button" class="pr-more" aria-expanded="false">ALL ▾</button>` : ""}<span>PTS</span></div><ol class="pr-board"></ol></div>
      <div class="pr-term"><div class="pr-lines"></div><span class="pr-cursor">█</span></div></div>`;
    document.body.appendChild(m);
    const board = m.querySelector(".pr-board"), lines = m.querySelector(".pr-lines"), term = m.querySelector(".pr-term"), ROW = 24; let SHOW = Math.min(5, M.length), fast = false;
    const rowsEl = Object.fromEntries(M.map((n) => { const li = document.createElement("li"); li.className = `pr-row${n === name ? " me" : ""}`; li.innerHTML = `<span class="pr-rk"></span><span class="pr-nm">${esc(sh(n).toUpperCase())}</span><span class="pr-gain"></span><span class="pr-pt"></span>`; board.appendChild(li); return [n, li]; }));
    const pad = (v) => (typeof pts2 === "function" ? pts2(v) : String(v));
    const paint = (gains = {}) => { const order = [...M].sort((a, b) => pts[b] - pts[a] || (a === name ? -1 : b === name ? 1 : 0)), at = order.indexOf(name), shown = at < SHOW ? order.slice(0, SHOW) : [...order.slice(0, SHOW - 1), name]; board.style.height = `${SHOW * ROW}px`;
      order.forEach((n) => { const li = rowsEl[n], rank = 1 + order.findIndex((x) => pts[x] === pts[n]), tied = order.filter((x) => pts[x] === pts[n]).length > 1; li.querySelector(".pr-rk").textContent = `${tied ? "T" : ""}${rank}`; li.querySelector(".pr-pt").textContent = pad(pts[n]); li.querySelector(".pr-gain").textContent = gains[n] ? `${gains[n] > 0 ? "+" : ""}${gains[n]}` : ""; li.classList.remove("gained"); if (gains[n] > 0) { void li.offsetWidth; li.classList.add("gained"); } const slot = shown.indexOf(n); li.classList.toggle("off", slot < 0); li.style.transform = `translateY(${(slot < 0 ? SHOW : slot) * ROW}px)`; }); };
    paint();
    const bar = m.querySelector(".pr-meter-bar i"), val = m.querySelector(".pr-meter-v"), pctT = (v) => (v >= 0.995 ? "99%+" : v > 0 && v < 0.01 ? "<1%" : `${Math.round(v * 100)}%`);
    const meter = (v, done) => { bar.style.width = `${Math.max(2, Math.min(100, v * 100)).toFixed(1)}%`; m.querySelector(".pr-meter").classList.toggle("won", !!done); val.textContent = done ? "1ST" : pctT(v); };
    meter(p0);
    m.querySelector(".pr-more")?.addEventListener("click", (e) => { const o = SHOW < M.length; SHOW = o ? M.length : Math.min(5, M.length); m.classList.toggle("all", o); e.currentTarget.textContent = o ? "TOP 5 ▴" : "ALL ▾"; paint(); });
    const alive = () => token === prToken && document.body.contains(m), wait = (ms) => new Promise((r) => setTimeout(r, fast ? 0 : ms));
    const line = (html, cls = "") => { const d = document.createElement("div"); d.className = `pr-line ${cls}`; d.innerHTML = html; lines.appendChild(d); if (!fast) term.scrollTop = term.scrollHeight; return d; };
    const runT0 = Date.now(), close = (how) => { tk("bb-path-close", `${name}|${how === "x" ? "x" : "swipe"}|${Math.round((Date.now() - runT0) / 1000)}|${m.classList.contains("ended") ? "end" : "mid"}|${scope || ""}`); prToken++; m.classList.add("out"); setTimeout(() => m.remove(), 220); };
    m.querySelector(".pr-close").addEventListener("click", () => close("x"));
    m.querySelector(".pr-skip").addEventListener("click", (e) => { fast = true; tk("bb-path-skip", `${name}|${scope || ""}`); e.currentTarget.remove(); });
    // Drag down to close, same as the season run; a short drag springs back.
    if (typeof pullToClose === "function") { const win = m.querySelector(".pr-win"); pullToClose(win, win, () => close("swipe"), 110); }
    const logo = (id) => (typeof logoUrl === "function" ? `<img class="pr-logo" src="${logoUrl(id)}" alt="" onerror="this.style.visibility='hidden'" />` : "");
    m.querySelectorAll("[data-prscope]").forEach((b) => b.addEventListener("click", () => { const sc = b.dataset.prscope; if (sc === scope) return; tk("bb-path-scope", `${name}|${sc}`); bbPathRun(name, false, sc); }));
    return { m, line, meter, paint, alive, wait, lines, term, logo, me, fast: () => fast };
  }
  let prToken = 0;
  // Path to win, as all season (the whole contest in bbFullRun; this is the
  // fallback and Ask the Chief's): the most likely way
  // this member finishes first once every game in a locked window is
  // played, run game by game in the DOS window: standings move, the win
  // chance climbs, the games they need light up.
  // The weeks with their own prize (W1, W2): each has its own path to win.
  const bbPrizeWeeks = () => Object.keys(S.cfg?.payouts?.windows || { W1: 1, W2: 1 });
  // The prize week being played (locked, games left), or null.
  // The latest prize week that is over (every game final) while the next
  // has not started scoring: its winner on points, then that week's
  // tiebreaker (closest guess), and the prize. The board and the ticker
  // both show it (Dec 27: W1 ended and nothing said so).
  const bbWeekFinal = (rows0 = S.st?.rows || []) => {
    if (bbLiveWeek()) return null; const out = optedOut(), rows = rows0.filter((r) => !out.has(r.manager));
    const w = [...bbPrizeWeeks()].reverse().find((x) => { const wg = S.games.filter((g) => g.windowId === x && g.home && g.away); return wg.length && wg.every((g) => g.status === "FINAL" || g.status === "VOID"); });
    if (!w || !rows.length) return null;
    const wp = (r) => r.windows?.[w] || 0, best = Math.max(...rows.map(wp)), tied = rows.filter((r) => wp(r) === best), off = (r) => r.tbW?.[w] ?? 1e9, bo = Math.min(...tied.map(off)), win = tied.filter((r) => off(r) === bo);
    const rest = rows.filter((r) => !win.includes(r)).sort((a, b) => wp(b) - wp(a)), next = rest.length ? rest.filter((r) => wp(r) === wp(rest[0])) : [];
    const prize = S.cfg?.payouts?.windows?.[w] || 0;
    return { w, win, best, byTb: tied.length > 1 && win.length === 1, next, nextPts: next.length ? wp(next[0]) : null, prize, each: win.length > 1 ? Math.floor(prize / win.length) : prize, wp, rows };
  };
  // The week the leaderboard is on: the one you tapped on the scoreboard,
  // else the locked week still being played, else the week open now (W2
  // once W1 is over; it said WK1 and W1 records after W1 ended).
  const bbBoardWeek = () => S.scoreWin || (S.cfg?.windows || []).find((x) => winLocked(x.id) && S.games.some((g) => g.windowId === x.id && g.status !== "FINAL" && g.status !== "VOID"))?.id || activeWin() || "W1";
  const bbLiveWeek = () => bbPrizeWeeks().find((w) => winLocked(w) && S.games.some((g) => g.windowId === w && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID")) || null;
  // Every member's chance (0-100) at that week's prize: the same numbers on
  // the leaderboard and the ticker, worked out once per score change.
  // For Ask the Chief: the prize week being played and everyone's chance at it.
  window.bbWeekChanceAll = () => { const w = bbLiveWeek(), c = w ? bbWeekChances(w) : null; return c ? { week: w, chances: c } : null; };
  function bbWeekChances(w) {
    if (!w || !S.allp?.games) return null;
    const key = `${w}|${S.st?.computedAt || ""}|${S.games.filter((g) => g.windowId === w).map((g) => `${g.status}${g.awayScore}-${g.homeScore}${g.clock || ""}`).join(",")}`;
    if (S.wkCh?.key === key) return S.wkCh.map;
    const OUT = optedOut(), map = {};
    for (const r of (S.st?.rows || []).filter((x) => !OUT.has(x.manager))) { let p = null; try { p = bbPathRun(r.manager, "p", w)?.p ?? null; } catch {} map[r.manager] = p == null ? null : p * 100; }
    S.wkCh = { key, map }; return map;
  }
  function bbPathRun(name, calcOnly, scope) {
    const ap = S.allp; if (!ap?.games) return calcOnly ? null : openWhatIf(name);
    if (!calcOnly) document.querySelector(".pr-screen")?.remove();
    const OUT = optedOut(), rows0 = (S.st?.rows || []).filter((r) => !OUT.has(r.manager)), M = rows0.map((r) => r.manager);
    if (!M.includes(name)) return null;
    // Opens on the prize week being played (locked, games left), else the whole contest.
    const notDone = (w) => S.games.some((g) => g.windowId === w && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID");
    if (!calcOnly && !scope) scope = bbPrizeWeeks().find((w) => winLocked(w) && notDone(w)) || "ALL";
    const wk = scope && scope !== "ALL" ? scope : null;
    if (wk && (!winLocked(wk) || !notDone(wk))) {
      if (calcOnly) return null;
      const pts0 = Object.fromEntries(rows0.map((r) => [r.manager, r.windows?.[wk] || 0])), { line, m } = prShell(name, M, pts0, 0, scope);
      m.querySelector(".pr-skip")?.remove(); m.querySelector(".pr-meter")?.remove(); m.querySelector(".pr-cursor")?.remove(); if (!winLocked(wk)) m.querySelector(".pr-stand")?.remove();
      const L = S.games.filter((g) => g.windowId === wk && g.status !== "VOID" && g.kickoff).map((g) => g.kickoff).sort()[0], top = Math.max(...Object.values(pts0)), who = M.filter((n) => pts0[n] === top);
      line(!winLocked(wk) ? `${esc(wk)} picks stay hidden until ${esc(wk)} locks at its first kickoff${L ? ` (${esc(fmt(L))})` : ""}. Its path opens then.` : `${esc(wk)} is final: ${who.map((n) => esc(sh(n))).join(" and ")} on top with ${top}${who.length > 1 ? ` (the ${esc(wk)} tiebreaker decides it)` : ""}.`, "dim");
      tk("bb-path-run", `${name}||${wk}|${!winLocked(wk) ? "hidden" : "final"}`); return null;
    }
    // The whole contest (the Worker's engine: windows still hidden, the
    // bracket, the rounds to come) when it has a path on file.
    const FP = rows0.find((r) => r.manager === name)?.path;
    if (!calcOnly && scope === "ALL" && FP !== undefined) return bbFullRun(name, M, Object.fromEntries(rows0.map((r) => [r.manager, r.overall])), FP);
    const open = S.games.filter((g) => (!wk || g.windowId === wk) && ap.games.includes(g.id) && g.home && g.away && g.status !== "FINAL" && g.status !== "VOID").sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
    // A prize week counts only that week's points (its own tiebreaker settles a tie).
    const pts = Object.fromEntries(rows0.map((r) => [r.manager, wk ? r.windows?.[wk] || 0 : r.overall]));
    const fo = open.map((g) => wiOpts(g).filter((o) => o.k !== "push")), fpr = open.map((g, k) => fo[k].map((o) => wiProb(g, o.k))), fs = fpr.map((ps) => ps.reduce((a, b) => a + b, 0));
    const fg = open.map((g, k) => fo[k].map((o) => { const r = wiRes(g, o.k); return M.map((n) => { const p = ap.picks?.[n]?.[g.id]; return p?.team ? bbPts(r, p) || 0 : 0; }); }));
    const fi = M.indexOf(name), base = M.map((n) => pts[n]);
    const pick = (k) => { let u = Math.random() * fs[k]; for (let q = 0; q < fpr[k].length; q++) { u -= fpr[k][q]; if (u <= 0) return q; } return fpr[k].length - 1; };
    const combos = fo.reduce((t, o) => t * o.length, 1), exact = combos <= 60000;
    // Chance of first with some games fixed, by odds (every combination,
    // weighted, when there are few enough; a sample by odds past that), and
    // the likeliest outright winning path (a tie only when no outright win).
    const sim = (fixed, N) => { let first = 0, mass = 0, best = null, bestL = -Infinity; const tot = new Array(M.length), idx = open.map((_, k) => (fixed.has(k) ? fixed.get(k) : 0)), free = open.map((_, k) => k).filter((k) => !fixed.has(k));
      const runs = exact ? free.reduce((t, k) => t * fo[k].length, 1) : N;
      for (let c = 0; c < runs; c++) {
        if (!exact) for (const k of free) idx[k] = pick(k);
        let L = 0; for (let k = 0; k < open.length; k++) L += Math.log(fpr[k][idx[k]] / fs[k]);
        const w = exact ? Math.exp(L) : 1; mass += w;
        for (let m = 0; m < M.length; m++) tot[m] = base[m]; for (let k = 0; k < open.length; k++) { const gk = fg[k][idx[k]]; for (let m = 0; m < M.length; m++) tot[m] += gk[m]; }
        let pl = 1, ties = 1; for (let m = 0; m < M.length; m++) { if (tot[m] > tot[fi]) pl++; else if (m !== fi && tot[m] === tot[fi]) ties++; }
        if (pl === 1) { first += w / ties; const L2 = L - (ties > 1 ? 50 : 0); if (L2 > bestL) { bestL = L2; best = idx.slice(); } }
        if (exact) for (const k of free) { idx[k]++; if (idx[k] < fo[k].length) break; idx[k] = 0; }
      }
      return { p: mass ? first / mass : 0, best }; };
    const start = sim(new Map(), 20000), path = start.best;
    if (calcOnly === "p") return { p: start.p }; // just the chance (the leaderboard and the ticker)
    // The games they need. A game is free only if every result in it, in any
    // combination with the other free games, still leaves them first (alone,
    // when the path has them alone). Greedy: the games that matter least go
    // free first; the rest are needed.
    const totAt = (sel) => M.map((_, m) => base[m] + open.reduce((t, _g, j) => t + fg[j][sel[j]][m], 0));
    const t0 = path ? totAt(path) : null, outright = path ? t0.every((v, m) => m === fi || v < t0[fi]) : false;
    const holds = (t) => t.every((v, m) => m === fi || (outright ? v < t[fi] : v <= t[fi]));
    const need = path ? open.map(() => true) : [];
    if (path) {
      const spread = (k) => Math.max(...fo[k].map((_, q) => Math.abs(fg[k][q][fi] - fg[k][path[k]][fi]) + Math.max(...M.map((_, m) => m === fi ? 0 : Math.abs(fg[k][q][m] - fg[k][path[k]][m])))));
      const order = open.map((_, k) => k).sort((x, y) => spread(x) - spread(y));
      const freeSet = [];
      for (const k of order) {
        const tryS = [...freeSet, k], n = tryS.reduce((t, j) => t * fo[j].length, 1); if (n > 20000) continue;
        const sel = path.slice(), ix = tryS.map(() => 0); let ok = true;
        for (let c = 0; c < n && ok; c++) { tryS.forEach((j, i) => { sel[j] = ix[i]; }); if (!holds(totAt(sel))) ok = false; for (let i = 0; i < ix.length; i++) { ix[i]++; if (ix[i] < fo[tryS[i]].length) break; ix[i] = 0; } }
        if (ok) { freeSet.push(k); need[k] = false; }
      }
    }
    if (calcOnly) return { M, open: open.map((g) => g.id), keys: path ? path.map((q, k) => fo[k][q].k) : null, need, p: start.p, base: Object.fromEntries(M.map((n, m) => [n, base[m]])), exact, outright };
    const { m, line, meter, paint, alive, wait, lines, term, logo, me, fast: isFast } = prShell(name, M, pts, start.p, scope); let fast = false; m.querySelector(".pr-skip").addEventListener("click", () => { fast = true; });
    tk("bb-path-run", `${name}|${Math.round((start.p || 0) * 100)}|${scope || ""}|${path ? "" : "nopath"}`);
    (async () => {
      const cmd = line("", "cmd"), txt = `C:\\> PATH ${me}`; for (let k = 1; k <= txt.length && !fast; k++) { if (!alive()) return; cmd.textContent = txt.slice(0, k); await wait(28); } cmd.textContent = txt;
      const dots = line("SIMULATING", "dim"); for (let k = 0; k < 6 && alive() && !fast; k++) { dots.textContent = `SIMULATING${".".repeat(1 + (k % 3))}`; await wait(220); }
      if (!alive()) return;
      if (!path) { dots.textContent = "SIMULATING..."; line(wk ? `No path left: ${esc(sh(name))} can't win ${esc(wk)} after the games left in it.` : `No path left: ${esc(sh(name))} can't finish first after the games left in locked windows.`, "bad"); m.querySelector(".pr-skip")?.remove(); return; }
      dots.textContent = `SIMULATING ${open.length} GAME${open.length === 1 ? "" : "S"}...`;
      const queue = open.map((g) => line(`<span class="pr-gc"><span class="pr-gl">${logo(g.awayId)}${logo(g.homeId)}</span><span class="pr-gt">${esc(shortOf(g.away))} @ ${esc(shortOf(g.home))}</span><span class="pr-gp"></span></span>`, "g queued"));
      await wait(400); const fixed = new Map();
      for (let k = 0; k < open.length; k++) {
        if (!alive()) return;
        const g = open[k], q = path[k], o = fo[k][q], gains = {}; M.forEach((n, mi) => { if (fg[k][q][mi]) gains[n] = fg[k][q][mi]; });
        const mine = gains[name] || 0;
        queue[k].className = `pr-line g ${need[k] ? "need" : "free"}${fast ? "" : " typing"}`;
        queue[k].innerHTML = `<span class="pr-gc"><span class="pr-gl">${logo(g.awayId)}${logo(g.homeId)}</span><span class="pr-gt">${esc(wiText(g, o.k))}${g.status === "LIVE" ? ` <em class="pr-live">LIVE ${g.awayScore}–${g.homeScore}</em>` : ""}</span><span class="pr-gp${mine > 0 ? " up" : mine < 0 ? " dn" : ""}">${mine > 0 ? `+${mine}` : mine < 0 ? mine : need[k] ? "NEEDED" : ""}</span></span>`;
        if (!fast) { term.scrollTop = Math.max(0, queue[k].offsetTop - term.clientHeight + queue[k].offsetHeight + 60); await wait(450); queue[k].classList.remove("typing"); }
        for (const n in gains) pts[n] += gains[n];
        fixed.set(k, q); const last = k === open.length - 1;
        meter(last ? 1 : sim(fixed, 2500).p, last); paint(fast ? {} : gains);
        await wait(need[k] ? 320 : 160);
      }
      if (!alive()) return;
      m.querySelector(".pr-skip")?.remove(); m.querySelector(".pr-cursor")?.remove();
      const top = Math.max(...Object.values(pts)), tied = M.filter((n) => pts[n] === top).length > 1, free = need.filter((x) => !x).length, oneIn = start.p > 0 ? Math.max(2, Math.round(1 / start.p)) : null;
      const foot = document.createElement("div"); foot.className = "pr-end";
      foot.innerHTML = `${free ? `<div class="pc-free">${free === 1 ? "The other game" : `The other ${free} games`} can go either way.</div>` : ""}${tied ? `<div class="pc-tie">Tied at ${top}: ${wk ? `the ${esc(wk)} tiebreaker guess` : "the tiebreak"} decides it.</div>` : ""}<div class="pc-win">${me} ${tied ? (wk ? `TIES FOR ${esc(wk)}` : "TIES FOR 1ST") : wk ? `WINS ${esc(wk)}` : "IN 1ST"}</div><div class="pc-free">After the ${open.length} game${open.length === 1 ? "" : "s"} left in ${[...new Set(open.map((g) => g.windowId))].join(" and ")}.</div><div class="pc-foot"><span>${oneIn ? (oneIn > 10000 ? "Rarer than 1 in 10,000" : `About 1 in ${oneIn.toLocaleString()}`) : ""}</span><span class="pc-btns"><button type="button" class="pc-replay">↻ Replay</button></span></div>`;
      foot.querySelector(".pc-replay").addEventListener("click", () => { tk("bb-path-replay", `${name}|${scope || ""}`); bbPathRun(name, false, scope); });
      // The finish, as all season: everything but the games they need folds
      // away and the window closes up around the tight final path.
      const folding = [m.querySelector(".pr-meter"), m.querySelector(".pr-stand"), ...lines.querySelectorAll(".pr-line.g.free, .pr-line.cmd, .pr-line.dim")].filter(Boolean);
      if (!fast && !matchMedia("(prefers-reduced-motion: reduce)").matches) { folding.forEach((el) => { el.style.transition = "opacity .35s ease, max-height .45s ease"; el.style.overflow = "hidden"; el.style.maxHeight = `${el.offsetHeight}px`; }); await wait(30); folding.forEach((el) => { el.style.opacity = "0"; el.style.maxHeight = "0px"; }); await wait(480); }
      if (!alive()) return;
      folding.forEach((el) => el.remove());
      lines.appendChild(foot); m.classList.add("ended"); term.scrollTop = 0;
    })();
  }
  // Forecast for a window whose picks aren't public or made yet: one kind of
  // pick on every game left (spread picks, underdogs or favorites), how many
  // must hit for T or more points, and the chance by the market odds; the
  // best odds first, then underdogs. Their own picks already made count when
  // it's their own path.
  function bbPlan(name, w, T) {
    const own = name === me() ? S.entry?.picks || {} : {}, lockW = (S.cfg?.lockWindows || ["W1", "W2"]).includes(w);
    const gs = S.games.filter((g) => g.windowId === w && g.status !== "VOID" && g.status !== "FINAL");
    if (!gs.length || T == null) return null;
    const pr = (g) => { const mu = g.home && g.away ? mktLine(g) : 3, L = g.home && g.away ? wiLine(g) : 3; const pf = 1 - ncdf(-mu / 15.5), pa = Math.max(1 - ncdf((L - mu) / 15.5), ncdf((L - mu) / 15.5)); return { F: pf, D: 1 - pf, A: pa }; };
    // Points if it hits / misses, before the round's multiplier; the lock's
    // +3 / −3 is flat (see lockPts).
    const PTS = { F: [1, 0], D: [3, 0], A: [2, 0], L: [2, 0] };
    const lockPts = (x) => (x.k === "L" ? [2 * x.m + 3, -3] : [PTS[x.k][0] * x.m, PTS[x.k][1] * x.m]);
    const fixed = [], free = [];
    let lockUsed = false;
    for (const g of gs) { const p = own[g.id], m = mult(g), q = pr(g); if (p?.team) { const k = p.lock ? "L" : p.mode === "ATS" ? "A" : p.team === g.favorite ? "F" : "D"; if (p.lock) lockUsed = true; fixed.push({ k, m, p: k === "L" ? q.A : q[k] }); } else free.push({ g, m, q }); }
    // Chance of T or more from a list of picks: the points distribution, pick by pick.
    const chance = (list) => { let d = new Map([[0, 1]]); for (const x of list) { const [h, l] = lockPts(x), n = new Map(); for (const [v, pv] of d) { n.set(v + h, (n.get(v + h) || 0) + pv * x.p); n.set(v + l, (n.get(v + l) || 0) + pv * (1 - x.p)); } d = n; } let t = 0; for (const [v, pv] of d) if (v >= T) t += pv; return t; };
    // One kind of pick on every game left (spread picks may carry the lock):
    // how many must hit to reach T (the biggest multipliers first), and the
    // chance of getting there by the odds.
    const recipe = (k) => {
      const lock = k === "A" && lockW && !lockUsed && free.length > 0;
      const list = [...fixed, ...free.map((f, i) => ({ k: lock && i === 0 ? "L" : k, m: f.m, p: f.q[k] }))];
      // Their own picks so far count at what they're likely to score.
      const ownPts = fixed.reduce((t, x) => { const [h, l] = lockPts(x); return t + h * x.p + l * (1 - x.p); }, 0);
      const mine = list.slice(fixed.length).map(lockPts).sort((a, b) => b[0] - a[0]);
      let got = Math.round(ownPts) + mine.reduce((t, x) => t + x[1], 0), hit = 0;
      for (const [h, l] of mine) { if (got >= T) break; got += h - l; hit++; }
      return { k, lock, hit: got >= T ? hit : null, of: free.length, p: chance(list) };
    };
    const R0 = free.length ? ["A", "D", "F"].map(recipe).filter((r) => r.hit != null) : [];
    const pct = (p) => `${Math.max(1, Math.round(p * 100))}%`;
    if (!R0.length) return free.length ? null : { own: fixed.length, lines: [{ t: "All picks in", p: pct(chance(fixed)) }] };
    R0.sort((a, b) => b.p - a.p);
    // "Underdogs on all 6: 4 must hit", "Spread on both + lock: both must cover".
    const say = (r) => { const n = r.of, on = n === 1 ? "the last game" : n === 2 ? "both" : `all ${n}`, h = r.hit === n ? (n === 1 ? "it" : n === 2 ? "both" : "all") : r.hit;
      return r.k === "A" ? `Spread on ${on}${r.lock ? " + lock" : ""}: ${h} must cover` : r.k === "D" ? `Underdogs on ${on}: ${h} must hit` : `Favorites on ${on}: ${h} must win`; };
    // The best odds, then underdogs (or the next best when underdogs are best).
    const alt = R0.find((r) => r !== R0[0] && r.k === "D") || R0[1];
    return { own: fixed.length, lines: [{ t: say(R0[0]), p: pct(R0[0].p) }, ...(alt ? [{ t: `or ${say(alt).charAt(0).toLowerCase()}${say(alt).slice(1)}`, p: pct(alt.p) }] : [])] };
  }
  // Path to win for all of Bowl Blitz, from the Worker's simulations: the
  // games left whose picks are public, each window's points from picks still
  // hidden, and the bracket round by round, in time order. Needed steps light
  // up; the rest is how the rest of one winning run went.
  function bbFullRun(name, M, pts, FP, scope = "ALL") {
    const ap = S.allp || {}, sh0 = prShell(name, M, pts, FP?.p || 0, scope), { m, line, meter, paint, alive, wait, lines, term, logo, me: ME } = sh0, fast = sh0.fast;
    const nm = esc(sh(name)), BR = S.cfg?.titleTicket?.bracket || [], tid = (t) => BR.find((x) => x.team === t)?.id, RD = { q: "QUARTERFINAL", s: "SEMIFINAL", f: "TITLE GAME" };
    const brP = S.brk?.rows ? Promise.resolve(S.brk) : fetch(`${W}/bb/brackets?manager=${encodeURIComponent(me() || "")}&t=${Date.now()}`).then((r) => r.json()).then((j) => (j?.rows ? (S.brk = j) : null)).catch(() => null);
    tk("bb-path-run", `${name}|${Math.round((FP?.p || 0) * 100)}|ALL|${FP?.steps?.length ? "" : "nopath"}`);
    (async () => {
      const cmd = line("", "cmd"), txt = `C:\\> PATH ${ME}`; for (let k = 1; k <= txt.length && !fast(); k++) { if (!alive()) return; cmd.textContent = txt.slice(0, k); await wait(28); } cmd.textContent = txt;
      const dots = line("SIMULATING", "dim"); for (let k = 0; k < 6 && alive() && !fast(); k++) { dots.textContent = `SIMULATING${".".repeat(1 + (k % 3))}`; await wait(220); }
      if (!alive()) return;
      if (!FP?.steps?.length) { dots.textContent = "SIMULATING..."; line(FP === null ? `No path found: ${nm} didn't finish first in any of 3,000 runs of everything left.` : `Nothing left to play.`, "bad"); m.querySelector(".pr-skip")?.remove(); return; }
      dots.textContent = "SIMULATING THE REST OF BOWL BLITZ...";
      const myBk = (await brP)?.rows?.find((r) => r.manager === name)?.path || {};
      const G = (id) => S.games.find((g) => g.id === id);
      const steps = FP.steps.filter((st) => st.t !== "game" || G(st.id));
      const row = (l, t, r, rc = "") => `<span class="pr-gc"><span class="pr-gl">${l}</span><span class="pr-gt">${t}</span><span class="pr-gp${rc}">${r}</span></span>`;
      const queue = steps.map((st) => { const g = st.t === "game" ? G(st.id) : null; return line(st.t === "game" ? row(`${logo(g.awayId)}${logo(g.homeId)}`, `${esc(shortOf(g.away))} @ ${esc(shortOf(g.home))}`, "") : st.t === "win" ? row(`<span class="pr-wk">${esc(st.w)}</span>`, `${esc(st.w)} PICKS`, "") : row("", `CFP ${RD[st.k[0]]}`, ""), "g queued"); });
      await wait(400);
      for (let k = 0; k < steps.length; k++) {
        if (!alive()) return;
        const st = steps[k], gains = {}; let html;
        if (st.t === "game") {
          const g = G(st.id), r = wiRes(g, st.v); M.forEach((n) => { const p = ap.picks?.[n]?.[g.id]; const v = p?.team ? bbPts(r, p) || 0 : 0; if (v) gains[n] = v; });
          const mine = gains[name] || 0;
          html = row(`${logo(g.awayId)}${logo(g.homeId)}`, `${esc(wiText(g, st.v))}${g.status === "LIVE" ? ` <em class="pr-live">LIVE ${g.awayScore}–${g.homeScore}</em>` : ""}`, mine ? `${mine > 0 ? "+" : ""}${mine}` : st.need ? "NEEDED" : "", mine < 0 ? " dn" : mine > 0 ? " up" : "");
        } else if (st.t === "win") {
          M.forEach((n) => { if (st.pts?.[n]) gains[n] = st.pts[n]; });
          // A needed window gets the forecast: which picks, and how many must hit.
          const pl = st.need ? bbPlan(name, st.w, st.min) : null, pick = pl ? `${pl.own ? `<span class="pr-plan">With ${name === me() ? "your" : `${esc(sh(name))}'s`} ${pl.own} pick${pl.own === 1 ? "" : "s"} so far, on the rest:</span>` : ""}${pl.lines.map((x, i) => `<span class="pr-plan pr-pl${i ? "" : " best"}"><span>${esc(x.t)}</span><b>${esc(x.p)}</b></span>`).join("")}` : "";
          html = row(`<span class="pr-wk">${esc(st.w)}</span>`, st.need ? `${nm} needs ${st.min}+ from ${esc(st.w)} picks <small class="pr-gm">(usual ${st.typ})</small>` : `${esc(st.w)} picks <small class="pr-gm">(usual ${st.typ})</small>`, `+${st.v || 0}`, st.v ? " up" : " zero") + pick;
        } else {
          const hit = myBk[st.k]?.team === st.v;
          html = row(logo(tid(st.v)), `${esc(shortOf(st.v))} wins the ${RD[st.k[0]].toLowerCase()}`, hit ? "✓ BRACKET" : st.need ? "NEEDED" : "", hit ? " up" : "");
        }
        queue[k].className = `pr-line g ${st.need ? "need" : "free"}${fast() ? "" : " typing"}`; queue[k].innerHTML = html;
        if (!fast()) { term.scrollTop = Math.max(0, queue[k].offsetTop - term.clientHeight + queue[k].offsetHeight + 60); await wait(450); queue[k].classList.remove("typing"); }
        for (const n in gains) pts[n] += gains[n];
        meter(k === steps.length - 1 ? 1 : st.pw, k === steps.length - 1); paint(fast() ? {} : gains);
        await wait(st.need ? 320 : 160);
      }
      if (!alive()) return;
      // The bracket pays out at the end: finalists, champion, a perfect bracket.
      const bg = {}; M.forEach((n) => { if (FP.bracket?.[n]) bg[n] = FP.bracket[n]; });
      if (bg[name]) { line(row("🏆", `${nm}'s bracket`, `+${bg[name]}`, " up"), "g need"); }
      if (Object.keys(bg).length) { M.forEach((n) => { pts[n] = FP.final?.[n] ?? pts[n] + (bg[n] || 0); }); paint(fast() ? {} : bg); await wait(400); }
      if (!alive()) return;
      m.querySelector(".pr-skip")?.remove(); m.querySelector(".pr-cursor")?.remove();
      const top = Math.max(...Object.values(pts)), tied = M.filter((n) => pts[n] === top).length > 1, free = steps.filter((x) => !x.need).length, oneIn = FP.p > 0 ? Math.max(2, Math.round(1 / FP.p)) : null;
      const ws = [...new Set(steps.map((x) => x.w || G(x.id)?.windowId).filter(Boolean))].sort();
      const foot = document.createElement("div"); foot.className = "pr-end";
      foot.innerHTML = `${free ? `<div class="pc-free">${free === 1 ? "The other result" : `The other ${free} results`} can go either way.</div>` : ""}${tied ? `<div class="pc-tie">Tied at ${top}: the tiebreak decides it.</div>` : ""}<div class="pc-win">${ME} ${tied ? "TIES FOR 1ST" : "IN 1ST"}</div><div class="pc-free">After everything left: ${ws.join(", ")} and the bracket.</div><div class="pc-foot"><span>${oneIn ? (oneIn > 10000 ? "Rarer than 1 in 10,000" : `About 1 in ${oneIn.toLocaleString()}`) : ""}</span><span class="pc-btns"><button type="button" class="pc-replay">↻ Replay</button></span></div>`;
      foot.querySelector(".pc-replay").addEventListener("click", () => { tk("bb-path-replay", `${name}|${scope || ""}`); bbPathRun(name, false, scope); });
      const folding = [m.querySelector(".pr-meter"), m.querySelector(".pr-stand"), ...lines.querySelectorAll(".pr-line.g.free, .pr-line.cmd, .pr-line.dim")].filter(Boolean);
      if (!fast() && !matchMedia("(prefers-reduced-motion: reduce)").matches) { folding.forEach((el) => { el.style.transition = "opacity .35s ease, max-height .45s ease"; el.style.overflow = "hidden"; el.style.maxHeight = `${el.offsetHeight}px`; }); await wait(30); folding.forEach((el) => { el.style.opacity = "0"; el.style.maxHeight = "0px"; }); await wait(480); }
      if (!alive()) return;
      folding.forEach((el) => el.remove());
      lines.appendChild(foot); m.classList.add("ended"); term.scrollTop = 0;
    })();
  }
  // Ask the Chief opens a Bowl Blitz path here.
  window.bbOpenPath = (who, scope) => bbPathRun(who, false, /^(W\d|ALL)$/.test(scope || "") ? scope : undefined);
  // A prize week's path for the Chief: the member's chance at that week's
  // prize and, game by game, the result their likeliest winning path needs
  // (must: no other result keeps them first). The same numbers as W1 WIN%.
  window.bbWeekPath = (who, w) => {
    try {
      w = w || bbLiveWeek(); if (!w) return null;
      const r = bbPathRun(who, true, w); if (!r) return null;
      const mine = S.allp?.picks?.[who] || {};
      const steps = (r.open || []).map((id, k) => { const g = S.games.find((x) => x.id === id) || {}, p = mine[id]; return { game: `${g.away} at ${g.home} (${g.name})`, result: r.keys ? wiText(g, r.keys[k]) : "", must: !!r.need?.[k], theirPick: p?.team ? `${p.team} ${p.mode === "ATS" ? `${p.team === g.favorite ? "-" : "+"}${wiLine(g)} ATS` : "to win"}${p.lock ? " (lock)" : ""}` : "no pick" }; });
      return { week: w, chance: Math.round((r.p || 0) * 1000) / 10, pointsSoFar: r.base?.[who] ?? null, leaderPoints: Math.max(...Object.values(r.base || { x: 0 })), gamesLeft: steps.length, path: r.keys ? steps : "no winning path left this week", outright: !!r.outright };
    } catch { return null; }
  };
  window.bbPathCalc = (who) => bbPathRun(who, true);
  // Head to head, as all season: two members side by side on every public pick.
  const H2 = { a: null, b: null, wk: "ALL" };
  function openH2H(a, b) {
    const ap = S.allp, OUT = optedOut(), M = (S.st?.rows || []).filter((r) => !OUT.has(r.manager)).map((r) => r.manager);
    if (!ap?.games) return sheet("Head to Head", `<p class="bbx-none">Loading…</p>`);
    // As VS ME: them on the left, you on the right (cyan).
    H2.b = b || H2.b || (M.includes(me()) ? me() : M[0]); H2.a = a || (H2.a && H2.a !== H2.b ? H2.a : M.find((n) => n !== H2.b));
    // A week filter (Jake, Dec 31): ALL or one week; a week whose picks are
    // still hidden (not kicked off) can't be picked yet.
    const pubAll = S.games.filter((g) => ap.games.includes(g.id) && g.home && g.away), wks = (S.cfg?.windows || []).map((w) => w.id), has = (w) => pubAll.some((g) => g.windowId === w);
    if (H2.wk !== "ALL" && !has(H2.wk)) H2.wk = "ALL";
    const gs = pubAll.filter((g) => H2.wk === "ALL" || g.windowId === H2.wk).sort((x, y) => Date.parse(x.kickoff) - Date.parse(y.kickoff));
    const wkBar = `<div class="pr-scope bbw-scope h2-wk" role="tablist">${["ALL", ...wks].map((w) => `<button type="button" role="tab" class="${H2.wk === w ? "on" : ""}" aria-selected="${H2.wk === w}" data-h2wk="${w}"${w !== "ALL" && !has(w) ? ' disabled title="Picks show once this week kicks off"' : ""}>${w === "ALL" ? "ALL" : w}</button>`).join("")}</div>`;
    const ln = (g) => wiLine(g), short = (t) => esc(shortOf(t)), tid = (g, t) => (t === g.away ? g.awayId : g.homeId);
    let tA = 0, tB = 0, diff = 0;
    const rowsH = gs.map((g) => { const pa = ap.picks?.[H2.a]?.[g.id], pb = ap.picks?.[H2.b]?.[g.id], fin = g.status === "FINAL", live = g.status === "LIVE";
      const same = pa?.team && pb?.team && pa.team === pb.team && pa.mode === pb.mode && !!pa.lock === !!pb.lock, cmp = same ? "same" : pa?.team && pb?.team && pa.team === pb.team ? "sdiff" : "diff"; if (cmp !== "same") diff++;
      const pts = (p) => (p?.team && fin ? bbPts(g, p) || 0 : null); const va = pts(pa), vb = pts(pb); if (va != null) tA += va; if (vb != null) tB += vb;
      const stake = (p, v) => !p?.team ? `<b class="pts none">0</b>` : v != null ? `<b class="pts ${v > 0 ? "up" : v < 0 ? "dn" : "zero"}">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</b>` : bbStake(g, p);
      const side = (p, v, cls) => !p?.team ? `<span class="h2-s ${cls} none"><span class="h2-stake">${stake(p, v)}</span><span class="h2-tm"><b>NO PICK</b></span></span>` : `<span class="h2-s ${cls}"><span class="h2-stake">${stake(p, v)}</span><span class="h2-tm">${lgS(tid(g, p.team), 22)}<span><b>${short(p.team)}</b><small>${p.mode === "ATS" ? `${p.team === g.favorite ? "−" : "+"}${ln(g)}` : "TO WIN"}${p.lock ? " · 🔒" : ""}</small></span></span></span>`;
      const sc = live || fin ? `${g.awayScore}–${g.homeScore}` : "";
      return `<div class="h2-row ${cmp}${live ? " live" : ""}${fin ? " final" : ""}" data-bbsg2="${esc(g.id)}">${side(pa, va, H2.a === me() ? "you" : "them")}<span class="h2-g">${live ? `<b class="live">LIVE ${sc}</b>` : fin ? `<b>FINAL ${sc}</b>` : `<b>${esc(kShort(g.kickoff))}</b>`}<small class="h2-mu">${esc(g.awayAbbr || shortOf(g.away))} @ ${esc(g.homeAbbr || shortOf(g.home))}</small></span>${side(pb, vb, H2.b === me() ? "you" : "them")}</div>`; }).join("");
    const sel = (k) => `<select data-h2="${k}">${M.map((n) => `<option value="${esc(n)}"${H2[k] === n ? " selected" : ""}>${esc(sh(n)).toUpperCase()}</option>`).join("")}</select>`;
    const m = sheet("Head to Head", `<div class="bbw-h2p">${sel("a")}<i>vs</i>${sel("b")}</div>${wkBar}<div class="h2-sum"><span class="h2-sum-n"><small>${esc(sh(H2.a)).toUpperCase()}</small><b class="${tA > tB ? "ahead" : ""}">${tA}</b></span><span class="h2-sum-k">${H2.wk === "ALL" ? "PICK POINTS SO FAR" : `${esc(H2.wk)} PICK POINTS`}</span><span class="h2-sum-n${H2.b === me() ? " you" : ""}"><small>${esc(sh(H2.b)).toUpperCase()}</small><b class="${tB > tA ? "ahead" : ""}">${tB}</b></span><span class="h2-sum-d">${diff} game${diff === 1 ? "" : "s"} where they differ · public picks only</span></div>${rowsH || `<p class="bbx-none">Picks show once a window locks.</p>`}`);
    if (!m.dataset.h2Wired) { m.dataset.h2Wired = "1"; m.addEventListener("click", (e) => { const w = e.target.closest("[data-h2wk]"); if (w && !w.disabled && m.querySelector(".bbw-h2p")) { H2.wk = w.dataset.h2wk; tk("bb-h2h-week", H2.wk); openH2H(H2.a, H2.b); } }); m.addEventListener("change", (e) => { const s = e.target.closest("[data-h2]"); if (s && m.querySelector(".bbw-h2p")) { H2[s.dataset.h2] = s.value; tk("bb-h2h", `${H2.a} vs ${H2.b}`); openH2H(H2.a, H2.b); } }); }
  }


  // Tap = saved, as all season: each change goes to the Worker at once.
  // Usage for Live (Jake's admin tool): every Bowl Blitz tap and save, "bb-*".
  const tk = (k, d) => { try { if (typeof track === "function") track(k, { event: true, d: d == null ? undefined : String(d).slice(0, 60) }); } catch {} };
  async function save(changes, extra = {}) {
    const before = { ...(S.entry?.picks || {}) };
    const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
    try {
      const r = await fetch(`${W}/bb/picks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: m, token: tok, picks: changes, ...extra }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Couldn't save");
      if (j.entry) { S.entry = j.entry; S.tbs = { ...(j.entry.tbs || {}) }; S.tbDraft = null; } if (j.entry?.picks) { S.draft = { ...j.entry.picks }; }
      else for (const [id, p] of Object.entries(changes)) { if (p) S.draft[id] = { ...p, at: Date.now() }; }
      S.msg = "";
      // What each save did, against what was saved before: a new pick, a
      // changed side, the lock on, the lock off, a cleared pick. Taking the
      // lock off logged "made a pick" and re-picking the locked game logged
      // "set a lock" again (Dec 25: Nissan's six locks in a minute).
      if (extra.tiebreaker != null) tk("bb-tiebreaker"); else for (const [id, p] of Object.entries(changes)) {
        const o = before[id], nm = S.games.find((g) => g.id === id)?.name || id;
        const side = (x) => x?.team ? `${x.team}|${x.mode}` : "";
        const k = !p?.team ? (o?.team ? "bb-pick-clear" : "") : !o?.team ? (p.lock ? "bb-lock" : "bb-pick") : side(o) !== side(p) ? "bb-repick" : !!p.lock !== !!o.lock ? (p.lock ? "bb-lock" : "bb-unlock") : "";
        if (k) tk(k, `${nm}${p?.team ? ` · ${p.team} ${p.mode}` : ""}`);
      }
    } catch (err) { S.msg = String(err.message || "Couldn't save"); S.draft = { ...(S.entry.picks || {}) }; tk("bb-save-error", S.msg); }
    paint();
  }
  document.addEventListener("toggle", (e) => { if (e.target?.classList?.contains("bbx-ap")) S.apOpen = e.target.open; }, true);
  document.addEventListener("click", async (e) => {
    const t = e.target;
    // A TB cell in All Picks (Jan 1: Nissan tapped "+3", nothing happened):
    // the tiebreaker results under the leaderboard, opened, for that week;
    // another week's cell opens its tiebreaker game.
    const tbg = t.closest("#bbx [data-bbtbgo]"); if (tbg) { const w = tbg.dataset.bbtbgo; tk("bb-tb-go", w); if (w === bbBoardWeek()) { S.tbOpen = true; paint(); requestAnimationFrame(() => document.querySelector("#bbx .bbtb")?.scrollIntoView({ behavior: "smooth", block: "center" })); return; } const g = tbGame(w); if (g) return openGameTap(g.id); return; }
    if (t.closest("#bbx [data-bbtbx]")) { S.tbOpen = !S.tbOpen; tk("bb-tb-results", S.tbOpen ? "open" : "close"); return paint(); }
    const aso = t.closest("#bbx [data-bbapsort]"); if (aso) { const k = aso.dataset.bbapsort, cur = S.apSort || { k: "pts", d: -1 }; S.apSort = cur.k === k ? { k, d: -cur.d } : { k, d: -1 }; tk("bb-ap-sort", `${k} ${S.apSort.d}`); return paint(); }
    const pso = t.closest("#bbx [data-bbpsort]"); if (pso) { const k = pso.dataset.bbpsort === "place" ? "pts" : pso.dataset.bbpsort, cur = S.potSort || { k: "pts", d: -1 }; S.potSort = cur.k === k ? { k, d: -cur.d } : { k, d: -1 }; tk("bb-pot-sort", `${k} ${S.potSort.d}`); if (typeof renderPayouts === "function") renderPayouts(); return; }
    // # is the same sort as PTS (place is points order), so a tap on it flips
    // the list (Dec 29 rage tap: # sorted into the same order, nothing moved).
    const so = t.closest("#bbx [data-bbsort]"); if (so) { const k = so.dataset.bbsort === "place" ? "pts" : so.dataset.bbsort, cur = S.lbSort || { k: "pts", d: -1 }; S.lbSort = cur.k === k ? { k, d: -cur.d } : { k, d: -1 }; tk("bb-lb-sort", `${k} ${S.lbSort.d === -1 ? "down" : "up"}`); return paint(); }
    const fo = t.closest("#bbx [data-bbfold]"); if (fo) { const k = fo.dataset.bbfold; if (k === "lb") S.lbOpen = S.lbOpen === false; else if (k === "ap") S.apOpen = !S.apOpen; else if (k === "pot") S.potOpen = !S.potOpen; else if (k === "ol") { S.olOpen = !S.olOpen; if (S.olOpen) loadOutlook(); } const isOpen = k === "lb" ? S.lbOpen !== false : k === "ap" ? S.apOpen : S.potOpen; tk(`bb-fold-${k}`, `${isOpen ? "open" : "close"}${k === "ap" ? ` ${S.scoreWin || ""}`.trimEnd() : ""}`); return paint(); }
    if (t.closest("[data-bbplay]")) return open();
    if (t.closest("#bbx [data-bbbrk]")) { tk("bb-brackets"); return openBrackets(); }
    const tbt = t.closest("#bbx .scorebug [data-bbtb]"); if (tbt) { tk("bb-info", tbt.dataset.bbtb.slice(0, 40)); return toast(tbt.dataset.bbtb); }
    const lkt = t.closest("#bbx .scorebug [data-bblk]"); if (lkt) { tk("bb-lock-tap", ""); return toast(lkt.dataset.bblk); }
    const gt = t.closest("#bbx [data-bbgame]"); if (gt) { tk("bb-game", gt.dataset.bbgame); return openGameTap(gt.dataset.bbgame); }
    const wr = t.closest("#bbx [data-bbwho]"); if (wr) { tk(wr.classList.contains("bbx-vsb") ? "bb-vs" : "bb-player", wr.dataset.bbwho); return openPlayer(wr.dataset.bbwho); }
    if (t.closest("#bbx [data-bbwhatif]")) { tk("bb-whatif", me() || ""); return openWhatIf(); }
    // The whole opted-out row answers, not only its tag (Dec 27: a tap on the "–" did nothing).
    { const o = t.closest("#bbx [data-bbout]"); if (o) { tk("bb-out-tag", o.dataset.bbout); return toast(`${o.dataset.bbout} opted out: not playing Bowl Blitz this season, so no picks or points`); } }
    if (t.closest("#bbx [data-bbh2h]")) { const r = openH2H(); tk("bb-h2h-open", H2.a && H2.b ? `${H2.a} vs ${H2.b}` : ""); return r; }
    if (!t.closest("#bbx")) return;
    const info = t.closest("#bbx [data-bbinfo]"); if (info && !t.closest("input:not([disabled]), button:not([disabled])")) { tk("bb-info", info.dataset.bbinfo.slice(0, 40)); return toast(info.dataset.bbinfo); }
    if (t.closest("[data-bbx]")) return close();
    const tab = t.closest("[data-bbtab]");
    if (tab && S.inline && tab.dataset.bbtab === "standings") { if (S.where === "scores") { const r = document.querySelector("#bbx .bbx-st li.me") || document.querySelector("#bbx .bbx-st, #bbx-spot, #bbx"); r?.scrollIntoView({ behavior: "smooth", block: r.matches?.("li") ? "center" : "start" }); tk("bb-standings-jump"); return; } try { showScoreboard(); } catch {} return; }
    if (tab) { tk(`bb-tab-${tab.dataset.bbtab}`); S.tab = tab.dataset.bbtab; S.msg = ""; if (S.tab === "standings") { paint(); S.st = await fetch(`${W}/bb/standings?t=${Date.now()}`).then((r) => r.json()).catch(() => null); } return paint(); }
    const sw = t.closest("#bbx [data-bbswin]"); if (sw) { S.scoreWin = sw.dataset.bbswin; tk("bb-score-window", S.scoreWin); return paint(); }
    const w = t.closest("[data-bbwin]"); if (w) { S.win = w.dataset.bbwin; tk(w.dataset.soon ? "bb-preview" : "bb-window", S.win); return paint(); }
    const o = t.closest("#bbx .game-card[data-bbid] .pick-mini-btn") || t.closest("[data-bbg]");
    if (o && o.matches(".pick-mini-btn")) { if (o.disabled) return; o.dataset.bbg = o.closest("[data-bbid]").dataset.bbid; o.dataset.t = o.dataset.team; o.dataset.m = o.dataset.mode; }
    if (o) { const id = o.dataset.bbg, cur = S.draft[id]; const same = cur && cur.team === o.dataset.t && cur.mode === o.dataset.m; S.draft[id] = same ? null : { team: o.dataset.t, mode: o.dataset.m, ...(cur?.lock && o.dataset.m === "ATS" ? { lock: true } : {}) }; if (!S.draft[id]) delete S.draft[id]; S.msg = ""; paint(); return save({ [id]: S.draft[id] || null }); }
    if (t.closest("#bbx [data-bbzoom]")) { tk("bb-zoom-out"); S.bkZoom = null; return applyZoom(); }
    // A team's logo, name or record on a pick card opens the game's info, as
    // on the season's cards (the season's handler only covers its own list,
    // so here those taps did nothing: Dec 24, three dead taps from Nissan).
    const tmT = t.closest("#bbx .game-card[data-bbid] .hz-tm, #bbx .game-card[data-bbid] .tm-id"); if (tmT && !t.closest("button")) { const id = tmT.closest(".game-card").dataset.bbid, g = S.games.find((x) => String(x.id) === id); if (g?.espnId && g.home && g.away && typeof openInsights === "function") { tk("bb-info", id); return openInfo(id); } }
    const ttl = t.closest("#bbx .game-card[data-bbid] .bbm-t"); if (ttl) { const id = ttl.closest(".game-card").dataset.bbid, g = S.games.find((x) => String(x.id) === id); if (g?.espnId && g.home && g.away && typeof openInsights === "function") { tk("bb-info", id); return openInfo(id); } }
    const inf = t.closest("[data-bbinfo]"); if (inf) { e.stopPropagation(); tk(inf.closest(".bbf") ? "bb-bracket-info" : "bb-info", inf.dataset.bbinfo); return openInfo(inf.dataset.bbinfo); }
    const late = t.closest("[data-bblate]"); if (late) { const id = late.dataset.bblate, p = S.draft[id], g = S.games.find((x) => x.id === id); if (!p || !g) return; if (!confirm(`Lock ${p.team} ${p.team === g.favorite ? "−" : "+"}${Number.isFinite(g.frozenSpread) ? g.frozenSpread : g.spread}? It can't be undone or moved.`)) return; tk("bb-late-lock", id); p.lock = true; paint(); return save({ [id]: { team: p.team, mode: p.mode, lock: true } }); }
    const lk = t.closest("[data-bblock]"); if (lk) { const id = lk.dataset.bblock, p = S.draft[id]; if (!p) return; p.lock = !p.lock; paint(); return save({ [id]: p }); }
    if (t.closest("[data-bbbowls]")) { S.bowlsOpen = true; S.bowls = null; S.bowlPick = [...(S.cfg?.bowls || [])]; paint(); const j = await fetch(`${W}/bb/bowls?t=${Date.now()}`).then((r) => r.json()).catch(() => null); S.bowls = j?.bowls || []; S.bowlPick = (j?.chosen || S.bowlPick).map(String); return paint(); }
    if (t.closest("[data-bbbowlsx]")) { S.bowlsOpen = false; return paint(); }
    const bw = t.closest("[data-bbbowl]"); if (bw) { const id = bw.dataset.bbbowl; S.bowlPick = S.bowlPick.includes(id) ? S.bowlPick.filter((x) => x !== id) : [...S.bowlPick, id]; return paint(); }
    if (t.closest("[data-bbbowlsave]")) {
      const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
      try { const r = await fetch(`${W}/bb/bowls`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: m, token: tok, ids: S.bowlPick }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Couldn't save"); S.msg = `✓ ${S.bowlPick.length} bowls saved`; } catch (err) { S.msg = String(err.message); }
      S.bowlsOpen = false; await load(); return paint();
    }
    if (t.closest("[data-bbqsend]")) {
      const text = String(document.querySelector("#bbx [data-bbq]")?.value || "").trim(); if (!text) return;
      const mm = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === mm ? loadAuth().token : undefined;
      try { const r = await fetch(`${W}/bb/question`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manager: mm, token: tok, text }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Couldn't send"); S.qDraft = ""; S.qMsg = "✓ Sent. Jake will get back to you."; tk("bb-question"); }
      catch (err) { S.qDraft = text; S.qMsg = String(err.message || "Couldn't send"); }
      return paint();
    }
    if (t.closest("#bbx [data-bbpassdone]")) return passDone();
    if (t.closest("[data-bbtbsave]")) { const v = S.tbDraft ?? S.tbs?.[S.win]; if (v != null) return save({}, { tiebreaker: v, tbWindow: S.win }); return; }
    if (t.closest("[data-bbnext]")) { const nn = Object.values(bkPath()).filter(Boolean).length; if (S.bkStage < 3 && nn < 11) { S.bkStage++; paint(); scrollTo({ top: 0, behavior: "smooth" }); } else { S.bkSteps = false; paint(); scrollTo({ top: 0, behavior: "smooth" }); } return; }
    if (t.closest("[data-bbfull]")) { S.bkFull = !S.bkFull; S.bkReveal = false; return paint(); }
    const sp = t.closest("[data-bbsteps]"); if (sp) { tk(sp.dataset.bbsteps === "1" ? "bb-round-by-round" : "bb-full-bracket"); S.bkSteps = sp.dataset.bbsteps === "1"; if (S.bkSteps) S.bkStage = Math.max(0, [["g1", "g2", "g3", "g4"], ["q1", "q2", "q3", "q4"], ["s1", "s2"], ["f"]].findIndex((ks) => ks.some((k) => !bkPath()[k]))); paint(); return scrollTo({ top: 0 }); }
    if (t.closest("[data-bbedit]")) { S.bkEditing = true; S.bkStage = 0; paint(); return scrollTo({ top: 0 }); }
    const go = t.closest("[data-bbgo]"); if (go) { if (Date.now() >= Date.parse(S.cfg?.titleTicket?.locksAt || 0)) return; S.bkEditing = true; S.bkStage = Number(go.dataset.bbgo); paint(); return scrollTo({ top: 0 }); }
    if (t.closest("[data-bbconfirm]")) { tk("bb-bracket-confirm"); await saveTicket(true); if (!S.msg) { S.bkReveal = false; S.tab = "picks"; S.msg = "✓ Bracket confirmed"; } return paint(); }
    const stg = t.closest("[data-bbstage]"); if (stg) { if (stg.dataset.bbstep && Date.now() < Date.parse(S.cfg?.titleTicket?.locksAt || 0)) { S.bkSteps = true; S.bkEditing = true; } S.bkStage = Number(stg.dataset.bbstage); paint(); return scrollTo({ top: 0, behavior: "smooth" }); }
    const bk = t.closest("[data-bbk]");
    if (bk) {
      S.bkEditing = true;
      const P = bkPath(), k = bk.dataset.bbk, team = bk.dataset.t; tk("bb-bracket-pick", `${k}`);
      // A new winner here clears anything later that came from the old one.
      const old = P[k]; P[k] = old === team ? undefined : team; if (!P[k]) delete P[k];
      for (let n = NEXT[k]; n; n = NEXT[n]) if (P[n] && P[n] === old) delete P[n]; else break;
      S.ticket = { ...(S.ticket || {}), finalistA: P.s1 || null, finalistB: P.s2 || null, champion: P.f || null, path: { ...P } };
      saveTicket(false);
      // Round done: slide on to the next (after a beat, so the pick shows).
      const RK = [["g1", "g2", "g3", "g4"], ["q1", "q2", "q3", "q4"], ["s1", "s2"], ["f"]], st0 = S.bkStage ?? 0;
      paint();
      return;
    }
    const hf = t.closest("[data-bbhalf]"); if (hf) { const k = hf.dataset.bbhalf === "A" ? "finalistA" : "finalistB"; if (S.ticket.champion === S.ticket[k]) S.ticket.champion = null; S.ticket[k] = hf.dataset.t; return paint(); }
    const ch = t.closest("[data-bbchamp]"); if (ch) { S.ticket.champion = ch.dataset.bbchamp; return paint(); }
    const sv = t.closest("[data-bbsave]");
    if (sv) {
      const m = me(), tok = typeof loadAuth === "function" && loadAuth()?.manager === m ? loadAuth().token : undefined;
      const isT = sv.dataset.bbsave === "ticket";
      const prev = S.entry.picks || {}, changes = {};
      if (!isT) { for (const g of S.games) { if (started(g)) continue; const a = prev[g.id] || null, b = S.draft[g.id] || null; if (JSON.stringify(a && { team: a.team, mode: a.mode, lock: !!a.lock }) !== JSON.stringify(b && { team: b.team, mode: b.mode, lock: !!b.lock })) changes[g.id] = b; } }
      const body = isT ? { manager: m, token: tok, ticket: S.ticket } : { manager: m, token: tok, picks: changes, ...(S.tb != null ? { tiebreaker: S.tb } : {}) };
      sv.disabled = true;
      try {
        const r = await fetch(`${W}/bb/${isT ? "ticket" : "picks"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Couldn't save");
        if (j.entry) { S.entry = j.entry; } else { S.entry = { ...S.entry, ...(isT ? { ticket: S.ticket } : { picks: { ...S.draft } }) }; }
        S.msg = j.preview ? "Saved on this phone (preview: nothing is sent)." : "✓ Saved";
      } catch (err) { S.msg = String(err.message || "Couldn't save"); }
      return paint();
    }
  });
  document.addEventListener("input", (e) => { if (e.target.matches?.("[data-bbtb]")) { const v = parseInt(e.target.value, 10); S.tbDraft = Number.isFinite(v) ? v : null; const b = e.target.parentElement?.querySelector(".tiebreaker-save"); if (b) { const same = S.tbDraft != null && S.tbDraft === S.tbs?.[S.win]; b.classList.toggle("saved", same); b.textContent = same ? "✓ SAVED" : "SAVE"; } } });
  document.addEventListener("change", (e) => { if (e.target.matches?.("[data-bbtb]") && S.tbDraft != null) save({}, { tiebreaker: S.tbDraft, tbWindow: S.win }); });

  // On Picks (this build only): the card at the top opens the game.
  // Only Jake while it is being built; everyone else keeps the interest card.
  if (!window.BLITZ_MODE && me() !== "Jake") return;
  if (!window.BLITZ_MODE) window.bbPlayCard = () => `<div class="bb-int-k">POSTSEASON PICK'EM</div><h3 class="bb-int-h">🏈 Bowl Blitz</h3><button type="button" class="bbx-play" data-bbplay="1">PLAY BOWL BLITZ ▸</button>`;
  if (!window.BLITZ_MODE) try { window.renderBbInterest?.(); } catch {}
  // The Bowl Blitz site: the same screens mounted inside the app's own
  // Picks and Scores pages (window.BLITZ_MODE, set in app.js).
  async function mount(where) {
    let el = document.getElementById("bbx");
    if (!el) { el = document.createElement("div"); el.id = "bbx"; el.className = "bbx bbx-inline"; el.innerHTML = `<div class="bbx-body"><p class="bbx-none">Loading…</p></div>`; }
    const host = document.querySelector(where === "scores" ? "#scoreboard-screen .wrap" : "#picks-screen .wrap"); if (!host) return;
    if (el.parentElement !== host) host.prepend(el);
    if (S.where && S.where !== where) dwFlush();
    S.inline = true; S.where = where; tk(where === "scores" ? "bb-scores" : "bb-picks");
    // First time on Picks on this phone: open on 📋 How it works.
    let seen = true; try { seen = !!localStorage.getItem("bb_rules_seen"); if (!seen && where !== "scores") localStorage.setItem("bb_rules_seen", "1"); } catch {}
    // Tapping Picks (even when already there) goes back to the top of Weekly Picks.
    S.tab = where === "scores" ? "standings" : !seen ? "rules" : "picks"; S.bkSteps = false; S.bkZoom = null;
    // Opening Picks always lands on the week being picked now (W2 once it
    // opens), even if the app was left open on an earlier week (Jake, Dec 22).
    if (where !== "scores") { S.win = activeWin() || S.win; S.autoWin = S.win; }
    try { (document.getElementById("app-scroll") || document.scrollingElement).scrollTo({ top: 0, behavior: "instant" }); } catch {}
    paint();
    if (!S.cfg || Date.now() - (S.loadedAt || 0) > 60000) { await load(); if (S.loadOk) S.loadedAt = Date.now(); paint(); }
    clearInterval(S.tick); S.tick = setInterval(() => { const cd = document.querySelector("#bbx .bbx-cd"); if (!cd) return; const h = countdownHtml(S.games.filter((g) => g.windowId === S.win)); if (h) cd.outerHTML = h; if (winLocked(S.win) !== S.lockedAtPaint) paint(); }, 1000);
  }
  // Swipe the game cards left or right for the next or previous round. Only
  // a clearly sideways swipe counts; scrolling up and down is untouched.
  {
    let sx = 0, sy = 0, st0 = 0, on = false;
    document.addEventListener("touchstart", (e) => { const b = e.target.closest?.("#bbx [data-bbswipe]"); on = !!b && e.touches.length === 1; if (on) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st0 = Date.now(); } }, { passive: true });
    document.addEventListener("touchend", (e) => {
      if (!on) return; on = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - st0 > 800) return;
      const ids = (S.cfg?.windows || []).map((w) => w.id), cur = document.querySelector("#bbx .bbx-sws .bbx-w.on")?.dataset.bbswin, i = ids.indexOf(cur), j = i + (dx < 0 ? 1 : -1);
      if (i < 0 || j < 0 || j >= ids.length) return;
      S.scoreWin = ids[j]; tk("bb-score-swipe", ids[j]); paint();
      const g = document.querySelector("#bbx [data-bbswipe] .bbx-bugs"); if (g) { g.classList.remove("sw-l", "sw-r"); void g.offsetWidth; g.classList.add(dx < 0 ? "sw-l" : "sw-r"); }
    }, { passive: true });
  }
  // Score watchdog: while a game is on and the board is on screen, check
  // every minute that the board refreshed, the Worker's ESPN sync is fresh,
  // and (every other minute) each game on now matches ESPN itself. Anything
  // off goes to Live's health log as "stale-data", so nobody has to spot it.
  const WD = { miss: {}, n: 0 };
  // Every check is counted, passed or not, and sent as one summary every 10
  // minutes (and when the app is put away) for Live's check log.
  const WS = (window.__bbWatch ||= { board: 0, sheet: 0, behind: 0, stuck: 0, games: new Set(), problems: new Set(), since: Date.now() });
  const wdNote = (d) => { WS.problems.add(String(d).replace(/^Bowl Blitz /, "").slice(0, 60)); try { if (typeof opsEvent === "function") opsEvent("stale-data", d); } catch {} };
  const wdSend = (beacon) => {
    if (!me() || !(WS.board + WS.sheet + WS.stuck)) return;
    const body = JSON.stringify({ manager: me(), board: WS.board, sheet: WS.sheet, behind: WS.behind, stuck: WS.stuck, games: [...WS.games], problems: [...WS.problems], mins: Math.round((Date.now() - WS.since) / 60000) });
    Object.assign(WS, { board: 0, sheet: 0, behind: 0, stuck: 0, games: new Set(), problems: new Set(), since: Date.now() });
    try { if (beacon && navigator.sendBeacon) navigator.sendBeacon(`${W}/bb/watch`, new Blob([body], { type: "text/plain" })); else fetch(`${W}/bb/watch`, { method: "POST", headers: { "Content-Type": "text/plain" }, body }).catch(() => {}); } catch {}
  };
  setInterval(() => wdSend(false), 10 * 60000);
  addEventListener("visibilitychange", () => { if (document.hidden) wdSend(true); });
  // The board is judged only once it has had a fair chance to refresh: two
  // and a half minutes after the phone wakes, a sheet closes or the board
  // opens (a phone asleep overnight read as "not refreshed in 417 min").
  const WDR = { at: Date.now() + 150e3 };
  const wdSettle = () => { WDR.at = Date.now() + 150e3; };
  // Waking up: iOS can bring a frozen page back without a visibility event
  // (from the back/forward cache, or a tab asleep overnight), so a restored
  // page and a focused window wake the board too.
  const wdWake = () => { if (document.hidden) return; wdSettle(); bbPoll(); };
  document.addEventListener("visibilitychange", wdWake);
  addEventListener("pageshow", wdWake); addEventListener("focus", wdWake);
  // Ten seconds out of step with the 20-second refresh, never in the same instant.
  setTimeout(() => setInterval(async () => {
    if (document.hidden || !document.getElementById("bbx") || document.getElementById("bbx-sh")) return wdSettle();
    // A gap of minutes since this check last ran means the phone froze the
    // page (asleep, in the background): that is a wake, not a stale board.
    // Dec 30: "not refreshed in 539 min; last: none ran" was reported the
    // moment a phone woke, before the refresh had a turn.
    { const now0 = Date.now(), gap = now0 - (WD.tick || now0); WD.tick = now0; if (gap > 60e3) { wdSettle(); bbPoll(); return; } }
    if (Date.now() < WDR.at) return;
    const on = S.games.filter((g) => g.espnId && (g.status === "LIVE" || (g.status !== "FINAL" && g.status !== "VOID" && started(g) && Date.now() - Date.parse(g.kickoff) < 6 * 3600e3)));
    if (!on.length) { WD.miss = {}; return; }
    const age = Date.now() - (S.loadedAt || Date.now());
    // Dec 26: ten reports read "a refresh is hanging 0s": this check and the
    // 20-second refresh fired in the same instant, so it saw a refresh that
    // had just started and said nothing of why the board was old. It now
    // names the last refreshes' outcomes, leaves a refresh under 50 seconds
    // alone, and on a second report in a row reloads everything.
    if (age > 120e3 && !document.getElementById("bbx-sh")) { WS.stuck++; const run = S.polling ? Math.round((Date.now() - (S.pollAt || 0)) / 1000) : null;
      wdNote(`Bowl Blitz board: not refreshed in ${Math.round(age / 60e3)} min${S.pollFail ? ` (${S.pollFail} refreshes failed${S.pollErr ? `: ${S.pollErr}` : ""})` : run != null && run >= 50 ? ` (a refresh is hanging ${run}s)` : ""}; last: ${(S.pollLog || []).slice(-3).join(", ") || "none ran"}`);
      if (run == null || run >= 50) { S.polling = false; if (S.healed) { S.healed = false; load().then(() => { if (S.loadOk) { S.loadedAt = Date.now(); S.pollFail = 0; paint(); } }).catch(() => {}); } else { S.healed = true; bbPoll(); } } }
    else S.healed = false;
    // How old the Worker's ESPN copy was when this board last fetched it
    // (the board's own age is the check above).
    const sync = S.espn?.at && S.loadedAt ? S.loadedAt - S.espn.at : 0;
    if (sync > 5 * 60e3) wdNote(`Bowl Blitz board: the Worker's ESPN data is ${Math.round(sync / 60e3)} min old`);
    if (++WD.n % 2) return;
    try {
      const days = [...new Set(on.map((g) => new Date(g.kickoff).toLocaleDateString("en-CA", { timeZone: "America/New_York" }).replace(/-/g, "")))];
      const got = await Promise.all(days.map((d) => fetch(`https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?dates=${d}&groups=80&limit=300&t=${Date.now()}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
      const evs = new Map(got.flatMap((j) => j?.events || []).map((e) => [String(e.id), e]));
      for (const g of on) {
        const e = evs.get(String(g.espnId)); if (!e) continue;
        const c = e.competitions?.[0], st = c?.status?.type?.state, sc = (ha) => Number(c?.competitors?.find((x) => x.homeAway === ha)?.score);
        const behind = (st === "post" && g.status !== "FINAL") || (st === "in" && (sc("away") !== Number(g.awayScore) || sc("home") !== Number(g.homeScore)));
        WD.miss[g.id] = behind ? (WD.miss[g.id] || 0) + 1 : 0; WS.board++; WS.games.add(`${shortOf(g.away)} @ ${shortOf(g.home)}`); if (WD.miss[g.id] >= 2) WS.behind++;
        // Twice in a row (two minutes apart) is stuck, not a refresh in flight.
        if (WD.miss[g.id] >= 2) wdNote(`Bowl Blitz board behind ESPN: ${shortOf(g.away)} @ ${shortOf(g.home)}`);
      }
    } catch {}
  }, 60000), 10000);
  // Live: while a game is on, scores and standings refresh every 20 seconds.
  // A refresh that hangs (an iPhone after a network change) is given up on
  // after a minute, so the board never stays frozen behind it.
  // The last few outcomes (ok, failed, skipped and why), for the watchdog's note.
  const pLog = (x) => { const l = (S.pollLog ||= []); if (l[l.length - 1] !== x) l.push(x); if (l.length > 6) l.shift(); };
  async function bbPoll() {
    if (document.hidden) return pLog("skip hidden");
    if (!document.getElementById("bbx")) return pLog("skip no board");
    if (S.polling && Date.now() - (S.pollAt || 0) < 60e3) return pLog("skip busy");
    const on = S.games.some((g) => g.status === "LIVE" || (g.status !== "FINAL" && g.status !== "VOID" && started(g) && Date.now() - Date.parse(g.kickoff) < 6 * 3600e3));
    if (!on) return pLog("skip no game on");
    if (document.getElementById("bbx-sh")) return pLog("skip sheet open");
    const run = S.pollAt = Date.now(); S.polling = true; try { const keep = { draft: S.draft, tb: S.tb, bk: S.bk, bkStage: S.bkStage, bkEditing: S.bkEditing }; const was = S.pollSig;
      // The whole refresh is capped too: one that outlives 45 seconds counts
      // as failed and frees the next, instead of holding the board.
      const done = await Promise.race([load(true).then(() => true), new Promise((ok) => setTimeout(() => ok(false), 45e3))]);
      if (S.pollAt !== run) return pLog("replaced"); // a newer refresh took over
      Object.assign(S, keep); if (!done || !S.loadOk) { S.pollFail = (S.pollFail || 0) + 1; S.pollErr = done ? "no data" : "timed out"; return pLog(`fail ${S.pollErr} ${Math.round((Date.now() - run) / 1000)}s`); } S.pollErr = ""; S.pollFail = 0; S.loadedAt = Date.now(); pLog(`ok ${Math.round((Date.now() - run) / 1000)}s`);
      // Nothing new (no score, clock, standing or pick changed): keep the page
      // as it is. A repaint rebuilt every card and logo every 20 seconds.
      S.pollSig = JSON.stringify([S.games, S.st && { ...S.st, computedAt: 0 }, S.allp, S.lockSig]); if (S.pollSig !== was) paint(); } catch (err) { S.pollFail = (S.pollFail || 0) + 1; S.pollErr = String(err?.message || err).slice(0, 50); pLog("error"); } finally { if (S.pollAt === run) S.polling = false; }
  }
  setInterval(bbPoll, 20000);
  // The season Pot carries the Bowl Blitz money table under its jackpot line.
  // The Bowl Blitz prize card inside the season Pot: the whole pot, what is
  // still in play, and Overall / Week 1 / Week 2 with who leads or won each.
  // Jake's share card: who is in (window picks, bracket) as a PNG to send to
  // the group. Counts only, never a team.
  // Who is in, for the grid card: counts per member for the open window.
  window.bbShareData = async () => {
    await load();
    const st = await fetch(`${W}/bb/standings?t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    const fill = st?.fill || {}, mgrs = Object.keys(fill);
    const wins = S.cfg?.windows || [], w = wins.find((x) => !winLocked(x.id) && Object.values(fill).some((f) => f.windows?.[x.id]?.of)) || wins[0] || { id: "W1", name: "Kickoff" };
    const firstKick = S.games.filter((g) => g.windowId === w.id && g.status !== "VOID").map((g) => Date.parse(g.kickoff)).filter(Number.isFinite).sort((a, b) => a - b)[0] || null;
    // Each member's place in the standings now (Jake, Dec 28: the card goes
    // in ranking order), and done = every pick, the lock (W1, W2) and that
    // week's tiebreaker.
    const sr = st?.rows || [], needLock = (S.cfg?.lockWindows || ["W1", "W2"]).includes(w.id), out = optedOut();
    const rows = mgrs.filter((m) => !out.has(m)).map((m) => { const f = fill[m] || {}, c = f.windows?.[w.id] || { picked: 0, of: 0 }, r0 = sr.find((x) => x.manager === m), pts = r0?.overall ?? 0; const tb = c.tb ?? !!f.tiebreaker, full = c.of && c.picked >= c.of && (!needLock || c.lock) && tb, any = c.picked || c.lock || c.tb; // this week only: a bracket alone is not started
      return { m, pts, place: 1 + sr.filter((x) => !out.has(x.manager) && x.overall > pts).length, tied: sr.filter((x) => !out.has(x.manager) && x.overall === pts).length > 1, picked: c.picked || 0, of: c.of || 0, lock: !!c.lock, needLock, br: f.bracket || 0, brDone: !!f.bracketDone, tb, st: full ? "go" : any ? "warn" : "none" }; })
      .sort((a, b) => b.pts - a.pts || (sr.findIndex((x) => x.manager === a.m) - sr.findIndex((x) => x.manager === b.m)));
    return { w, firstKick, rows, prize: S.cfg?.payouts?.windows?.[w.id] || 0 };
  };
  window.bbShareBoard = async () => {
    await load();
    const st = await fetch(`${W}/bb/standings?t=${Date.now()}`).then((r) => r.json()).catch(() => null);
    const fill = st?.fill || {}; const mgrs = Object.keys(fill).length ? Object.keys(fill) : (st?.rows || []).map((r) => r.manager);
    if (!mgrs.length) { alert("No Bowl Blitz data yet"); return; }
    const wins = (S.cfg?.windows || []), w = wins.find((x) => !winLocked(x.id) && Object.values(fill).some((f) => f.windows?.[x.id]?.of)) || wins[0] || { id: "W1", name: "Kickoff" };
    const firstKick = S.games.filter((g) => g.windowId === w.id && g.status !== "VOID").map((g) => Date.parse(g.kickoff)).filter(Number.isFinite).sort((a, b) => a - b)[0];
    const shown = (m) => (typeof NAME_SHOWN !== "undefined" && NAME_SHOWN[m]) || m;
    const rows = mgrs.map((m) => { const f = fill[m] || {}, c = f.windows?.[w.id] || { picked: 0, of: 0 }; const any = (f.bracket || 0) + Object.values(f.windows || {}).reduce((n, x) => n + (x.picked || 0), 0); const all = c.of && c.picked >= c.of && f.bracketDone; return { m, c, br: f.bracket || 0, lock: !!c.lock, st: all ? "in" : any ? "part" : "out" }; }).sort((a, b) => ({ in: 0, part: 1, out: 2 })[a.st] - ({ in: 0, part: 1, out: 2 })[b.st] || shown(a.m).localeCompare(shown(b.m)));
    const cs = getComputedStyle(document.documentElement), tok = (n, d) => { const v = cs.getPropertyValue(n).trim(); return /^#[0-9a-f]{3,8}$/i.test(v) ? v : d; };
    const C = { bg: tok("--bg", "#0b0f1a"), card: "#141a2a", line: "#2a3146", text: "#f2f4ff", dim: "#8f97b3", gold: "#ffd23f", green: "#3dfc8f", pink: "#ff4d8d", cyan: "#7fd8ff", yel: "#ffc23d" };
    const Wd = 1080, cols = 2, rowsN = Math.ceil(rows.length / cols), cardH = 210, top = 300, Hd = top + rowsN * (cardH + 24) + 90;
    const cv = document.createElement("canvas"); cv.width = Wd; cv.height = Hd; const x = cv.getContext("2d");
    const font = (sz, wt = 700, f = "Inter, system-ui, sans-serif") => { x.font = `${wt} ${sz}px ${f}`; };
    const rr = (X, Y, w0, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w0, Y, X + w0, Y + h, r); x.arcTo(X + w0, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w0, Y, r); x.closePath(); };
    x.fillStyle = C.bg; x.fillRect(0, 0, Wd, Hd);
    x.textAlign = "center"; x.fillStyle = C.gold; font(30, 400, "'Press Start 2P', monospace"); x.fillText("BROCHIEFS", Wd / 2, 80);
    font(64, 900); x.fillStyle = C.text; x.fillText("🏈 BOWL BLITZ", Wd / 2, 160);
    font(30, 600); x.fillStyle = C.dim; x.fillText(`$200 buy in · $1,400 pot · ${rows.filter((r) => r.st === "in").length} of ${rows.length} all in`, Wd / 2, 210);
    font(26, 700); x.fillStyle = C.cyan; x.fillText(`${w.id} ${String(w.name || "").toUpperCase()}${firstKick ? ` · locks ${new Date(firstKick).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ET` : ""}`, Wd / 2, 256);
    const cw0 = (Wd - 60 - 24) / 2;
    rows.forEach((r, i) => {
      const odd = rows.length % 2 && i === rows.length - 1, X = odd ? (Wd - cw0) / 2 : 30 + (i % 2) * (cw0 + 24), Y = top + Math.floor(i / 2) * (cardH + 24);
      const col = r.st === "in" ? C.green : r.st === "part" ? C.yel : C.pink;
      rr(X, Y, cw0, cardH, 16); x.fillStyle = C.card; x.fill(); x.lineWidth = 3; x.strokeStyle = col; x.stroke();
      x.textAlign = "left"; font(40, 800); x.fillStyle = C.text; x.fillText(shown(r.m), X + 28, Y + 60);
      font(22, 800); const tag = r.st === "in" ? "ALL IN" : r.st === "part" ? "PARTIAL" : "NOT IN"; const tw = x.measureText(tag).width + 28; rr(X + cw0 - tw - 24, Y + 30, tw, 40, 20); x.fillStyle = col; x.fill(); x.fillStyle = C.bg; x.textAlign = "center"; x.fillText(tag, X + cw0 - tw / 2 - 24, Y + 58);
      x.textAlign = "left"; font(24, 600); x.fillStyle = C.dim; x.fillText(`${w.id} PICKS`, X + 28, Y + 112); x.textAlign = "right"; x.fillStyle = C.text; x.fillText(`${r.c.picked}/${r.c.of}${r.lock ? "  🔒" : ""}`, X + cw0 - 28, Y + 112);
      const n = Math.max(1, r.c.of), bw = (cw0 - 56 - (n - 1) * 4) / n; for (let k = 0; k < n; k++) { x.fillStyle = k < r.c.picked ? col : C.line; x.fillRect(X + 28 + k * (bw + 4), Y + 126, bw, 14); }
      x.textAlign = "left"; font(24, 600); x.fillStyle = C.dim; x.fillText("🏆 BRACKET", X + 28, Y + 182); x.textAlign = "right"; x.fillStyle = r.br >= 11 ? C.green : C.text; x.fillText(`${r.br}/11`, X + cw0 - 28, Y + 182);
    });
    x.textAlign = "center"; font(22, 500); x.fillStyle = C.dim; x.fillText(`Bracket locks at the first playoff kickoff · ${new Date().toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ET`, Wd / 2, Hd - 40);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/png")); if (!blob) return;
    const file = new File([blob], `bowl-blitz-whos-in.png`, { type: "image/png" });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Bowl Blitz: who's in" }); tk("bb-share-board"); return; } } catch (e) { if (e?.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); tk("bb-share-board");
  };
  window.bbPrizeHtml = () => {
    try {
      const pay = S.cfg?.payouts || { overall: [1000, 400, 200], windows: { W1: 200, W2: 200 } }, rows = S.st?.rows || [];
      const ov = (pay.overall || []).reduce((a, b) => a + b, 0), wins = Object.entries(pay.windows || {}), total = ov + wins.reduce((a, [, v]) => a + v, 0);
      const fin = (w) => { const g = S.games.filter((x) => x.windowId === w && x.home && x.away); return g.length && g.every((x) => x.status === "FINAL" || x.status === "VOID"); };
      const ncDone = S.games.find((g) => g.round === "NC")?.status === "FINAL", any = S.games.some((g) => g.status === "FINAL");
      const decided = (ncDone ? ov : 0) + wins.reduce((a, [w, v]) => a + (fin(w) ? v : 0), 0), pct = Math.round(((total - decided) / (total || 1)) * 100);
      const m = (n) => `$${Number(n).toLocaleString("en-US")}`;
      // Dec 29 layout: three columns (42 / 29 / 29), every amount on one
      // baseline; overall as one row per place with its prize and who holds
      // it; each week's status under its prize (won, leads, or in play).
      const out = optedOut(), live = rows.filter((r) => !out.has(r.manager));
      const weekSt = (w) => { if (!any) return `<p class="bbp-st">In play</p>`; const wp = (r) => r.windows?.[w] || 0, top = Math.max(0, ...live.map(wp)); if (top <= 0) return `<p class="bbp-st">${S.games.some((g) => g.windowId === w && started(g)) ? "No points yet" : "In play"}</p>`;
        let who = live.filter((r) => wp(r) === top); if (fin(w) && who.length > 1) { const off = (r) => r.tbW?.[w] ?? 1e9, b = Math.min(...who.map(off)); who = who.filter((r) => off(r) === b); }
        return `<p class="bbp-st ${fin(w) ? "won" : "lead"}">${fin(w) ? "Won · " : ""}${who.map((r) => esc(sh(r.manager))).join(", ")}${fin(w) ? "" : who.length > 1 ? " lead" : " leads"}</p>`; };
      const place = ["1st", "2nd", "3rd", "4th"];
      const ovRows = `<ol class="bbp-ov">${pay.overall.map((v, i) => `<li><i>${place[i]}</i><span>${m(v)}</span><em>${any && live[i] ? esc(sh(live[i].manager)) : "–"}</em></li>`).join("")}</ol>`;
      // The full breakdown under the card, as the season's Pot has it (Jake,
      // Dec 29): place, points, pick record and hit rate, weeks won, money
      // decided so far, and the overall prize a place holds if it ended now.
      const recOf = (r) => Object.values(r.rec || {}).reduce((a, [w, l]) => [a[0] + w, a[1] + l], [0, 0]);
      const wonW = (w) => { if (!fin(w)) return []; const wp = (r) => r.windows?.[w] || 0, top = Math.max(...live.map(wp)); let ws = live.filter((r) => wp(r) === top); if (ws.length > 1) { const off = (r) => r.tbW?.[w] ?? 1e9, b = Math.min(...ws.map(off)); ws = ws.filter((r) => off(r) === b); } return ws.map((r) => r.manager); };
      const weekWins = Object.fromEntries(wins.map(([w]) => [w, wonW(w)]));
      const plc = (r) => 1 + live.filter((x) => x.overall > r.overall).length, tiedP = (r) => live.filter((x) => x.overall === r.overall).length > 1;
      // Every column sorts (Jake, Dec 30); a tap sorts, again flips.
      const PS = S.potSort || { k: "pts", d: -1 }, earnOf = (r) => Object.entries(weekWins).filter(([, ws]) => ws.includes(r.manager)).reduce((a, [wk, ws]) => a + Math.floor((pay.windows[wk] || 0) / ws.length), 0) + (ncDone ? (pay.overall[plc(r) - 1] || 0) : 0);
      const PV = { place: (r) => r.overall, pts: (r) => r.overall, name: (r) => sh(r.manager).toLowerCase(), rec: (r) => recOf(r)[0], hit: (r) => { const [w, l] = recOf(r); return w + l ? w / (w + l) : -1; }, won: (r) => Object.values(weekWins).filter((ws) => ws.includes(r.manager)).length, earned: earnOf }, pv = PV[PS.k] || PV.pts;
      const potRows = live.map((r, i) => [r, i]).sort(([a, i], [b, j]) => { const x = pv(a), y = pv(b), c = PS.k === "name" ? (x < y ? -1 : x > y ? 1 : 0) : y - x; return (PS.d === -1 ? c : -c) || i - j; }).map(([r]) => r);
      const hdc = (k, t) => `<span role="button" tabindex="0" data-bbpsort="${k}" class="${PS.k === k || (k === "place" && PS.k === "pts") ? "on" : ""}">${t}${PS.k === k ? `<s class="lb-sar ap-sar">${PS.d === -1 ? "▾" : "▴"}</s>` : ""}</span>`;
      const table = !any ? "" : `<div class="pot-table bbp-t"><div class="pot-row head">${hdc("place", "#")}${hdc("name", "PLAYER")}${hdc("pts", "PTS")}${hdc("rec", "REC")}${hdc("hit", "HIT%")}${hdc("won", "WON")}${hdc("earned", "EARNED")}</div>${potRows.map((r) => { const [w, l] = recOf(r), pl = plc(r), mine = Object.entries(weekWins).filter(([, ws]) => ws.includes(r.manager)), earned = mine.reduce((a, [wk, ws]) => a + Math.floor((pay.windows[wk] || 0) / ws.length), 0) + (ncDone ? (pay.overall[pl - 1] || 0) : 0), proj = !ncDone && pay.overall[pl - 1] && !tiedP(r) ? pay.overall[pl - 1] : 0;
        return `<div class="pot-row${r.manager === me() ? " me" : ""}${pl === 1 && r.overall > 0 ? " leader" : ""}${proj ? " inmoney" : ""}"><span class="pot-place">${tiedP(r) ? "T" : ""}${pl}</span><span class="pot-name" role="button" tabindex="0" data-bbwho="${esc(r.manager)}">${pl === 1 && r.overall > 0 ? `<i class="pot-crown">♛</i>` : ""}${esc(sh(r.manager).toUpperCase())}${proj ? `<span class="pot-proj">+${m(proj)} proj</span>` : ""}</span><span class="pot-pts"><b>${r.overall}</b></span><span class="pot-rec">${w + l ? `${w}-${l}` : "–"}</span><span class="pot-pct">${w + l ? `${Math.round((100 * w) / (w + l))}%` : "–"}</span><span class="pot-won">${mine.length ? mine.map(([wk]) => `<i class="bbp-wk">${esc(wk)}</i>`).join("") : "–"}</span><span class="pot-earned">${earned ? m(earned) : "–"}</span></div>`; }).join("")}</div>`;
      return `<div class="bbp"><div class="bbp-top"><span class="bbp-k">BOWL BLITZ</span><small>${pct}% still in play</small></div><div class="bbp-amt">${m(total)}</div><div class="bbp-g"><div class="bbp-c"><small>OVERALL</small><b>${m(ov)}</b>${ovRows}</div>${wins.map(([w, v]) => `<div class="bbp-c"><small>WEEK ${w.slice(1)}</small><b>${m(v)}</b>${weekSt(w)}</div>`).join("")}</div></div>${table}`;
    } catch { return ""; }
  };
  window.bbMount = mount;
  window.openBowlBlitz = open;
  try { window.bbReady?.(); } catch {}
})();
