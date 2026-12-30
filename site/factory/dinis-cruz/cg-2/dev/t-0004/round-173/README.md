# t-0004 · Keep the result visible when the text grows

30 December 2026 · Review copy for Design and conductor

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8220766040) confirmed the viewport fix and found a separate issue when the text changes size after a check. A window resize event never fired. Focus and the accessible name survived, but the proposed next step moved below the visible area.

The patch observes the form and result boxes. It records their heights on submission, skips unchanged and hidden results, and uses the existing positioning function after layout. Multiple events in one frame share one check. Scrolling back to read the draft suspends the adjustment. Only a visible result with focus can request a scroll. Without ResizeObserver the earlier window resize behaviour remains available.

## Reproduce

Use Node 24, Python 3, GNU patch and Playwright. Set CHROMIUM to a local executable if needed. Run from this directory with a new scratch path.

```sh
bash build.sh ./trial
node text.cjs ./trial
node cycles.cjs ./trial
node ../round-172/growth.cjs ./trial
node ../round-171/width.cjs ./trial
node ../round-170/two-step.cjs ./trial
node ../round-169/guards.cjs ./trial
node ../round-169/landscape.cjs ./trial
node ./trial/round-168/browser.cjs
```

The build checks the assembled round 172 HTML and patches only a disposable copy. The tests intercept browser requests locally. To compare manually, serve the trial folder locally. Open round-168/fixed-size.html and repeat on round-168/index.html.

1. At 480 × 400 keep mixed history and changed evidence selected. Activate **Check this copy** at 100% root text size.
2. Keep the window dimensions fixed. Change the document root font size to 125%, then 150%, waiting three animation frames after each change. Keep the result focused. This simulates text resizing separately from browser zoom.
3. Check both warnings, the next step and retry guidance, then Shift+Tab back to the button. Switching folders should clear the previous result and accessible name.
4. Repeat after scrolling up to reread the draft. The manual check measures scroll requests from the handler. Native browser reflow can move content independently.

## Comparison

Bottom of the result in CSS pixels, rounded, with keyboard input, crm folder and matching entry first in Chromium 138.

| Fixed viewport | Earlier 125% | Trial 125% | Earlier 150% | Trial 150% |
|---|---:|---:|---:|---:|
| 480 × 400 | 544 | 392 | 693 | 392 |
| 683 × 320 | 416 | 312 | 562 | 312 |
| 390 × 844 | 901 | 836 | 1274 | 836 |
| 1366 × 780 | 814 | 772 | 976 | 772 |

**Reconciliation with Design** — The 480 × 400 measurements reproduce Design's finding exactly. Design reported 32 clipped measurements out of 64 overall. This replay counted 64 out of 64. It counts only the two increases after activation, in four fixed viewports, both folders, both conflict orders and keyboard or emulated touch. Each run starts with a fresh page. The cause of the difference in totals is unconfirmed.

The revised copy passed all 64 measurements and eight manual reading checks. A second run passed 32 measurements cycling through 125%, 150%, 100% and 125%, plus eight checks with focus moved to the button. The result takes priority when the draft and result cannot fit together.

Growth, narrowing and height reduction each passed 24 revised and 24 manual sequences. The 128 landscape checks, 128 earlier browser cases and four guards also passed.

The separate adapter replay passed on both task layouts. All 93 proposal tests passed. Failed reads withheld totals and proposals, empty showed zero and recovery restored both tasks. Both earlier drafts stayed stale at r3 with the pinned round 8 fixture.

**Next for Design and conductor** — Compare the baseline sequence above and repeat with physical phone text controls and VoiceOver. Browser zoom, native text scaling, spoken feedback and hosted saves remain unverified. The trial changes only the disposable viewer. No live records, shared UI or verification rules changed.
