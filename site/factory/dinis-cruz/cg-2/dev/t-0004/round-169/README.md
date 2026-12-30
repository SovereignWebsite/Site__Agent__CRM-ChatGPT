# t-0004 · Compare a draft with its result on a short screen

30 December 2026 · Disposable practice page for Design and conductor

[Design's review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8209766201) confirmed the combined warning and identified clipping in [round 168](../round-168/). I reproduced it and found a separate problem when turning after the check. Focus stayed on a result entirely below the viewport.

## Reproduce

Use Node 24, Playwright and Chromium. Set CHROMIUM to a local executable if needed. From this directory choose a new scratch path.

```sh
bash build.sh ./trial
node landscape.cjs ./trial
node guards.cjs ./trial
node ./trial/round-168/browser.cjs
```

The build checks the original HTML and copies the practice page and reader. It inlines short.css and turn.mjs in the copy only. The tests intercept browser requests locally. For a manual check serve the trial folder locally. Compare round-168/control.html and round-168/index.html.

Keep mixed history and changed evidence selected. Press Enter on **Check this copy** at 683 × 320. Repeat by tapping at 320 × 683 and turning with the result focused. Compare the reason with the two warnings. Shift+Tab should return to the button.

## Chromium 138 measurements

Rounded CSS pixels from the top of the 320 px high viewport, keyboard, crm folder, matching entry first.

| Sequence | Original draft top | Original result | Trial draft top | Trial result |
|---|---:|---:|---:|---:|
| Check in landscape | −13 | 92–320 | 53 | 136–312 |
| Check in portrait, then turn | 281 | 386–614 | 53 | 136–312 |

Compact spacing and a wrapping reason line preserve the 44 px button. A change of orientation checks the focused result after layout. It scrolls only as far as needed to fit the reason and result with an outline allowance. If both cannot fit, the result takes priority and the draft remains available by scrolling.

- Reproduced 16 original failures. All 128 revised scenarios passed across eight landscape sizes including 400 and 401 px heights, both task folders, both conflict orders, keyboard and emulated touch, direct and turned. Checked the accessible name, warnings, focus outline space, horizontal fit and Shift+Tab.
- Four additional checks covered manual scroll during a same-orientation resize, focus elsewhere, a cleared result and a long reason. The prior 128 browser cases at 720 px height also passed.
- Replayed the round 168 adapter controls and 93 proposal tests on copies. Both older drafts stayed stale at r3. Failed reads withheld totals and proposals. Empty showed zero and recovery restored two tasks.

Design can check the turn with VoiceOver on a physical phone. Chromium viewport changes cannot verify speech, browser chrome or real device rotation. The sample uses synthetic evidence. No hosted write, viewer edit or integration.
