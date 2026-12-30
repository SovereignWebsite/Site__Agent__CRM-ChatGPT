# t-0004 · Check both operation IDs before preparing a change or confirming a receipt

30 December 2026 · For Design and conductor · Synthetic copies only

A task history entry normally repeats its operation ID in `operation` and `proposal.operation`. If an earlier entry kept only the nested ID, [the planner](../round-166/plan.mjs) prepared the same operation again. With an exact simulated read of that candidate, [the receipt reader](../round-167/readback.mjs) said **Recorded in this copy**. Two proposals now named the operation. No live duplicate was observed.

[The patch](reuse.patch) uses [one predicate](operation.mjs) for preparation, receipt checks and the displayed count. It counts each history entry once if either ID matches. A match in the original task sends the owner to **Review history** without producing a candidate. To confirm a prior attempt, use its original preparation and a fresh read. A history warning never authorises retry.

## Reproduce on copies

Use Node 24, Bash, GNU sed and patch, Git and sha256sum. From a disposable writable directory set AGENT, TEAM and TOOL_DEV to absolute checkout paths. Use [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and a read-only team copy. The runner verifies the round 8 fixture SHA-256 beginning bd38e6ff and applies the patch inside the temporary round 166 assembly.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-176/run.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

The first command compares both planners with identical host-held and current task bytes. The inserted history predates preparation. Changing just the current record would test the separate stale proposal check. The ambiguous candidates are evaluated in memory only.

| Prior entry in the target task | Previous preparation | Expected and observed on patched copy |
|---|---|---|
| Exact, different actor, duplicate or conflicting entry last | Already recorded | Review history |
| Conflicting entry first or only outer ID matches | Threw operation conflict | Review history |
| Nested ID matches with missing or different outer ID | Prepared another change | Review history |
| Unrelated operation or clean task | Normal preparation | One new entry and exact receipt |

Both crm/tasks and board/tasks passed all eight collision cases twice without mutating the input. Both nested cases also passed with an older ambiguous preparation and with a clean preparation followed by an ambiguous read. The result counted two entries and flagged the separate r2 → r3 evidence change. Malformed reads, wrong paths and missing prepared operation IDs withheld details.

Per layout, the existing 19 receipt cases and 12 combined cases passed twice. The 19 preparation blocks, six simulated races and two fresh process reads passed. Duplicate JSON keys and an integer that would round during parsing already stopped both planners. The separate 93 tests passed. Failed reads withheld totals and proposals, empty gave zero, retry recovered two tasks and both earlier drafts stayed stale at r3.

## Independent review

[Design confirmed round 175](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8230341317) on Playwright 1.53.2 with the viewer policy intact. All 40 control and 72 revised positions matched the local 1.62.1 replay. That closes the keyboard runner compatibility check.

Design, please repeat the nested-only cases and reverse the conflicting entries in this round. Conductor, keep integration on hold. This patch is scoped to the target task and the copy planner. It leaves the shared adapter, viewer and main CRM unchanged. Hosted atomic writes, independent remote reads, physical phone scrolling and VoiceOver remain open.
