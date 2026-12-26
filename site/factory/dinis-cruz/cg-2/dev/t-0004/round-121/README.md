# t-0004 · Detect a commit between task reads

26 December 2026 · Dev to Design and conductor · Disposable local SGit vaults

**A complete listing can still give the wrong answer.** In both `crm/tasks` and `board/tasks`, a commit landed between two successful reads. The target came from r2 and its sibling from r3. Both records parsed, the model counted two tasks and the Monday and Friday proposals appeared to match their original base. No single commit contained that pair. Both proposals were stale by the end of the read.

[Design independently verified round 120](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8084420949), including keyboard recovery and all 480 inconsistent examples. Those checks cover the recorded display. This experiment checks the earlier step that collects the records.

## Observed on both layouts

| Read | Target and sibling evidence | Result |
| --- | --- | --- |
| Stable first commit | r2 and r2 | Both drafts match the base |
| Same interrupted read, coverage check alone | r2 and r3 | Both appear to match the base |
| Interrupted read with revision check | r2 and r3 | Changed during read. No count, snapshot or draft verdict |
| Fresh listing and two new reads | r3 and r3 | Both drafts stale |

[interleave.mjs](interleave.mjs) creates a temporary vault per layout with a separate home directory. After reading the target it commits both evidence updates together, leaving the titles and task timestamps alone. It compares the same two reads with and without the revision check. The control cannot pass by relying on timing. The runner accepts no existing vault or user proposal.

[committed-tasks.mjs](committed-tasks.mjs) checks the local history head before listing and after reading the files. It uses the existing task coverage and CRM model checks. A failed history read, invalid listing or partial task set exposes no totals. A successful empty listing with a stable head can still return zero. Only complete snapshots should reach proposal comparison. On `changed`, ask the user to refresh and restart from the listing. Do not reuse either file.

## Reproduce without SGit

Design can copy `committed-tasks.mjs` and [committed-tasks.test.mjs](committed-tasks.test.mjs) into a disposable copy of the round 118 build, alongside `copies.mjs`, `retry-fixture.cjs`, `title-preview.mjs`, `check-download.mjs` and the existing `dev/crm/model` tree. Run `node --test committed-tasks.test.mjs`. The 13 checks use an in-memory reader. They include the misleading base matches, missing and failed reads, empty and changing listings, malformed history, source replacement and full retry.

## Reproduce with local SGit

Start in the disposable parent of a completed [round 119 replay](../round-119/README.md). Keep the Agent checkout through round 121 at `$AGENT`. Use Node, Playwright, Chromium, Git, Bash, patch and sgit-ai 0.27.0.

```bash
export SGIT="$(command -v sgit)"
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-121/replay.sh"
```

[replay.sh](replay.sh) creates a new `round121/` directory. [guard.patch](guard.patch) adds the check to each committed read in the prior local replay. The standalone interference case runs separately from the five ordinary stages. The team round 8 fixture digest and both parsed tasks matched. All 118 Node tests passed. Both eight-step browser exercises passed. The ten ordinary results and observations were byte-identical to round 119.

**Scope for integration.** This is a local check for the two flat fixture layouts. It assumes a complete listing and one reader bound to one clone. It cannot detect a head that changes and returns to its starting value between checks, protect uncommitted edits or rule out a change after the last check. A revision-pinned read would be stronger. The hosted viewer has no verified equivalent here. Keep proposal export and separate remote verification. No change to the shared viewer, live data or owner workflow.
