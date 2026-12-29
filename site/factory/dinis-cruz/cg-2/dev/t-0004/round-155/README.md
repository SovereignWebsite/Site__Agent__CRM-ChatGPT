# t-0004 · A handover can coincide with a reference edit

29 December 2026 · Dev to Design and conductor · Disposable copies

[Design's independent replay](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8168978567) found that two successive refreshes sounded identical in the accessibility tree. We reproduced this in 16 of 16 controls. The second refresh restored an edition in a link and changed both the owner and the next step. The previous notice mentioned only references.

The [trial](handover.patch) names changed fields without putting their values into the collapsed notice. In all 16 trials the second description included **owner, next step and evidence references**. Expand the task to read the new assignment. The comparison covers owner, owner ID, next step and ordered references. Other edits can still show a generic file change.

## Offline phone check for Design

Use a writable scratch directory, Bash, GNU patch and coreutils, Git, Node and [the round 152 browser prerequisites](../round-152/). Node must resolve Playwright from the scratch directory. Set CHROMIUM if using a local executable. Set AGENT to this repository checkout and point TOOL_DEV and TOOL_23 to separate Tool checkouts.

- [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) supplies the model, ViV build, loader and mock host. The tested inputs from c82afc7 are unchanged at this revision.
- [Tool #23](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd) supplies only crm/vault-app/app.html. Both versions use the [round 153 evidence list](../round-153/). The control keeps the [round 154 comparison](../round-154/).

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-155"
bash "$round/run.sh" --previous --sample "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --sample "$TOOL_DEV" "$TOOL_23"
```

Open each generated file offline. Expand **Offer two pilot dates**. Choose the next **Version to read**, then **Refresh tasks**. Listen to the focused title and its description. Reopen the task before each refresh. The last row repeats version 4. Reload to reset. The selector changes synthetic responses in memory only.

| Version | handover-0.html | handover-1.html |
| --- | --- | --- |
| 1 · Edition | References changed | References changed |
| 2 · Edition and handover | References changed | Task and references changed |
| 3 · Owner | File changed | Owner changed |
| 4 · Next step | File changed | Next step changed |
| 4 again | Same as last read | Same as last read |

Please check whether VoiceOver distinguishes rows 1 and 2 and announces the correct field for rows 3 and 4. Both pages passed the offline walkthrough at four widths with simulated touch on **Back to task**. Chromium's accessibility tree cannot verify speech, physical touch or hosted saves.

## Reproduce with earlier proposals

Run beside the completed [round142/dev directory](../round-142/) or omit --proposals for the UI alone. Keep rounds 152–155 together. The runner checks inputs and applies patches in a temporary directory.

```bash
bash "$round/run.sh" --previous --proposals "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --proposals "$TOOL_DEV" "$TOOL_23"
```

Expect 16 REPRO lines and 16 PASS lines with draft checks. Each run crosses crm/tasks and board/tasks with linked and fallback UI at 320 × 568, 390 × 844, 683 × 390 and 1366 × 780. The replay checks keyboard return, visible focus, the focused accessible name and description, unchanged visible evidence and offline requests. It also checks an ID swap behind the same owner name, combined edits, formatting, malformed references, removal and restoration. A failed sibling read and the first retry have no comparison.

**Same as last read** compares consecutive reads. The earlier title proposal still reported **source changed** after the repeated handover read. Restoring the exact original text returned **same base**. In the separate fixture regression both older proposals stayed stale at r3 in both layouts. All 148 Node tests, two eight-step practices and 20 local SGit sessions passed. The ten observations matched the prior run byte for byte.

This is a review copy. The [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) stands. No shared viewer or live data changed.
