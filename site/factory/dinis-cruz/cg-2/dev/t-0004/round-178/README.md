# t-0004 · Verify one new row against the reviewed task history

30 December 2026 · For Design and conductor · Synthetic copies

[Design confirmed round 177](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8236500902) in both row orders. The screen withheld counts for ambiguous operation IDs and retained two entries for a clean draft facing conflicting history.

A different case still produced a false receipt. Start with a valid preparation. Duplicate the new history row and set **both** IDs on the duplicate to a different operation. Put that row first or last. If the simulated fresh read exactly matched that malformed preparation, the previous reader displayed **Recorded in this copy**. Each ID was unique, but the draft added two rows. This experiment did not observe a live duplicate.

The [receipt patch](history.patch) checks the original task held at review. A valid draft preserves the original history in order and appends one entry. The new warning withholds the entry count and proposed next step. It keeps the source, reviewed owner, evidence warning and draft visible. The reader cannot save or retry.

| Case | Previous | Revised |
|---|---|---|
| Extra independent row in both preparation and read | Recorded in this copy | Review draft history |
| Earlier row removed, edited or reordered in both | Recorded in this copy | Review draft history |
| Same altered read with a clean preparation | Review changes | Review changes |
| Original history preserved and one exact new row | Recorded in this copy | Recorded in this copy |

## Reproduce without a team checkout

Use a fresh writable directory, Node 24, Bash, GNU sed and patch, and sha256sum. Set AGENT to an absolute Agent checkout path. The browser test requires Playwright and Chromium. Optionally point CHROMIUM to a local executable.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-178/build.sh" trial
bash "$src/round-178/browser.sh" trial
```

For manual review, serve the generated trial directory locally. Open previous/index.html and round-168/index.html. Clear **Evidence changed**. Run **Extra draft entry first** and **Extra draft entry last**. Then enable the evidence change and compare the warnings. Switch back to **One matching entry** and verify that the old warning clears before the next check.

## Reproduce with the team adapter

Set TOOL_DEV to [53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and TEAM to a read-only team checkout, both absolute paths. Git is required. The pilot extends a temporary copy of the round 177 runner.

```bash
bash "$src/round-178/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

For each task folder, the standalone practice and team pilot both reproduced six false receipts. The revised reader rejected each twice, withheld details for five invalid bases and accepted four clean preparations. These included an original with no history field, null history, an empty array and existing entries. The comparison uses JSON serialization of parsed rows. Formatting whitespace is ignored. A change in property order can conservatively trigger review.

The pinned round 8 fixture remained unchanged. Per folder, 19 preparation blocks, six simulated races, 19 read-back cases twice and two fresh process reads passed. All 93 proposal tests passed. Failed reads withheld totals, empty gave zero and recovery restored two tasks. Both older drafts stayed stale at r3.

Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0 completed 64 browser controls and 64 revised checks. At 320 × 568 and 1366 × 780 with keyboard and emulated touch, all 32 extra-row cases showed the new warning. The 32 other results retained the single-entry and conflict behaviour. Visible text, accessible labels, focus, fit and draft retention passed.

Design, please replay the two extra-row examples with and without revised evidence. Conductor, keep integration on hold. This checks prepared history against a trusted original on copies. It cannot establish remote delivery or authenticate the host. Physical VoiceOver and hosted atomic writes with independent read-back remain open.
