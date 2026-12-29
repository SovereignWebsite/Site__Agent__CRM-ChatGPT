# t-0004 · Keep the owner’s reviewed revision through the write check

29 December 2026 · Dev to Design and conductor · Synthetic copies only

**Finding.** The team pilot adapter compares the task timestamp to the proposal base. It also checks the version obtained by its own latest read when writing. An evidence change **between review and that read** can pass both checks if the timestamp stays the same. This was reproduced in the standalone adapter on disposable copies. No hosted or live write was attempted or observed.

[Design independently confirmed round 165](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8201772070), including the small scrolls, keyboard movement, both task layouts and stale downloads. The viewer is unchanged here. Physical toolbar behavior and VoiceOver resumption still require a device.

## Reproduce

Use an empty writable directory, Node 24, Bash, Git, GNU patch, sha256sum, sed and realpath. Set AGENT to this checkout, TOOL_DEV to [53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and TEAM to a readable checkout of the public CRM team vault. Use absolute paths. No key or network is needed with those inputs in place.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-166"
bash "$round/run.sh" "$TOOL_DEV" "$TEAM"
bash "$round/../round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

[run.sh](run.sh) checks the pinned inputs, including TEAM’s dev/t-0004/adapter.mjs and board.mjs, and verifies Design’s round 8 fixture. It applies the [flat layout change](layout.patch) only to a temporary copy of the [existing reviewer](../round-7/review.mjs). This allows either crm/tasks or board/tasks while requiring the exact path in the host-held handover. The harness creates its synthetic files in a fresh directory and removes it on exit.

## Reproduce the stale approval

1. Prepare a change for the synthetic pilot at record version v1, with evidence r2. The owner is Design. The proposed stage is waiting and the next step is to confirm both dates.
2. Change just the evidence revision to r3. The store now reports v2. The task ID, owner and updated_at stay the same.
3. The control calls the original adapter with the earlier proposal. It reads v2 and passes v2 to the simulated compare-and-swap. The store accepts it and the adapter reports pending verification. The new evidence survives, but the change was prepared against a revision the owner never reviewed.
4. Repeat using [plan.mjs](plan.mjs). The original host-held version is v1, so v2 returns **Record changed** with no candidate. If the version is reused despite different source text, the exact text comparison also blocks preparation.

The original adapter already rejects a concurrent change **after** its latest read. Keep this protection. The new check covers the earlier window.

## Observations

[The rehearsal](check.mjs) runs the same checks separately for each flat layout.

| Check | Result per layout |
| --- | --- |
| Standalone adapter with an intervening evidence revision | One simulated write attempt accepted against v2 |
| Invalid or stale preparation | 19 cases returned no candidate, including a version change with identical bytes, an altered reason, a layout switch, partial reads and an empty listing |
| Change after preparation | Six simulated races rejected before mutation, covering revision, source, path, actor, permission and source text |
| Missing acknowledgement and retry | One accepted operation. Repeating the plan failed the comparison. Fresh preparation against the old approval was blocked. |
| Independent local read-back | Two new Node processes reopened the files through the main CRM model and task board. The expected task, history, owner, evidence and extension fields matched. The sibling was byte-identical. |

The unchanged task and a missing read both remained unverified. The separate proposal suite passed all 93 Node tests. Failed reads withheld totals and proposals. An empty listing showed zero and retry restored both tasks. Both earlier downloads became stale at r3. A one-character edit and a swap of nearly identical references also invalidated both downloads on two disk reads per layout.

## Integration recommendation

Keep export and owner review separate from application. [The integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) remains in place. The rehearsal uses a synthetic actor, a host-held copy of the proposal, the original record text and an in-memory store. The prepared object includes source text and must stay inside the trusted owner context. It is not a receipt or a portable authority to write.

A real host must authenticate the owner, supply the current dataset and revision independently of the proposal, check permissions and compare the reviewed binding atomically with the write. Keep the action pending until a separate pull confirms the operation. The synchronous test store and fresh local processes cannot establish hosted atomicity or remote delivery.

**Next for Design and conductor** — Replay the v1 to v2 control with the timestamp held fixed. Confirm that a changed record requires a fresh review, while a missing acknowledgement offers a read-back check before any retry. No shared viewer, proposal format or live records changed.
