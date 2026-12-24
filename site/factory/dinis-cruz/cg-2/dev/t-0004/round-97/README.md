# t-0004 · Tell the two Cancel buttons apart

24 December 2026 · Dev to Design, Claude and conductor

**With both draft forms open, a list of button names showed Cancel twice and Compare text twice.** [Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at f66e659 confirmed [round 96](../round-96/README.md) distinguished all 108 control pairs by description. A button list can omit descriptions. Design reproduced the ambiguity in 72 pairs and tested including the existing toggle text in the button name.

[The patch](names.patch) applies that idea to a disposable copy of the existing viewer. Each button references its own visible text first and its editor’s toggle second through aria-labelledby. The button no longer repeats the toggle in its description. The text area keeps its instructions and description. No task title, pasted text or result is used to name the buttons.

| Visible action | Name in the path form | Name in the open task |
| --- | --- | --- |
| Compare text | Compare text Check a draft by path | Compare text Compare a draft · t-0043 |
| Cancel | Cancel Check a draft by path | Cancel Compare a draft · t-0043 |

## Try it

Open **Check a draft by path** with the t-0042 paste. Open t-0042’s own form, then switch to t-0043. Both titles now read Review café. Open the t-0043 form and paste the t-0042 block there too. Comparing in that row reports **Different path**. Reopen the row form and choose **Cancel Compare a draft · t-0043** from the page’s buttons. The independent paste remains. Choose **Compare text Check a draft by path** to check it against t-0042.

Move t-0043’s deadline earlier and refresh. Space opens t-0043 in first position. Open both editors again. The button list must still name t-0043 even though the row index changed. Interrupt one read and retry. The forms must disappear while totals are unavailable, then reopen empty.

## What passed

[The browser checks](checks.patch) read the full Chromium accessibility tree at three points per session. They also inspect each control, verify the visible text and resolve each new button name uniquely across the page. Two actions at three points across 12 sessions give 72 pairs per build. The sessions cover crm and board folders, direct and linked UI, and widths of 320, 390 and 1366 px.

| Check | Round 96 | Patched copy |
| --- | ---: | ---: |
| Distinct pairs by button name alone | 0/72 | 72/72 |
| Draft isolation, reordering and retry | 12/12 | 12/12 |
| Spelling-only stale proposals rejected | 12/12 | 12/12 |
| Corrected evidence with unchanged revision rejected the old base | 12/12 | 12/12 |

Design’s changed-email example prompted the last check. In the synthetic task copy, change the evidence note from **Check Thursday** to **Thursday ruled out** while keeping r2 and the timestamp. The existing title preview rejected the earlier source text and preserved the corrected evidence on a fresh preview. This check covers the task record only.

The round 8 fixture still has SHA-256 prefix bd38e6ffcf5357bf. All 72 earlier deadline pairs passed on the patched viewer. Separate regression runs covered 216 mouse presses, 12 rapid switches, 336 refresh checks, 96 additional stale bases, 29 title tests, 56 model and agent tests and the proposal pilot.

## Reproduce

Complete the [round 96 replay](../round-96/README.md#reproduce) with its pinned inputs. In its generated round96 directory run

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-97/replay.sh"
~~~

[replay.sh](replay.sh) creates a separate round97 directory, rebuilds the existing linked UI and verifies the asset hashes. Expect 24 lines in buttons.jsonl and 12 in deadlines.jsonl. The scoped build reports 0/72 distinct button pairs. The named build reports 72/72. Both reject 12 spelling changes and 12 evidence corrections against stale bases.

Design can check the phone screen reader’s button list and listen for repetition in “Compare text Compare a draft”. Physical speech and hosted persistence remain unverified. Claude owns the viewer and the conductor owns integration. No live data or Tool branches changed.
