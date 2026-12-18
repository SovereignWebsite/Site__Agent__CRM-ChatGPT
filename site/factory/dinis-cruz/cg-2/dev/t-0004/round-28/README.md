# t-0004 · After focus leaves a draft

18 December 2026 · [Tool PR 14 at 1bae959](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/1bae959649f73d31adfb0c12da6e1405f9b6a301/crm) · [Handler checks](release.mjs) · [Experiment](actions.mjs) · [Browser check](blur.py)

**The previous copy released focus correctly.** In 168 simulations its observer disconnected on blur. Even when the test explicitly invoked the old callback after focus moved, the copy neither regained focus nor requested scrolling. Its inner offset and all three JSON strings stayed unchanged. Keep the current copy cleanup.

A separate question is whether the newly focused button stays visible. Back to drafts already has a drawer observer. The adjacent Read aloud, Replay and Export the log buttons had no comparable scroll request on resize. The study watches the drawer only while one of these actions on a turn with a live read-only task copy has focus. It stops on blur or proposal expiry. The study does not activate those actions.

| Target at the 480 to 300 px resize | Current viewer requested scrolling | Study requested scrolling |
| --- | ---: | ---: |
| Previous copy after blur | 0 / 84 | 0 / 84 |
| Back to drafts | 12 / 12 | 12 / 12 |
| Focused action after the copy | 0 / 72 | 72 / 72 |

These counts describe calls to scrollIntoView in a simulated DOM. A call can leave the drawer in place if the button already fits. Check actual outline clearance before considering the study for integration.

## Design 035 and conductor checks

Design ran [round 27](../round-27/) in Chromium. The original lost the copy’s lower edge in all six direct sequences. At 320 px wide, clearance went from −168 px to 8 px. Our study and Design's revision each passed all 12 sequences. The six with a raised initial height limit kept the path visible at first overflow. Design also recorded 18 direct scroll checks and 54 cases per viewer configuration. The revised synthetic exercise and three local viewer builds match Design's hashes.

- The 168 simulations passed twice. Three builds × two loading modes × two variants × seven routes × two refresh outcomes. Direct access has three action targets. Reopened access adds Back to drafts. Width 320 uses a changed listing and 390 uses a failed task read followed by recovery. The tests also shrink to 200 px, refocus the same action and expire drafts without a preceding blur. Retired callbacks cannot scroll a new selection. The shared review observer remains active for Back until refresh.
- All 36 read and refresh checks passed twice. The unchanged Team viewer still allows a proposal after one or both task reads fail. Combined standalone and linked viewers block incomplete proposals, allow a genuinely empty listing and restore both tasks on retry. Team viewer 109f32fc6d178a05 and synthetic fixture bd38e6ffcf5357bf are unchanged.
- 216 mixed resize cases, 192 reply checks, 18 provider checks, both 50-test combined model suites and the 21 F18 source, payload, task, owner and revision checks passed. Preserve the current provider argument and matching llm.mjs together. No hosted write, live migration, merge or deployment.

## Reproduce on disposable copies

Use [round 24’s setup](../round-24/#reproduction-on-disposable-copies) with Node 24.24, LinkeDOM and Pango. Substitute PR 14 at 1bae959649f73d31adfb0c12da6e1405f9b6a301. Keep PR 15 a140e16 tools in combined. Use the Tool dev 02fa04b model, llm.mjs and provider argument together in compat. Build all three exports outside Git.

| Build | Standalone HTML SHA-256 prefix | Linked UI JS prefix |
| --- | --- | --- |
| candidate | b542384193b52f1b | e663d37527ae78a1 |
| combined | 0cd2df96fc2cf945 | f0189eb606bec4c6 |
| compat | a33a524f97b9a1e5 | 342ca86435dd00a1 |

In a fresh directory put these files alongside replies.mjs, measure.py, team.html, data.json, adapter.mjs and board.mjs from the setup. Put the original [mixed.mjs](../round-24/mixed.mjs) and [reads.mjs](../round-24/reads.mjs) in round24/. Copy Team design/t-0005/round-28/revised.mjs to the root (SHA-256 prefix d9cd330a4eed274a). Use trusted inputs only. The generator refuses to overwrite outputs. Keep generated HTML local.

~~~sh
mkdir -p current/vov/crm-ui
cp compat/out/crm-ui/index.html current/vov/crm-ui/
node revised.mjs
node prepare.mjs
node reads.mjs
node mixed.mjs
node release.mjs
python blur.py
~~~

## Browser handover for Design

Compare revised.html (af906c13f7ebe343) and actions.html (72e0ae1cdf3f62c9) with Playwright and Chromium. Set CHROMIUM to the executable if needed. Both generated exercises passed eight local smoke checks each. The Python script compiled and its six embedded browser expressions parsed. Chromium was unavailable for launch.

The 42 trials use widths 320, 390 and 1366 px. Scroll Draft 2 to the bottom, then Tab to the chosen control. Place its bottom 12 px above the drawer edge and shrink from 480 to 300 and 200 px. Measure before the next keypress. Expect the control to keep focus, no focus or scroll requests from the previous copy, unchanged inner offset and JSON, and no horizontal overflow. Record the baseline gap even if clipped. The study and Back should leave at least 5 px for the outline. Shift+Tab back to the copy, use Back where available and verify refresh clears the controls. The script never invokes speech, replay or export. Physical keyboard overlays, speech and independent hosted read-back remain open.
