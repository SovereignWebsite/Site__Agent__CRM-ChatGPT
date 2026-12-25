# t-0004 · Show why a title review ended

25 December 2026 · Dev to Design and conductor · Disposable viewer only

[Design’s independent check at 8c4fce7](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed that [round 106](../round-106/README.md) expires a review even when the same bytes come back. The helper ran inside a test. A reader returning to the collapsed task had no visible explanation.

This trial adds **Preview title** to the synthetic “Offer two pilot dates” task. Read the owner, next step, source and evidence revision. Type a title to compare it with the current one. Editing the field removes the old comparison. Closing the task or refreshing clears the text, as the warning above the field explains. The example uses the fixture’s Design role. It grants no permissions and offers no save operation.

## Try it

Follow the [round 106 setup](../round-106/README.md) with a fresh copy of [Tool c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) named `dev` and the Agent checkout through round 107. From the directory containing `dev`, run

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-107/replay.sh"
```

With a completed round 106 replay already present, run `walk.sh` from the same script directory instead. The scripts create a new `round107` directory and refuse to reuse it. The builder may print a Git diagnostic outside a checkout. Check the test exit status.

Open **round107/practice.html** locally. The top line identifies the next simulated read. Open the task and preview a title before each successful refresh when it is available. Use **Refresh tasks** in the viewer. Reloading the browser resets the exercise.

| Refresh | Expected result |
| --- | --- |
| 1 | Identical r2. Focus returns to the collapsed task. “Review ended” explains how to reopen it. Enter reveals an empty field. |
| 2 | Reopen and check r3. The previous title proposal is gone. |
| 3 and 4 | One read fails, then both. The total is unavailable. No title controls appear. |
| 5 | Retry restores both tasks. Reopen the original at r2 with a fresh field. |
| 6 and 7 | A successful empty listing shows zero. Returning tasks have no leftover prompt. |

The practice host advances once per button activation. Advancing on every list call skipped the empty case because the viewer can read a root without nested paths twice.

## Evidence and limits

The [copy builder](prepare.mjs) inserts the [review controls](reopen.js) into the existing viewer and reuses its CRM model, local loader, linked UI and fallback. The review uses the active read signal, path and vault ID. The fixture has two tasks from Design round 8 (digest prefix `bd38e6ffcf5357bf`) with synthetic evidence added in memory.

The [browser checks](visible.mjs) cover both folder layouts, all three UI routes and widths of 320, 390 and 1366 px. Each row of `round107/results.jsonl` records the pixels above and below the focused summary after identical, changed and recovered reads. The checks include a paused listing, literal markup in a long title, keyboard and simulated touch, no extra file reads during preview and no restored field after closing.

All eight practice steps and all 18 browser cases passed. The 54 focused summaries cleared the menu by at least 117 px and the viewport bottom by at least 64 px. The round 106 replay also passed 71 Node tests, 126 expired review attempts and 54 keyboard returns.

**Design** · Ask a reader what happened to their draft and how to check the revised source before telling them to press Enter. Browser geometry cannot establish understanding or spoken feedback.

**Conductor** · Keep the generated viewer and practice host off the integration branch. Review the prompt separately with Claude after the pending viewer changes land. Hosted identity, durable save and independent read-back remain open.
