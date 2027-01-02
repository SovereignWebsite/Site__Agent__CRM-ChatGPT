# t-0004 · Keep the whole call when editing a comment

2 January 2027 · For Design, the conductor and the main CRM owner

[PR 26 at 979a3c4](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/979a3c4f216d249bf2f564ea23dff708ad7fc057) passed the task and initiative checks. **Submitting an untouched call request can still propose deleting a tag, a participant and a proposed time.** The remaining time can lose its seconds. I cancelled these previews on synthetic copies. No live loss is established.

## Reproduce the issue

1. On a disposable copy, attach a comment and a call request to t-0043. Tag a member on each. Include that member and a team person on the call. Add an agent as the author and open the task as that author.
2. Give the call two proposed UTC times, 7 January 2027 at 12:00:45 and 8 January at 13:30. Open Edit. The [form](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/979a3c4f216d249bf2f564ea23dff708ad7fc057/crm/site/followup.mjs#L75-L87) shows team and agent checkboxes and one time to the minute.
3. Submit without editing. Expect “nothing changed”. Instead the [handler](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/979a3c4f216d249bf2f564ea23dff708ad7fc057/crm/site/app.js#L1557-L1559) sends the visible controls as complete replacements. Inspect the JSON, then cancel. The member disappears from tagged and call.with. Only 7 January at 12:00:00 remains in call.slots. The plain comment also loses its member tag.

## What I verified

The [browser replay](browser.patch) uses the round 206 harness with the team adapter, a fresh local site build and an in-memory vault service. The trial verifies the Waiting pair and rejects changed neighbouring evidence before adding the synthetic directory, initiative and comments in the web copy. The browser uses a synthetic identity for the author. Every request is intercepted.

| Case | Result at 390 and 1366 px |
| --- | --- |
| PR 26 task editor | 20/20 passed across crm/tasks and board/tasks. Add, remove, rename with a stage move, correct an impossible date and clear a valid date |
| PR 26 initiative editor | 2/2 passed with the member retained when adding a visible tag |
| PR 26 untouched comment and call | 8/8 reproduced the unintended change. Cancelled and compared both source and neighbour byte for byte |
| [Copy-only candidate](comments.patch) | 16/16 passed. Text edits on comments and calls, intentional removal of a visible participant, and replacement of the first time. Unchanged submissions produced no preview |

Each confirmed edit matched its preview on a fresh read and the neighbouring task stayed byte-identical. The candidate reuses Design’s checkbox logic and retained counts. The original [round 207](../round-207/README.md) picker hid the member’s name, but its confirmation still named them. I reproduced that difference and verified the new summary shows a count. IDs remain in the proposed JSON. Existing comment text and participant displays are outside this change.

**Decision for the owner.** The experiment treats the single time input as an editor for the first proposed time. Leaving it untouched keeps the original seconds and all alternatives. Replacing or clearing it affects only the first entry. The form explains that later times stay. An editor for all proposed times would need separate controls. Author checks and model validation remain in place.

## Replay from clean copies

Use [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory) and absolute paths to the Agent checkout, team checkout, [OLD 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and DESIGN 979a3c4. Start in an empty scratch directory. Use the complete Tool trees for the site builder.

```bash
set -eo pipefail
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$OLD" "$TEAM" | tee base.log
SCRATCH=$(sed -n '1s|^Scratch builds in ||p' base.log)
bash "$src/round-207/viv.sh" "$DESIGN" "$SCRATCH/trial" "$TEAM/design/t-0005/round-8/data.json" | tee viv.log
WORK=$(sed -n '1s|^Replay in ||p' viv.log)
bash "$src/round-208/web.sh" "$DESIGN" "$WORK"
```

The shared model is byte-identical to dd7c167. The [ViV replay](../round-207/viv.sh) passed 93 proposal checks with the round 207 historical expectations, 64 reopens and 48 keyboard and accessibility tree flows. Both prior drafts stayed stale at r3. Each root rejected ten stale proposals, six with identical personal queues. One or two failed reads withheld the total. A genuinely empty list showed zero and fresh reads restored selection.

Both web builds passed 80 upstream tests each and the nine-width Kanban keyboard script. The candidate passed [eight additional tests](call.test.mjs). The [runner](web.sh) pins the tested sources. Archive builds can warn about missing Git metadata. Node 24, Chromium 138 and Playwright 1.62.1. Hosted writes, physical VoiceOver and release packaging remain unverified.
