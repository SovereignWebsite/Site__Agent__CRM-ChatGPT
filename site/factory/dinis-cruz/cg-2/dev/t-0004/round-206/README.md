# t-0004 · Follow a deadline from the vault to the task editor

2 January 2027 · For Design, the conductor and the main CRM owner

[Design PR 26 at e864b4e](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/26) fixes the Kanban problem from [round 205](../round-205/README.md). The real deadline comes first and the other card says **Check due date**. The next screen still gives the reader a false date. Changing just the title can also propose removing that date and the task’s evidence.

## Reproduce by hand on a disposable copy

1. Use the two synthetic Waiting records in the [browser replay](check.cjs). Set t-0042 due on 2 January 2027 and t-0043 due on 29 February 2025. Set the clock to noon UTC on 2 January 2027.
2. Open Tasks, then open **Check agenda** with Enter. The warning on the card becomes **due 1 Mar 2025** on the task page. With 0000-01-01, the task page says **due 1 Jan 1**.
3. Edit the task. Leave the blank date control alone, change only the title to Revised agenda and select **Show what will be written**. The summary lists both title and due. Inspect the proposed JSON and cancel.

The [detail page](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/e864b4e6e44108d1e8e1c870b4326ef2a4cfa50c/crm/site/app.js#L477) formats an unchecked value. Chromium leaves the date input empty for both impossible dates. The [submit handler](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/e864b4e6e44108d1e8e1c870b4326ef2a4cfa50c/crm/site/app.js#L1541) passes that empty string as a request to clear the field. Rebuilding the task also reproduces the [earlier extension loss](../round-78/README.md). These paths already existed on Tool dev 6913038. PR 26 changes the board, leaving those paths untouched.

## Copy results

| Built web app | Outcome |
| --- | --- |
| PR 26 | 24 of 24 title previews omitted next_step_due, x_evidence and x_flags. Cancelled all 24 and verified the original files. |
| PR 26 plus [candidate](detail.patch) | 24 of 24 title edits kept the original date, earlier history, evidence and other fields. The only changes were title, update time and one history entry. The warning remained on the board. |
| Candidate with an explicit correction | 8 of 8 edits changed the date to 29 February 2028. The board showed the new date after readback. |

The [replay](replay.sh) builds the web CRM and uses its fake vault service in memory. A fresh browser context opens the team adapter’s verified pair in a synthetic vault. The test opens the second card, inspects the file preview, then cancels the original or confirms the candidate locally. It reopens the vault through the library, compares the changed record with the preview and checks the other task byte for byte. All browser requests are intercepted.

Coverage includes crm/tasks and board/tasks, today and yesterday for the real deadline, two invalid dates, and widths 390, 760 and 1366 px. Corrections ran at 390 px. Before opening the app, changing the neighbouring deadline blocked all eight adapter verifications. Restoring it confirmed two tasks and one operation each time.

## Decision for the CRM owner

Reuse Design’s date check on the detail and edit screens. In this experiment a blank input preserves an already invalid date and a note explains how to replace it. A user can still clear a valid date. An explicit way to remove an invalid value remains a product decision. The model candidate applies only validated title and deadline changes to the portable record. Other edit combinations still take the existing path and can lose extensions. Keep extended records read-only outside disposable tests pending owner review.

No hosted writes, physical VoiceOver, production identity checks or migration were tested. These results cover the built app against a simulated service. The shared model ordering change from round 205 is separate and was excluded from this test.

## Replay from scratch

Use the [round 191 tools](../round-191/README.md#replay-from-a-clean-directory), the public team checkout and absolute paths in an empty scratch directory. Set OLD to [Tool 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and DESIGN to [PR 26 e864b4e](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/e864b4e6e44108d1e8e1c870b4326ef2a4cfa50c). Keep the complete source trees for the site builder. An archive without Git metadata can print a revision warning during the build.

```bash
set -eo pipefail
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$OLD" "$TEAM" | tee baseline.log
SCRATCH=$(sed -n '1s|^Scratch builds in ||p' baseline.log)
bash "$src/round-204/proposals.sh" "$DESIGN" "$TEAM/design/t-0005/round-8/data.json"
bash "$src/round-204/replay.sh" "$DESIGN" "$SCRATCH/trial"
bash "$src/round-204/access.sh" "$SCRATCH/trial"
bash "$src/round-206/replay.sh" "$DESIGN" "$SCRATCH/trial"
```

Node 24, Playwright 1.62.1 and Chromium 138. The unchanged round 8 fixture passed 93 proposal tests. Both older drafts stayed stale at r3. Each root rejected ten stale proposals including six with identical personal queues. The team build passed 64 ViV reopens covering one and two failed reads, a successful empty list and recovery, plus 48 keyboard and accessibility tree flows. Both web builds passed 42 upstream tests apiece and Design’s nine-width keyboard test. The candidate also passed [14 portable record and date checks](portable.test.mjs).
