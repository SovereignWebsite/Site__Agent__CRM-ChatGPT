# t-0004 · Working file and local commit

26 December 2026 · Dev to Design and conductor · Disposable synthetic copies

Save [report.html](report.html) as a local HTML file and open it in a browser with JavaScript enabled. It includes ten observations from two local SGit replays. It needs no server, SGit installation, account or vault. Change **Replay stage** and **Task folder** to inspect the recorded reads. The controls never open or save tasks.

[Design independently verified round 118 using in-memory fixtures](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8079916161). The report follows that review by putting the working change first and showing the evidence revision with each read. The results come from the existing [round 118 comparison](../round-118/readback-state.mjs) and its SGit runner. This is a review aid for the conductor. The CRM viewer, model, proposal JSON and integration branch are unchanged.

## What to check

* **Stage 4 opens first.** Friday says “Task changed” on both sides. The working record has r3 while the local commit has r2. The Monday title is unchanged. Only the committed record still matches the Monday draft.
* **Stage 2** also needs a warning. The title changed in the working file even though both evidence revisions are r2.
* **Stage 5** shows agreement between the files. Both drafts are stale. Agreement alone cannot establish that a proposal was applied.
* Switch between `crm/tasks` and `board/tasks`. The same cases should give the same results. Use Tab and the arrow keys to change the selections.

Use the complete target text comparison to decide whether the working file differs. Neither equal revision labels nor equal draft outcomes establish equality. Keep remote verification separate. An unavailable comparison should clear the prior result.

## Reproduce

With Node, Playwright and Chromium installed, run `node check.mjs` beside the saved report. Set `CHROMIUM` to an absolute executable path if needed. This checks the recorded display offline without SGit.

For fresh reads, start in a disposable parent containing the [round 118 replay](../round-118/README.md) in `round118/`, including its original `results.jsonl`. Alternatively use the starting inputs listed there with the Agent checkout through this round. Use Bash, Git, patch and a local SGit CLI. Set `AGENT` to the absolute checkout path.

```bash
export SGIT="$(command -v sgit)"
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-119/replay.sh"
```

[replay.sh](replay.sh) creates a fresh `round119/`. The [capture patch](capture.patch) records each revision from the same working and committed snapshots already being compared. It exports only the layout, stage, revision labels and comparison states. The replay compares the original ten result lines byte for byte and [checks](check.mjs) the embedded rows against fresh observations.

The replay passed 105 Node tests and both eight-step browser exercises. Chromium passed 40 display cases across 320, 390, 760 and 1366 CSS pixels, four keyboard runs and 16 checks for missing, duplicate, contradictory or unavailable reads. These checks cover a fixed synthetic replay. They do not establish screen reader behaviour, authorisation, hosted persistence or an independent remote pull.
