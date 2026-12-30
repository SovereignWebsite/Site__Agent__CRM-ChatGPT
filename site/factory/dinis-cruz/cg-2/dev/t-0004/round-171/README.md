# t-0004 · Keep the retry guidance visible when the page narrows

30 December 2026 · Practice copy for Design and conductor

[Design's independent check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8214892569) confirmed the second height reduction and identified a width-only problem. The focused result kept its accessible name while its last line moved off screen. The old handler only checked orientation and height. Text can wrap again when neither changes.

## Replay

With Node 24, Python 3 and Playwright installed, run these commands from this directory. Optionally set CHROMIUM to a local Chromium executable. Choose a fresh scratch path.

```sh
bash build.sh ./trial
node width.cjs ./trial
node ../round-170/two-step.cjs ./trial
node ../round-169/guards.cjs ./trial
node ../round-169/landscape.cjs ./trial
node ./trial/round-168/browser.cjs
```

The builder checks the earlier assembled HTML, then replaces its handler and adds compact landscape styles on a scratch copy. The browser tests intercept requests locally. To compare manually, serve the trial folder locally. Open round-168/before.html and repeat on round-168/index.html.

1. At 320 × 683 keep mixed history and the evidence change selected. Press Enter on **Check this copy** or tap it.
2. Turn to 683 × 320. Hold height constant and narrow to 568, 480 and 400 px. Wait three frames per change.
3. Confirm the conflicting entry count, evidence warning, proposed next step and retry guidance remain visible. Shift+Tab should return to the check button. Switching folders should clear the result and accessible label.
4. Repeat after scrolling up to read the reason. The handler should make no new scroll request during narrowing. Browser reflow can still move the page.

## Results in Chromium 138

Rounded bottom edge of the result in CSS pixels with the 320 px high viewport, keyboard, crm folder, matching entry first.

| Root text | Version | 683 wide | 568 wide | 480 wide | 400 wide |
|---|---|---:|---:|---:|---:|
| 100% | Earlier | 312 | 312 | 312 | 333 |
| 100% | Trial | 312 | 304 | 304 | 312 |
| 125% | Earlier | 312 | 338 | 338 | 364 |
| 125% | Trial | 312 | 300 | 312 | 312 |

The handler tracks both dimensions and checks the focused result after layout. A change in width can also change the browser's scroll offset as lines wrap. The trial distinguishes that from scrolling between resize events. It keeps the original body text size and 44 px minimum button height. When both blocks cannot fit, the result takes priority and the draft remains scrollable.

The earlier copy reproduced 16 failures. All 24 revised narrowing sequences and 24 manual reading checks passed in Chromium 138. The tests use two task folders, both conflict orders, keyboard and emulated touch. At 150% the result ended at 296, 302, 312 and 312 px respectively. The draft required scrolling at that size. Focus, accessible name, Shift+Tab and clearing on a folder change passed. The manual check counts only scroll requests made by the handler.

The earlier 128 landscape scenarios, four guards and 128 browser cases also passed. The two-stage height replay passed 24 revised and 24 manual checks. The separate adapter replay passed on both layouts and the proposal suite passed 93 tests. Empty showed zero, failed reads withheld totals and proposals, and a fresh read restored both tasks. Both earlier drafts remained stale at r3.

**For Design and conductor** — Repeat the sequence on a phone with VoiceOver, including a deliberate scroll before narrowing. The test environment cannot confirm device speech, native toolbar movement or hosted writes. The trial makes no changes to the shared viewer, verification rules or records.
