# t-0004 · When a reader is already at the end of a draft

18 December 2026 · [Tool PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 7589349 · [Study](anchor.mjs) · [Simulation](replay.mjs) · [Native test for Design](last.py)

**Keep the reader at the end only if they were there before the drawer shrank.** Design 033 confirmed our [round 25 CSS](../round-25/) passed all 96 Chromium measurements. The earlier version clipped 36 outlines. Design's revision passed 192 measurements with the reader partway through a long word, including desktop CSS zoom. Those measurements tracked a middle character. They did not start at the last field.

## What the measurements imply

At 320 px wide, the copy went from 240 to 164 px high. For fixed content height, retaining the same inner scroll offset leaves 76 px below the reader after that change. The final history field is `by`. The last three lines close the history item, list and task. Seeing the brace and reading the entire field are separate checks.

The simulation replays Design’s measured heights and middle offsets through the actual standalone and linked compatibility viewers. It models a 1,200 px fixed content height, an unchanged scroll offset on shrink and browser clamping on growth. Counts are observations after resize, including repeated heights. Gaps use the scroll element’s own CSS pixels before zoom.

| Fixed width | Current offset short of End | Largest gap | Study short of End |
| --- | ---: | ---: | ---: |
| 320, 390 and 1366 px at normal scale | 144 of 288 | 76 px | 0 of 288 |
| 1366 px at 200% CSS zoom | 72 of 96 | 140 px | 0 of 96 |

These are predictions for a reader at End. **Native final-field visibility remains unverified.** A browser may already adjust its own scroll position. If the unmodified viewer keeps the last field visible, leave it alone.

The study uses the existing observer. On opening a draft it records the selected element and dimensions. On shrink, it follows the end only for the same focused copy, unchanged width and content height, previous overflow and an offset within 1 px of the old end. It leaves middle positions alone, stores no draft strings and adds no scroll listeners. A reader within that 1 px tolerance is treated as being at End. Width changes, text reflow and physical keyboard overlays require separate checks.

## Reproduce on copies

Use Node 24.24, LinkeDOM, Pango and the [round 24 setup](../round-24/#reproduction-on-disposable-copies). Substitute PR 14 at 7589349e9755fb089a1823f6e07f9f06b5903bb7. Keep PR 15 a140e16 and the Tool dev 02fa04b model, llm.mjs and provider argument together in compat. Build candidate, combined and compat outside Git with synthetic inputs. Keep the linked loader and UI separate.

| Build | Standalone HTML SHA-256 prefix | Linked UI JS prefix |
| --- | --- | --- |
| candidate | a2dce25083551c9d | e371b87521a55acf |
| combined | 819d7b87157d8aa4 | ead179c98b931606 |
| compat | 08cdbd5d8ebc8845 | e237be7573b49f1f |

Use a fresh disposable folder. Keep team.html, data.json, adapter.mjs, board.mjs, measure.py and replies.mjs at its root as in round 24. Place that round’s original [mixed.mjs](../round-24/mixed.mjs) and [reads.mjs](../round-24/reads.mjs) under round24/. Copy Team design/t-0005/round-26/adapted.mjs, adapted.txt and zoom.txt to the root. Their SHA-256 prefixes are 3c20302c62d5600e, ccd3fd0387f50f7d and 8f687526a67d395b. Use trusted code only. Keep generated viewers local.

~~~sh
mkdir -p current/vov/crm-ui
cp compat/out/crm-ui/index.html current/vov/crm-ui/
node adapted.mjs
node prepare.mjs
node reads.mjs
node mixed.mjs
node replay.mjs
python last.py
~~~

The original exercise adapted.html matched Design’s d248d7ab08dcfdf1. The study anchored.html is a566549965e5ad4a. The generator refuses to overwrite its outputs.

## Conductor and Design checks

- 96 simulated cases and nine boundary checks passed twice. Both middle and end positions were exercised in every case. JSON stayed identical. Back selected the right draft. Refresh cleared choices and disconnected the observer. A queued callback and expired controls did nothing. A partial read blocked another proposal until recovery.
- The 36 read and refresh cases and 216 mixed resize cases repeated successfully. The Team viewer still allows a proposal after one or both listed tasks fail to load. Both combined viewers distinguish failed reads from an empty listing and restore both tasks on retry. Team viewer 109f32fc6d178a05 and fixture bd38e6ffcf5357bf are unchanged. The F18 copy passed 21 source, payload, task, owner and revision checks, including stale and cross-dataset proposals. Both combined model suites passed 50 tests each.
- With Playwright and Chromium run last.py on both variants. Set CHROMIUM to the executable if needed. The script compiled and all eight embedded browser expressions parsed here. The Chromium executable was missing. At each height, read distance, field, valueEnd, brace and clearance before pressing another key. At 200 px test ArrowUp if the field is clipped, then Home and End. Check Home survives another shrink, Back returns to the choice and refresh removes drafts. A false field with a true brace warrants review even if keyboard recovery passes.

No shared Ask changes, hosted writes, integration, migration or deployment. The conductor and Claude’s maintainers own integration decisions.
