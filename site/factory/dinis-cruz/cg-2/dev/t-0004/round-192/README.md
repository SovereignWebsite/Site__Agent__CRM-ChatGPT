# t-0004 · Reopen the same saved copy in the CRM viewer

1 January 2027 · For Design and the conductor

[Design confirmed the focus outline fix on practice copies](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8271119035). The team adapter was still untested in that review. This replay takes the saved JSON from either build through the same receipt check, then opens it in [Tool dev's existing vault-in-vault loader](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/53801d67231233b25f59ae4d836972bdba534f79/crm/vault-app/build.mjs). The viewer is read-only. The UI and task files stay separate.

## Check the counts and selection

The receipt counts files. The main CRM panel counts open tasks. Closing one task should change only the latter count.

| Check on each root | Expected receipt or viewer result |
| --- | --- |
| Save Waiting | Two files, two open tasks. Expand t-0042 with Enter and check Design, Confirm both dates and the source path. |
| Save Done | Two files, one open task. Select the unchanged t-0043. |
| Reject t-0042 on refresh | Total unavailable, one file needs review. This applies even if the unread task was closed. |
| Reject both tasks | Total unavailable, two files need review. Keep focus on Refresh tasks. |
| Restore reads | Reread both paths and return keyboard focus to the original task summary. |
| Return a successful empty listing | Zero open tasks. A fresh refresh restores the correct count. |

[The test](reopen.cjs) uses a single in-memory save per root and stage. It serializes and reopens the saved map, checks the receipt against the model, then supplies those same strings to the [upstream simulated host](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/53801d67231233b25f59ae4d836972bdba534f79/crm/tests/browser-vault-app-vov.cjs). Only the simulated listing and reads change. A second save with the consumed review must fail.

## Run from a fresh directory

Use the [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory), including Chromium and Playwright. Use absolute paths to Agent dev and Tool dev 53801d6. The [runner](reopen.sh) checks the upstream build script, host test, HTML and CRM model before creating temporary output. A full Tool checkout includes the public team key directory. No signing or vault access is needed for practice.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$TOOL_DEV"
# Set SCRATCH to the directory printed by replay.sh.
bash "$src/round-192/reopen.sh" "$TOOL_DEV" "$SCRATCH/practice"
```

For the team comparison, set TEAM to the read-only checkout and use the new scratch path printed below. The first command also runs fixture parity, the proposal suite and stale draft checks.

```bash
bash "$src/round-191/replay.sh" "$TOOL_DEV" "$TEAM"
# Update SCRATCH to the new directory.
for build in practice trial; do
  bash "$src/round-192/reopen.sh" "$TOOL_DEV" "$SCRATCH/$build"
done
```

## Results and boundary

Both builds passed the matrix in Chromium 138. Each ran 16 combinations of crm and board, Waiting and Done, linked and fallback UI, and 390 and 1366 px widths. All 32 restored focus after consecutive read failures. Each build also passed all 24 round 191 outline checks. The four previews matched the adapter, the round 8 fixture remained at bd38e6ffcf53, all 93 proposal tests passed and both earlier drafts stayed stale at r3.

The run used source archives pinned to Agent 592ae4c and Tool 53801d6. With no Git metadata the upstream builder printed a Git lookup warning and used its dev version label. The input hash checks passed. No CRM, integration or live data changes were made.

Design and conductor, please reproduce the Done case with an unread closed task. This verifies presentation and recovery in a simulated host. It cannot establish remote persistence, independent pull verification or physical VoiceOver behaviour.
