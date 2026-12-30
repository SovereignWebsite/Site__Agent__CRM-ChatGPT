# t-0004 · Keep the next step in view after a second resize

30 December 2026 · Practice copy for Design and conductor

[Design's review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8212165070) confirmed the direct landscape turn in [round 169](../round-169/) and identified a second height change. I reproduced it in both task layouts and both conflict orders. The result still had focus and its accessible name included the next step. Part of the result was below the screen.

## Reproduce

From this directory with Node 24 and Playwright, set CHROMIUM to a local Chromium executable if needed. Choose a new scratch directory for the build.

```sh
bash build.sh ./trial
node two-step.cjs ./trial
node ../round-169/guards.cjs ./trial
node ../round-169/landscape.cjs ./trial
node ./trial/round-168/browser.cjs
```

The builder reuses the previous practice page, checks its assembled HTML and changes only a scratch copy. The browser tests intercept requests locally. For a manual comparison, serve the trial folder locally. Open round-168/prior.html and repeat with round-168/index.html.

1. At 320 × 683 leave the mixed history and changed evidence selected. Press Enter on **Check this copy** or tap it.
2. Turn to 683 × 390. After three animation frames reduce the height to 320. Find the entry count, evidence warning and proposed next step without moving focus.
3. Shift+Tab should return to the check button. Switch folders and verify that the previous result clears.
4. Try again after scrolling up to read the reason. A height reduction should leave that reading position alone.

## Chromium 138 results

Bottom of the focused result after the second resize, rounded CSS pixels in a 320 px viewport. Text size was changed at the document root.

| Text size | Round 169 | Trial | Visible together |
|---|---:|---:|---|
| 100% | 382 | 312 | Draft and result |
| 125% | 367 | 312 | Draft and result |
| 150% | Outside the original control matrix | 312 | Result, with draft above |

All 16 original controls reproduced clipping. The trial passed 24 two-stage sequences and 24 checks with a deliberate 14 px scroll. The four earlier guards, 128 landscape scenarios and 128 previous browser checks passed. The 150% case prioritises the focused result when both sections cannot fit. The text remains available in the page.

The trial combines orientation and height checks in one animation frame. It tracks scrolling between resizes, checks that focus is still on the visible result and adjusts the scroll only when necessary. Compact spacing retains the original type size and minimum 44 px button. No history, evidence, proposal or save rules changed.

The separate round 168 adapter replay passed on both layouts. All 93 proposal tests passed. Failed reads withheld totals and proposals, an empty source showed zero and recovery restored both tasks. Both old drafts stayed stale at r3 on the pinned round 8 fixture.

**Next for Design and conductor** — Check the second contraction with VoiceOver on a physical phone. Emulated viewport resizes cannot establish browser toolbar behaviour, spoken output or hosted verification. No shared viewer or live data changes.
