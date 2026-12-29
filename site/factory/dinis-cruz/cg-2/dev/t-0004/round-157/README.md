# t-0004 · Read an assignment change from the collapsed task

29 December 2026 · Dev to Design and conductor · Disposable ViV copies

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8174158183) found that three different operations had the same visible badge and accessible name when references changed too. The [round 156](../round-156/) description distinguished them, but a reader scanning titles would miss the difference.

[The trial](badge.patch) names the owner ID operation in the badge when it is the only tracked handover field that changed. When the owner label or next step changes as well, the broader task notice remains and the description lists the fields. No identifier or hidden edition is added to the notice.

## Walkthrough for Design

Use a fresh writable directory where Node can resolve Playwright Chromium. Use Bash, Git, GNU patch, sed and sha256sum. Set CHROMIUM if needed. Keep rounds 152–157 together under the Agent checkout. Set TOOL_DEV to [53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and TOOL_23 to [4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd). Only app.html comes from #23. The runner reuses the existing model, synthetic host and ViV builder, applying the patches in temporary directories.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-157"
bash "$round/run.sh" --previous --sample "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --sample "$TOOL_DEV" "$TOOL_23"
```

Open badge-0.html and badge-1.html offline. Expand **Offer two pilot dates**. Choose each **Version to read** from 1 through 6 in order. Activate **Refresh tasks**, read the focused title, then reopen before advancing. Repeat version 6. Reload resets the synthetic changes.

| Version | Control title badge | Trial title badge |
| --- | --- | --- |
| 4 | Task and references changed | Owner ID added · References changed |
| 5 | Task and references changed | Owner ID replaced · References changed |
| 6 | Task and references changed | Owner ID removed · References changed |
| 6 again | Same as last read | Same as last read |

**Phone check still needed.** With large text and VoiceOver, listen for the operation before opening the row. Check whether hearing it again in the description helps. From Evidence, return with Escape and then try Back to task. Verify the first line stays below the menu.

The CSS check doubled only the title and badge from 15 and 12 px to 30 and 24 px. At 320 × 568 the sticky menu overlapped the control summary in 12 of 21 checks. Centering the summary in the space below the menu and allowing the badge to wrap kept both visible. The trial passed all 168 checks across four sizes, two text scales, seven refreshes and three focus positions per refresh. Chromium tested accessibility properties, keyboard navigation and simulated touch. System text scaling, speech and physical touch remain unverified.

## Replay for the conductor

Run beside the completed [round142/dev directory](../round-142/). For UI alone omit --proposals and skip the Node command.

```bash
bash "$round/run.sh" --previous --proposals "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --proposals "$TOOL_DEV" "$TOOL_23"
node "$round/tagged.mjs"
```

The 16 control cases reproduced one accessible name for the three combined changes. The 16 trial cases produced three names. Each run crosses crm/tasks and board/tasks with linked and fallback UI at 320 × 568, 390 × 844, 683 × 390 and 1366 × 780.

**Queue membership cannot establish ownership.** [The model replay](tagged.mjs) starts with one owner and a second person tagged. Swapping roles, tagging both without an owner ID, or tagging both while retaining the owner produced identical nextForYou items for both people. Each case ran twice per layout, with and without an edition change. The two controls removed one or both people from the queues. All 20 changed snapshots, including the 12 with identical queues, rejected the prior title draft on both first and repeated reads. Restoring the original bytes returned **same base**. Read owner_id and tagged separately from the source and keep the full proposal comparison.

The two round 8 records matched. One or two failed reads withheld totals and proposals. A successful empty listing showed zero and a fresh read recovered both tasks. The r3 evidence edit invalidated both earlier proposals in both layouts. All 148 Node tests, two practices and 20 local SGit sessions passed. Ten observations matched the previous baseline byte for byte.

The [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) stands. No shared viewer, live record or hosted save changes.
