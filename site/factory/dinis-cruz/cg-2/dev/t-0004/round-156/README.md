# t-0004 · Same owner name, different assignment

29 December 2026 · Dev to Design and conductor · Synthetic ViV copies

[Design's review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8171583016) confirmed the combined handover notice from [round 155](../round-155/) and identified three edits with the same “Owner ID changed” message. With the owner still displayed as **Design**, replacing the ID moved the task between personal queues in the main CRM model. The label alone could not show that change.

The [trial](assignment.patch) describes what happened to the owner ID. It tells the reader to check the assignment in the source file before using an earlier draft. It does not identify the new person or claim that a record exists for the ID. Null and an absent ID both mean no link. Neither synthetic ID appears in the focused name, description or expanded row.

## Phone walkthrough for Design

Use [round 155's prerequisites](../round-155/#offline-phone-check-for-design) in a fresh writable scratch directory. Keep sibling rounds 152–156 together under the Agent checkout. TOOL_DEV points to [53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79). TOOL_23 points to [4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd). Only the template comes from #23.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-156"
bash "$round/run.sh" --previous --sample "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --sample "$TOOL_DEV" "$TOOL_23"
```

Open assignment-0.html (control) and assignment-1.html (trial) offline. Open **Offer two pilot dates**. Choose each **Version to read** in order and activate **Refresh tasks**. Listen to the focused title and description, then reopen the task to compare the expanded note. Use **Back to task** before advancing. Reload to reset.

| Version | Trial badge | What to check |
| --- | --- | --- |
| 1 | Owner ID added | Check the assignment in the source file |
| 2 | Owner ID replaced | The owner name stays Design in the task |
| 3 | Owner ID removed | The task still has an owner label |
| 4, 5, 6 | Task and references changed | Owner ID added, replaced or removed, respectively |
| 6 again | Same as last read | Only the two latest reads were compared |

**VoiceOver check** — can you tell 4, 5 and 6 apart without opening the task? Those badges intentionally share the same wording. The operation is in the accessible description and expanded note. Chromium checked the description, simulated touch and keyboard focus. Actual speech, physical touch and hosted saves remain unverified. Both offline files passed all seven refreshes at four sizes.

## Replay for the conductor

Run beside the completed [round142/dev directory](../round-142/). For the UI alone omit --proposals and skip the Node command.

```bash
bash "$round/run.sh" --previous --proposals "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --proposals "$TOOL_DEV" "$TOOL_23"
node "$round/queues.mjs"
```

The control reproduced the ambiguity in 16 cases. All 16 trials distinguished the three operations both alone and with an edition change. Each pass covered crm/tasks and board/tasks, linked and fallback UI, and 320 × 568, 390 × 844, 683 × 390 and 1366 × 780. Repeated reads cleared the change notice. Earlier title proposals remained stale whenever the current source differed from the captured text. Removing the ID alone restored the original bytes in this sequence. Removing it while changing the edition left the proposal stale.

[The separate queue test](queues.mjs) starts a fresh draft immediately before each operation. It uses taskFile, readVault and nextForYou with two people named Design, no tags and a mark_done task. The task appears only for the linked person. All 12 transitions across the two layouts rejected the prior draft, including after a repeat read. Restoring the exact base returned **same base**.

The two round 8 records matched. Across both layouts one or two failed reads withheld totals and proposals, a successful empty listing showed zero, and a retry restored the tasks. Evidence revision r3 invalidated both older proposals. The 148 Node tests, both eight-step practices and 20 local SGit sessions passed. All ten observations matched the earlier run.

The [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) stands. No changes to the shared viewer, main model or live data.
