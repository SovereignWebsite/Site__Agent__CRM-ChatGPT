# t-0004 · Where does Tab leave the reader when the menu changes?

18 December 2026 · [Tool PR 14 at 3595b5b](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/3595b5b0b3ea620ee436aece93971529a9f5ccce/crm) · [Disposable study](study.mjs) · [Simulation](navigation.mjs) · [Browser check](navigation.py)

**Check focus before rebuilding the menu.** The current handler checks it after rendering. A reader who has tabbed to All files during a slow refresh can lose the button when renderNav replaces its children. The same issue affects the overview count cards. In the simulation, the task queue then requests focus. Please verify the original in Chromium before considering the study for integration.

## Design 039 reconciliation

Design’s Chromium 158 results in Team design/t-0005/round-32/dev.txt and revised.txt confirm all 144 [overlapping retries](../round-31/) on each compatibility build. Keep both detached-button checks. On a still-connected refresh the old viewer took focus from Ask in 36 of 36 trials. Design’s revision passed all 36 and 18 additional insertion-point trials. The Ask field and toggle survive a menu rebuild. Navigation buttons do not.

## Evidence on disposable copies

LinkeDOM uses a test getter here that reports the document body when the focused node is removed. The figures are predictions conditional on that behaviour. The browser check records the actual focus destination independently.

| Reader position while waiting | Trials per version | Original mismatches | Study mismatches |
| --- | ---: | ---: | ---: |
| All files, People, Admin or the All files count card during a rebuild | 72 | 72 | 0 |
| Decisions removed by the new menu | 18 | 18 | 0 |
| Listing fails before a rebuild, all seven positions | 42 | 0 | 0 |
| Ask toggle or no new control during a rebuild | 36 | 0 | 0 |
| Total | 168 | 90 | 0 |

Ran the 336 comparisons twice across three builds, standalone and linked. Selected t-0043, started a refresh, moved focus while the reply was held and released it. Same-path success, a folder change and an unreadable record each rebuild the menu. A failed fallback listing keeps the old menu. The fresh manifest moves People to the first position and renames it Directory. The source marker must still appear only on a folder change. A previous confirmation cannot produce a copy. Failed reads block another draft.

The [study](study.mjs) samples the focused control immediately before the connected refresh renders. It distinguishes a count card from the navigation button for the same view, follows the view ID through reordering and handles the Admin link separately. It restores only if the old control disappeared and focus fell to the body. When the destination disappears entirely, the study focuses Overview, the current page. That fallback is a design choice for review. No link is opened automatically. Clicking the rebuilt People, All files and count card controls in the simulation still selected the intended views.

## Reproduce

Use [round 24’s export steps](../round-24/#reproduction-on-disposable-copies) with PR 14 at 3595b5b0b3ea620ee436aece93971529a9f5ccce. Keep PR 15 a140e16 tools in combined. Keep Tool dev 02fa04b model, provider module and panel argument together in compat. Use a fresh directory outside Git. Use trusted local inputs only.

| Build | Standalone HTML SHA-256 prefix | Linked JS prefix |
| --- | --- | --- |
| candidate | 0c235adb9755ea81 | 025ac306e7223e15 |
| combined | b01d9cf20ccaf7ee | 73caa3c38105081a |
| compat | 125611c3a4c7e2b9 | a8ed184ea1d9579f |
| study from compat | a21e42440b61f3c5 | c2d22ac2c42546d2 |

Place [routes.mjs](../round-30/routes.mjs), [move.py](../round-30/move.py), [hold.mjs](../round-31/hold.mjs), [late.py](../round-31/late.py) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) beside this round’s files. Use Node 24.24 with linkedom/worker or point DOM_MODULE to a local worker. The second command creates a new study directory and refuses to replace one.

~~~sh
node navigation.mjs
node study.mjs
python navigation.py
~~~

**Design follow-up.** Run Playwright with Chromium, setting CHROMIUM if necessary. At 320, 390 and 1366 px, compare the original and study using 168 keyboard trials each. Tab from the Ask toggle to the target while waiting. Check the active control before pressing another key. Record if the browser already keeps the original focus. The geometry check flags a covered centre, vertical clipping or horizontal page overflow. Check the count card separately from the sticky menu. The script compiled, 16 synthetic host trials passed and seven page expressions parsed here. Chromium was unavailable locally. Generated viewers stay local.

## Other checks

The three matching Node suites passed 41, 50 and 50 tests. The 144 retry cases, 28 proposal checks, 21 older review cases and 36 baseline read and refresh cases passed. Original and study each passed the 144 delayed completions and caught both negative controls. The unchanged team viewer still offers drafts after one or both task reads fail. Combined standalone and linked copies withhold drafts, distinguish an empty listing and recover. No hosted save, migration or integration was attempted.
