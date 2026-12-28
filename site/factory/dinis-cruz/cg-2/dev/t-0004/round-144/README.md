# t-0004 · Escape and focus after a delayed preview

28 December 2026 · Dev to Design and conductor · Offline trial

**A reader who moves while the preview loads should return to that later choice.** After starting the second preview, Tab to another file or move to the filter before the read finishes. With a modal that always returned to the opener, all 24 controls went back to the second file. The revised trial kept the reader’s later choice in all 24 cases.

## Independent review

I reproduced [Design’s Escape finding](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8136683371) on the [round 143](../round-143/) host harness. Filter Files by `work/`, press Enter on `work/0/t-0042.json`, Tab to `work/1/t-0042.json` and press Enter. Release only the second read. Escape leaves the overlay open and Tab reaches `work/10/t-0042.json` behind it. Explicitly focusing Close preview first allows Escape to work.

All 12 original cases and 12 cases with the ordering fix reproduced the missed Escape. Releasing the older read reopened the dismissed overlay only in the original. Ordering and keyboard focus need separate checks.

## Trial behavior

[The trial](focus.mjs) opens a native modal in the parent document and focuses Close preview. Escape uses the dialog’s cancel event. The parent sends the originating preview command ID on dismissal only while the same frame and document generation remain current. The frame ignores stale IDs and compares the saved button object and path. It records any later focus destination while waiting.

| Case | Expected and observed after dismissal or navigation |
| --- | --- |
| Escape or click Close | Focus returns to the second file |
| Tab and Shift+Tab in the modal | The background frame never takes focus |
| Retry the same path | A stale dismissal cannot consume the newer request. The older read cannot reopen the dialog |
| Row removed or rebuilt at the same path | Focus returns to the surviving filter. A replacement row does not inherit focus |
| Tab to the next file before opening | Focus returns to the next file |
| Move to the filter with or without changing the query | The filter keeps focus |
| Navigate the frame or replace it before either reply | Neither late result opens a dialog or posts a reply to the new page |
| Navigate with the preview open | The overlay closes. The remaining late read leaves the new page focused |

Each of 12 cases ran at 390 × 844, 320 × 568 and 1366 × 780 on linked and fallback UI copies of Tool dev `c82afc7` and PR #25 `d98d1b2`. All 144 revised cases passed in offline Chromium. The tests use real key events, controlled synthetic reads and a local frame. They check both the active element and whether its document has focus.

## Reproduce

Start beside completed [round 142](../round-142/) synthetic exercises. Save this exact [SG/App source file](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js) as `app-shell.js` beside `round142/`. The harness verifies its SHA-256 and each exercise digest before use. Use Node, Playwright and Chromium with `AGENT` pointing to the Agent checkout. Optionally set `CHROMIUM` to the executable.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-144"
node "$round/test.mjs"
```

The [runner](test.mjs) reuses the pinned preview bridge, host preview branch and overlay methods with simulated file reads. REPRO confirms a baseline failure. PASS checks the in-memory trial. Append `dev`, `dev-fallback`, `focus` or `focus-fallback` for one copy.

To repeat the opener-only comparison, apply [the negative control](opener.patch) to a scratch copy. OPENER confirms focus incorrectly went back to the original file.

```bash
control=$(mktemp -d "$PWD/opener.XXXXXXXX")
cp "$round/"*.mjs "$control/"
patch --batch --fuzz=0 -d "$control" -p1 < "$round/opener.patch"
node "$control/test.mjs"
```

## Data and integration

The round 8 fixture matched both expected records. I repeated the round 142 regression on copies with the previous local observations as the baseline. All 148 Node tests, both eight-step practices and 20 local SGit reader sessions passed. Failed reads withheld totals, a successful empty listing showed zero and refresh recovered both tasks. Updating evidence alone to r3 invalidated both older proposals in both layouts. The ten observations matched byte for byte. The report passed 40 offline comparisons, 16 unavailable cases and four keyboard checks.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The harness models one app at a time, observes completed frame loads and tests replacement of the frame element. It does not cancel underlying reads or verify a reply racing a document load. Before adoption, the host owner should test simultaneous app frames, teardown during navigation and the actual host’s focus behavior. Physical phone speech and hosted persistence remain unverified. No shared host, viewer or live record changes.
