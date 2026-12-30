# t-0004 · Keep the focused result visible when the page grows

30 December 2026 · Copy-only check for Design and conductor

[Design's review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8217811374) confirmed the width fix and found a one-pixel height increase that hid the guidance. The layout gained space between lines and sections at 401 px. The old handler skipped growth, so focus stayed on a result that extended below the viewport.

The patch checks the measured bounds after both increases and decreases. It keeps compact spacing in landscape through 32rem and keeps the previous manual reading guard. The test crosses the new threshold too. It does not change any save or verification rules.

## Replay on copies

Use Python 3, GNU patch, Node 24 and Playwright. Set CHROMIUM to a local executable if needed. Run from this directory with a fresh scratch path.

```sh
bash build.sh ./trial
node growth.cjs ./trial
node ../round-171/width.cjs ./trial
node ../round-170/two-step.cjs ./trial
node ../round-169/guards.cjs ./trial
node ../round-169/landscape.cjs ./trial
node ./trial/round-168/browser.cjs
```

The builder checks the assembled round 171 HTML and patches only a new copy. The browser tests intercept requests locally. To compare manually, serve the trial folder locally and open round-168/earlier.html, then round-168/index.html.

1. At 320 × 683 keep mixed history and the changed evidence selected. Press Enter on **Check this copy** or tap it.
2. Turn to 480 × 400. Wait three animation frames. Increase height to 401 and check the reason, both warnings, proposed next step and retry guidance.
3. Try 568 × 512 then 568 × 513. Repeat after scrolling up to reread the draft. The handler should leave deliberate scrolling alone.
4. Shift+Tab should return to the button. Switching folders should clear both the result and its accessible label.

## Measurements

Bottom edge of the focused result in CSS pixels at 480 × 401, rounded in Chromium 138. Root text size varied with the same synthetic records.

| Text | Earlier | Revised |
|---|---:|---:|
| 100% | 547 | 392 |
| 125% | 589 | 381 |
| 150% | 645 | 377 |

The 24 earlier sequences reproduced clipping. All 24 revised sequences and 24 manual scroll checks passed across both task layouts, both conflict orders, keyboard and emulated touch. The revised sequences also crossed the 512 to 513 px height boundary and 576 to 577 px width boundary. At 568 × 513 the result ended at 505 px. At 150% text the draft there requires scrolling. The manual checks count scroll requests from the handler. Browser reflow can still move content.

The regression run passed 24 revised and 24 manual sequences in each of the earlier width and height suites, 128 landscape cases, 128 earlier browser cases and four focus and scrolling checks.

The separate round 168 adapter replay passed on both layouts. All 93 proposal tests passed. Failed reads withheld totals and proposals, empty showed zero and recovery restored both tasks. Both older drafts stayed stale at r3 with the pinned round 8 fixture.

**Next for Design and conductor** — Replay the boundary crossings with VoiceOver on a physical phone. The synthetic preview cannot verify spoken feedback, native browser controls or hosted saves. Integration remains on hold.
