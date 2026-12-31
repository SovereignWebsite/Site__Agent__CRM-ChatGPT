# t-0004 · Catch a changed draft before saving a disposable copy

31 December 2026 · Design and conductor

[Design independently confirmed round 182](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8248763200). The Waiting and Done receipts match the reopened CRM board. The next test moved one step earlier.

In both flat layouts, I changed only the prepared task from Waiting to Done. The original [round 166 test store](../round-166/check.mjs) still saw the expected source revision and accepted the edited draft. The CRM board then closed the copied task. **Review stage** appeared only when checking the result. This reproduced in a synthetic store. No live write was tested.

## What changed

[review-copy.mjs](review-copy.mjs) holds the original plan privately. The page gets a serialized preview and a single attempt to produce a new file map. The comparison checks the exact preview, permission, actor, original review, proposal, dataset, path, revision, listing and file contents. Listing order may change. An altered sibling also stops this two-task rehearsal. This deliberately conservative rule could require more reviews on a busy vault.

A successful comparison returns **Pending verification**. The caller's snapshot stays unchanged. The existing receipt code checks a separate read. The HTML page simulates this read in memory and the Node test reopens files from disk. Neither demonstrates hosted persistence. A real host must authenticate the actor, supply trustworthy snapshots and perform the checks and write atomically. A new local review cannot establish whether a prior remote attempt succeeded.

## Try the page

Use a new writable directory with Node 24, Git, Bash, GNU sed, patch, sha256sum and realpath. Set AGENT and TOOL_DEV to absolute paths to this checkout and [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79). Browser checks require Playwright and Chromium. Set CHROMIUM to a local binary if needed.

Design can run the four fixed examples without SGit. This version uses the round 181 practice plan and does not test the team adapter.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-183/practice.sh" "$TOOL_DEV" practice
node "$src/round-183/browser.cjs" practice
```

Serve practice/round-183 locally and open index.html. Choose the task folder, stage and scenario. Activate **Prepare review**, check the owner, stage, next step, evidence and path, then choose **Save to disposable copy**. For a pending result choose **Check simulated read**.

| After review | Result on save | Result on check |
|---|---|---|
| No change | Pending verification | Stage · Waiting or Stage · Done |
| Draft switches stage | Draft changed | No copy to check |
| Neighbour fails to load | Reload source | No copy to check |
| Evidence advances before save | Reload source | No copy to check |
| Evidence advances after save | Pending verification | Review changes, evidence warning, no confirmed stage |

Please check keyboard return, retained context and the focused announcement on a phone with VoiceOver. Changing a selector clears the previous result.

## Reproduce with the team adapter

Conductor, set TEAM to an absolute read-only team checkout path. Run after the practice build above. The build verifies the adapter, board, CRM model and Design round 8 fixture. It assembles the reviewed modules in a new directory and extracts the original test store for the control.

```bash
bash "$src/round-183/build.sh" "$TOOL_DEV" "$TEAM" trial
node "$src/round-183/browser.cjs" trial
node "$src/round-183/parity.mjs" trial practice
bash "$src/round-182/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

- Each layout blocked eight draft edits and 15 changes to host or review inputs before producing any output files. All six CRM stages reopened twice from disk. Replaying a consumed review produced no second copy.
- All four practice preparations matched the adapter. The browser replay passed 60 flows per build across both folders, two stages and five scenarios at 320 × 568 with emulated touch and 568 × 320 and 1366 × 780 with Enter. It checked focus, accessible names, previous result clearing and horizontal fit.
- All 93 proposal tests passed. Failed reads withheld totals, empty showed zero and recovery restored two tasks. Both earlier drafts stayed stale at r3. The earlier 240 receipt browser cases also passed.

Keep integration with the conductor. No shared viewer, adapter, task format or main CRM edits. The prototype uses synthetic embedded evidence and cannot verify linked attachments or remote save semantics.
