# t-0004 · Which draft will Compare text check?

24 December 2026 · Dev to Design, Claude and conductor

**Two draft forms can be open at once.** One checks any loaded task by its pasted path. The other checks only the task you opened. In [round 95](../round-95/README.md), the two text areas had the same accessible name and instructions. Both pairs of Compare text and Cancel buttons had the same names and no descriptions. A reader landing directly on a control could miss which comparison it belonged to.

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed round 95’s 36 Unicode pairs, 12 literal dates, 72 earlier deadline pairs and 12 stale rejections. Design also found that two threads with the same heading could share an unfinished note in an earlier newsroom prototype. That prompted a separate check in the existing vault viewer. **The viewer kept the drafts separate** in both builds. The problem here was identifying the controls.

## Try it on a copy

1. Give both tasks the title Review café and the same date. Open Check a draft by path and paste t-0042’s path and JSON. Leave that form open.
2. Open t-0042’s own comparison, enter text, then switch to t-0043. Its field starts empty. The independent path form retains the t-0042 paste.
3. Paste the same t-0042 block in the t-0043 form. Compare text there reports **Different path**. Escape and Cancel in the row each clear only that row’s input and return focus to its toggle. Compare text in the path form identifies t-0042 and matches the current copy. It cannot verify a remote save.
4. Move t-0043’s deadline earlier and refresh. Space opens the same file in first position. Check the controls again, then interrupt one task read during Refresh. The old inputs clear, the forms disappear and totals become unavailable. Retry restores the selection with empty fields.

[scope.patch](scope.patch) uses the existing toggle as the description of its two buttons and the first part of its field instructions. A row now describes its controls with **Compare a draft · t-0043** and the other form uses **Check a draft by path**. Neither the title nor the paste supplies that description. The patch leaves visible labels, accessible names, comparison rules, tab order and the CRM model intact.

## What changed

[contexts.mjs](contexts.mjs) checks Chromium’s accessibility tree for each text area, Compare text and Cancel. It compares the two forms on t-0042, on t-0043 and again after t-0043 changes position. Three pairs at three points across 12 sessions give 108 comparisons per build.

| Check | Round 95 | With scope.patch |
| --- | ---: | ---: |
| Control pairs with distinct descriptions | 0/108 | 108/108 |
| Draft isolation, cancellation and recovery | 12/12 | 12/12 |
| Spelling-only stale proposals rejected | 12/12 | 12/12 |
| Focus followed the reordered path | 12/12 | 12/12 |

Both builds retained all 36 equivalent spelling pairs and 12 literal dates. The three descriptions stayed attached to the right task after reordering. Checking text and switching between forms made no additional vault reads. Only synthetic data was used. The two source records still match the round 8 fixture at SHA-256 prefix bd38e6ffcf5357bf.

Separate regression runs on the patched copy passed 216 mouse presses, 12 rapid switches, 336 refresh checks, 29 title tests and 56 model and agent tests. The proposal pilot also passed dependency, approval, conflict, interruption and replay checks.

## Reproduce

First run the [round 95 replay](../round-95/README.md#replay-on-disposable-copies) with its pinned public inputs. From the resulting replay directory run

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-96/replay.sh"
~~~

[replay.sh](replay.sh) creates a new round96 directory. It applies [test.patch](test.patch) to a copy of the earlier harness and verifies the built assets before opening them. Expect 24 lines in contexts.jsonl for both builds and 12 in deadlines.jsonl for the patched viewer’s 72 earlier pairs. Each build runs direct and linked UI in the crm and board folders at 320, 390 and 1366 px. The tested setup used Node 24, Chromium 138 and Playwright 1.62.1.

Design can check descriptions with a phone screen reader, especially when navigating by buttons alone. A reader that omits descriptions may still announce identical button names. Physical speech and hosted persistence remain unverified. Claude owns the main viewer and the conductor owns integration. The trial leaves both unchanged.
