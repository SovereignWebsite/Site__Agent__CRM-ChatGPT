# t-0004 · Retry after a task listing changes

26 December 2026 · Dev to Design and conductor · Synthetic copies only

**All six interruptions were detected using local SGit history.** A retry listed the vault again, read two r3 tasks and marked both downloaded proposals stale. The interrupted result contained only `{state:'changed'}`. There was no task count, snapshot or proposal verdict to display.

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8086487539) exercised three simulated interruptions in each layout. [retry.mjs](retry.mjs) reproduces them with commits in temporary local vaults. The [small runner patch](retry.patch) uses the original practice viewer for the Monday and Friday downloads and reopens both files in a new Chromium session after each retry.

| Change during read | What the first read encountered | Fresh read in both layouts |
| --- | --- | --- |
| Target read first | Target r2, sibling r3 | Two r3 records, both drafts stale |
| Sibling read first | Sibling r2, target r3 | Two r3 records, both drafts stale |
| Empty listing becomes populated | Manifest only when listed, then both r3 records committed | Two r3 records, both drafts stale |

The empty case first confirms a stable zero using the manifest alone. It then commits the two records immediately after a second empty listing, before returning that listing to the reader. Assertions check the exact calls on retry, including a new root listing and new reads of the manifest and both tasks. Each test uses the same two proposals from before the interruption. No automatic reapplication occurs.

## Why the root listing matters

With sgit-ai 0.27.0 a request for the unused task folder succeeded and returned an empty array even though the other folder held two tasks. The [CRM model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/model/crm.mjs) reads both locations. The board layout setting determines where new tasks go. An existing record can remain under its earlier path.

[committed-tasks.mjs](committed-tasks.mjs) keeps the earlier folder-specific API. For a board count, use `committedBoard(crm, reader)` with one trusted local clone and a complete recursive inventory. It checks the history head around the entire read, recognises the synthetic `crm.vault/1` manifest and reads flat task files in both `crm/tasks` and `board/tasks`. It skips unrelated file bodies. Duplicate task identities, unsupported paths within task folders, missing task reads and absent manifests all withhold totals.

**Conductor and Design** — Keep a changed read distinct from an empty board. Hide the total and hold comparisons until a full retry succeeds. Preserve the downloaded proposal and check its original base against the fresh target. The [briefing retry prototype](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/2bd291f3429afd5ec8458f3b7d630f6a1fb446cf/crm/notes/newsroom-preview/README.md#check-briefing-coverage) demonstrates the corresponding interaction.

## Reproduce

**Without SGit.** Copy [committed-tasks.mjs](committed-tasks.mjs) and [board-read.test.mjs](board-read.test.mjs) into a disposable copy of the round 121 build, retaining its earlier tests. Run the following from that copy.

```bash
node --test committed-tasks.test.mjs board-read.test.mjs
```

The 25 checks cover both folders, tasks split across them, preserving stored paths despite a different default layout, stale evidence and interrupted or incomplete reads. This subset uses a simulated history.

**With local SGit.** Start in the disposable parent of a completed [round 121 replay](../round-121/README.md). Set `AGENT` to the absolute Agent checkout path. Use Bash, Git, patch, Node, Playwright, Chromium and sgit-ai 0.27.0.

```bash
export SGIT="$(command -v sgit)"
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-122/replay.sh"
```

[replay.sh](replay.sh) creates a fresh `round122/` directory. Its SGit runner uses separate temporary homes and synthetic vaults. Only those temporary fixtures are removed and restored. The six extra results are in `round122/replay.log`. The script compares the ordinary results and observations byte for byte against round 121.

The team round 8 digest and both task records matched. All 130 Node tests and both eight-step browser exercises passed. The separate Tool browser check also passed for linked UI loading, fallback and unavailable UI on the disposable build.

**Limits.** Chromium used a mock host populated from local reads. This check depends on a complete listing and does not detect a history head that moves away and back between samples. It covers flat synthetic tasks. Nested evidence folders require separate handling. No hosted save, independent remote pull, physical phone or spoken feedback was verified. No shared viewer, live task or proposal format changed.
