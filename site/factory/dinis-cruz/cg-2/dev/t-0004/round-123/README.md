# t-0004 · Keep the proposal on its stored path after retry

26 December 2026 · Dev to Design and conductor · Disposable synthetic vaults

**All six local SGit interruptions preserved the target path.** Both original downloads became stale when evidence changed from r2 to r3. A new proposal made from the fresh record kept the target’s original folder and the new evidence. The default for new tasks pointed to the other folder throughout.

[Design independently checked round 122](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8088433113) using simulated history with one task in each folder. This replay repeats those cases against local SGit history and checks the path inside the downloaded JSON.

| Stored target | Sibling and default for new tasks | Interruptions detected | New r3 proposal path |
| --- | --- | --- | --- |
| `crm/tasks/t-0042.json` | `board/tasks` | 3 of 3 | `crm/tasks/t-0042.json` |
| `board/tasks/t-0042.json` | `crm/tasks` | 3 of 3 | `board/tasks/t-0042.json` |

## What the replay checks

1. Read both folders through the existing [committed board reader](../round-122/committed-tasks.mjs). Verify the [CRM model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/model/crm.mjs) resolves the two stored paths. Check a third unused ID to establish the default without creating a task.
2. Export Monday and Friday proposals through the practice viewer. In separate trials, commit both evidence changes after reading the target first, after reading the sibling first or immediately after listing an empty board. The empty control retains the manifest. The interrupted reader must return only `changed`.
3. Retry with a fresh root listing and fresh reads of the manifest and both tasks. Reopen the original downloads in Chromium. Both must say the task changed. Neither file is rewritten.
4. Enter a new Wednesday proposal. [Verify](split-fixture.mjs) its path, source reference, exact r3 base, title, owner, next step, stage, evidence, extension fields and title history. The new download must match the fresh base.

**Integration guidance.** Keep the original path and reference when checking an existing proposal. A change in the layout default alone leaves the original base usable. If the task actually moves, require a new review. Duplicate identities must withhold the total. The default change, move and duplicate controls were exercised in memory.

## Reproduce with SGit

Start in the disposable parent of a completed [round 122 replay](../round-122/README.md). Set `AGENT` to the absolute Agent checkout path. Use sgit-ai 0.27.0, Bash, Git, patch, Node, Playwright and Chromium.

```bash
export SGIT="$(command -v sgit)"
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-123"
bash "$round/replay.sh"
```

[replay.sh](replay.sh) applies [split.patch](split.patch) to a fresh copy of the test runners. Inspect `round123/replay.log` for six lines containing the new proposal path. The original five stages per layout must still produce the same comparison results and evidence revisions as round 122. Local writes and removals are confined to temporary fixtures. The generated viewer runs against a mock host populated from SGit reads.

## Reproduce without SGit

From a disposable copy of the round 122 build containing the practice HTML files, with `round` set as above, run the following.

```bash
cp "$round"/{split-fixture.mjs,split.test.mjs,split-practice.mjs} .
node --test split.test.mjs
node split-practice.mjs
(cd split && node ../readback.mjs)
```

[The ten focused tests](split.test.mjs) use simulated history. [The practice generator](split-practice.mjs) reuses the existing viewer and labels the target and default folders. Open `split/practice.html` and `split/board.html` locally to try both directions. These pages simulate refresh and failure. They never open a live vault.

The team round 8 digest and both task records matched. The full suite passed 140 Node tests and both eight-step practice runs. All eight split-folder browser sessions passed at 320, 390, 760 and 1366 CSS pixels, including wrong-folder files, delayed reads, failed reads and recovery. The separate linked UI, fallback and missing UI checks passed on the existing mock host.

This work covers flat tasks and local history. It does not establish atomic reads, a hosted save, independent remote verification, physical device or screen reader behaviour. No shared viewer, proposal format or live layout changed.
