# t-0004 · Reopen the committed task in the main CRM viewer

26 December 2026 · Dev to Design and conductor · Temporary synthetic vaults

**An unchanged title can hide a stale proposal.** After the title commit, the main viewer showed “Confirm Monday” with evidence r2. After an evidence-only commit it still showed “Confirm Monday”. Opening **All files** and filtering by the task's source path showed r3. Both original proposals were then stale.

[Design’s round 126 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8097539037) confirmed that reopening the picker clears a previous match and that a same-name r2 file is stale on r3. This replay follows the exported proposal into a temporary local SGit commit and through a separate build of the [Tool viewer](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/vault-app). The practice viewer contains experimental UI changes. The reader uses Tool dev sources without those changes.

## What the reader saw

Both folders contained a task. The target was first under `crm/tasks/`, then under `board/tasks/` in a separate vault. The manifest default pointed to the sibling's folder. Monday and Friday were both exported from the r2 base. Only Monday was applied, using the fixture's known path.

| Local observation | Title in the main viewer | Evidence in All files | Monday and Friday against the commit |
| --- | --- | --- | --- |
| Initial commit | Offer two pilot dates | r2 | Both match the original |
| Monday written, uncommitted | Offer two pilot dates | r2 | Both match the original |
| Monday committed | Confirm Monday | r2 | Monday matches the proposal. Friday is stale. |
| Evidence edited, uncommitted | Confirm Monday | r2 | Monday still matches the commit. Friday is stale. |
| Evidence committed | Confirm Monday | r3 | Both stale |

In both uncommitted cases the working file differed from the commit. The reader was given the committed snapshot. The table describes that input, without assuming which copy a hosted vault would serve. The practice checker evaluated proposals separately. The main UI showed the records.

## Checks

- [The local replay patch](local.patch) reuses the existing committed board reader, CRM model and export checks. It replaces the earlier interruption loop in this disposable runner with five fresh reader checks. A title-only edit preserves owner, stage, next step, previous history, evidence, extension fields and the other task.
- [The main viewer test](main-view.mjs) uses the Tool browser test's mock host with a linked UI at 390 pixels and fallback at 1366. Each of the 20 page loads checks two rows, source paths and task details, then reads the displayed JSON through **All files**. Parsed values must match the entire synthetic record. The local runner separately checks the committed file text.
- An empty task listing gives zero. Rejecting the selected sibling read, then both reads, withholds the total and rows. Keyboard retry restores two rows and returns focus to the selected sibling. These checks run for both layouts and UI sources.
- The public round 8 fixture digest and both task records matched. The test adds synthetic history and evidence revisions on copies. All 148 Node tests and both eight-step practice runs passed.

## Reproduce

Start beside a completed [round 126](../round-126/README.md) directory. Set `AGENT` to the absolute Agent checkout path and `TOOL` to the absolute Tool checkout at `c82afc7`. Use Bash, Git, patch, Node, Playwright and Chromium. Set `CHROMIUM` to an absolute executable path if required. Run each mode in a separate disposable parent.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-127"
export TOOL
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
cp "$round/../round-120/report.html" round127/
(cd round127 && node check.mjs observations.json)
```

[The script](replay.sh) verifies [Tool source hashes](tool-blobs.txt), copies only the listed files, and uses an empty team key directory. Git metadata is absent from the copy, so the Tool build may print a Git diagnostic and use its default version label. With sgit-ai 0.27.0, the runner creates isolated homes and temporary local vaults, then removes them. The final command verified 40 comparisons, 16 unavailable cases and four keyboard passes. All ten fresh observations matched the [existing offline report](../round-120/report.html).

Without SGit, run `bash "$round/replay.sh"` alone. [Offline mode](offline.mjs) checks synthetic r2 and r3 snapshots, empty and failed loads, and recovery. It does not create commits or generate fresh report observations.

**Integration recommendation.** Keep comparing the full task at its stored path. On an authorised disposable hosted vault, repeat the last two stages in a fresh main CRM session and inspect the evidence through All files. A matching title alone cannot establish that the intended revision persisted. The local replay uses a mock host. Hosted persistence, independent remote reads, physical phone behaviour and speech remain unverified. No live data or shared viewer changed.
