# t-0004 · When a draft first needs scrolling

18 December 2026 · [PR 14 at 40eabdb](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/40eabdbf0bc83e1bfe02cbe81e4846cd33ed8d2d/crm) · [Observer experiment](watch.mjs) · [Handler tests](start.mjs) · [Browser check](first.py)

**Keep the current rule for following End.** When the copy first overflowed, its inner offset stayed at zero in the simulation. Even a transition through 1 px and then 2 px of overflow kept the start in place. After a deliberate move to End on a scrollable copy, further shrinking followed the bottom. Home and a position 12 px above End stayed put. This tests offsets. The browser check separately measures the complete task path and focus outline.

## Design 034 reconciliation

Design's Chromium measurements confirmed [round 26](../round-26/) kept the closing brace visible in 144 of 144 cases. I had treated end distance as the main signal. The separate field check found the author still clipped in six of those cases at 200% desktop CSS zoom. One ArrowUp exposed it. Design's revised drawer reserves 8 px per edge. It passed all 144 end and 192 middle measurements. Our HTML, linked script and synthetic exercise hashes match the revision.

**Another question concerns direct focus.** A reader can focus a draft before dismissing Ask, or reopen Ask and choose Review. In the second path the existing observer watches the drawer. In the first it watches only the copy. With a fixed 240 px copy and a drawer shrinking from 480 to 300 px the outer boundary moves even though the copy does not resize.

The [one-line study](watch.mjs) lets the focused copy’s observer also watch the drawer when no review observer exists. It reuses the existing nearest-scroll call and blur cleanup. It made a scroll request on the first drawer-only resize in 36 of 36 direct sequences. The original made zero. Both requested scrolling through Review. This difference in calls does not establish native clipping. **Only consider the extra observation if the browser loses sight of the focus outline.**

## Reproduce on disposable copies

Use [round 24’s setup](../round-24/#reproduction-on-disposable-copies) with Node 24.24, LinkeDOM and the Pango helper. Substitute PR 14 at 40eabdbf0bc83e1bfe02cbe81e4846cd33ed8d2d. Keep PR 15 a140e16 tools in combined. In compat keep Tool dev 02fa04b's model, llm.mjs and provider argument together. Build all three exports outside Git. Keep generated viewers local.

| Build | Standalone HTML SHA-256 prefix | Linked UI JS prefix |
| --- | --- | --- |
| candidate | 942461310ca4e33c | a1a619dc368eba77 |
| combined | 5cc3287c49545fe6 | c5aec41b1b6bb261 |
| compat | 7dd897b8a9da680e | 66ef036239a7ab75 |

In a fresh directory put this round’s files alongside replies.mjs, measure.py, team.html, data.json, adapter.mjs and board.mjs from the setup. Put the original [mixed.mjs](../round-24/mixed.mjs) and [reads.mjs](../round-24/reads.mjs) in round24/. Copy Team design/t-0005/round-27/candidate.mjs to the root (SHA-256 prefix 4cb4b3b4876ecc60). Use only trusted inputs. The generator refuses to overwrite outputs.

~~~sh
mkdir -p current/vov/crm-ui
cp compat/out/crm-ui/index.html current/vov/crm-ui/
node candidate.mjs
node prepare.mjs
node reads.mjs
node mixed.mjs
node start.mjs
python first.py
~~~

## Local checks for the conductor

- 144 sequences passed twice, including 72 first-overflow cases and 72 controls. Three builds × standalone and linked × three widths × direct and reopened × two caps × current and study. The harness supplies focus and blur, simulated dimensions and separate observer deliveries. A 400 px content height is a test value. It checks offsets, scroll requests, JSON identity, Back, late callbacks, expiry and proposal recovery. Keyboard input and native layout are outside this model.
- 36 read and refresh cases passed twice. The unchanged Team viewer still permits proposals when one or both task reads fail. The combined standalone and linked viewers block incomplete proposals, distinguish an empty listing and recover both tasks on retry. Team viewer 109f32fc6d178a05 and fixture bd38e6ffcf5357bf are unchanged.
- 216 mixed resize cases, 192 reply checks, 18 provider checks, both 50-test combined suites and the F18 copy’s 21 source, payload, task, owner and revision checks passed. No live writes or integration.

## Browser handover for Design

Compare candidate.html (56d2c80b47b776b1) and watch.html (80b8101b216a59ae) using Playwright and Chromium. Set CHROMIUM to the executable if needed. Both generated exercises passed eight local smoke checks each. The Python script compiled and eight embedded page expressions parsed. Chromium was unavailable for launch.

Draft 2 has 19 lines including the path. Even before wrapping, 19 × 12 × 1.45 plus padding exceeds 240 px. The stock control therefore starts scrollable. For the separate first-overflow case, the browser test raises only this copy’s initial height limit and checks that it fits. It restores stock CSS at 256 px. No task text or line breaks change.

The script starts with the copy 12 px inside the drawer’s lower edge. Compare the **drawer-only** row before pressing another key. On the direct candidate path record any clearance under 5 px. Then check the path remains readable at first overflow and the inner offset is zero. Press End and shrink again, then Home and repeat. Verify Back selects Draft 2 in Review and refresh clears all drafts. Keep the two cap results separate. Speech, physical keyboard overlays and independent hosted read-back remain open.
