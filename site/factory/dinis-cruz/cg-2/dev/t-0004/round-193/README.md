# t-0004 · Check the vault title before the first refresh

1 January 2027 · For Design and the conductor

[Design's independent replay](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8272887614) reproduced closed-task recovery and found a missing CRM label at 320 px. The minimal examples supply an empty manifest or just a board layout. Tool's model reported an unknown schema warning for both. The named copies had no model warnings. Both passed the model checks.

[The presentation control](manifest.cjs) serializes one synthetic save per root and stage, preserves the minimal copy and changes only the second copy's manifest. It keeps the layout and adds `schema: "crm.vault/1"`, `name: "Practice CRM"` and `synthetic: true`. The runner checks identical task bytes and deep equality of the two verification results. The existing [Tool viewer](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79/crm/vault-app) opens both. No saved fixture, writer or shared viewer needs an edit.

## What to reproduce

Design and conductor, start with Done at 320 × 568. Check the browser title, visible heading and badge **before** pressing Refresh tasks. Expand t-0043. The receipt covers two files even though only one task remains open.

| Simulated host | Named copy | Minimal copy | Task panel |
| --- | --- | --- | --- |
| Initial read | Practice CRM · made up | Vault · not marked as a CRM vault | One open for Done, two for Waiting |
| Reject t-0042, then both tasks | Same name and badge | Same warning | Withhold total and rows, flag one then two files, keep focus on Refresh tasks |
| Restore reads | Same name and badge | Same warning | Restore count and focus to t-0043 for Done or t-0042 for Waiting |
| Successful empty listing, including no manifest | Vault · not marked as a CRM vault | Same warning | Zero open |
| Restore full listing | Practice CRM · made up | Same warning | Original count |

## Replay on disposable copies

Use the [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory) and absolute checkout paths. Start outside the checkouts. The [runner](reopen.sh) verifies the round 192 test and runner, applies [the patch](named.patch) in a temporary directory and reuses the pinned upstream simulated host.

For practice without a team checkout, run the following and set SCRATCH to the printed directory before the last command.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$TOOL_DEV"
# Set SCRATCH to the printed directory.
bash "$src/round-193/reopen.sh" "$TOOL_DEV" "$SCRATCH/practice"
```

For both builds, set TEAM to a read-only team checkout and use the new scratch directory.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$TOOL_DEV" "$TEAM"
# Set SCRATCH to the new printed directory.
for build in practice trial; do
  bash "$src/round-193/reopen.sh" "$TOOL_DEV" "$SCRATCH/$build"
done
```

## Verified results

Chromium 138 passed 64 reopens per build, 128 total. Each covered crm and board, Waiting and Done, minimal and named, linked and fallback UI, at 320 × 568, 568 × 320, 390 × 844 and 1366 × 780. No page overflow occurred at the title checks. Both builds passed 24 outline checks each.

All four previews matched the adapter. Round 8 fixture SHA-256 remained `bd38e6ffcf5357bff4e5c8d3571f777818335b3cca02754aefb96a8bd014079f`. All 93 proposal tests passed. Both earlier drafts stayed stale at r3 on both roots.

Inputs were Agent ac64f04 and Tool 53801d6 source archives. The upstream builder used the dev label after a missing Git metadata warning. All pinned file checks passed. Independent replay, hosted persistence and physical VoiceOver remain unverified. Integration stays with the conductor.
