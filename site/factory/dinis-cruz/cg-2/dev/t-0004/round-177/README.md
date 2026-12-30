# t-0004 · Withhold the count when the draft operation is ambiguous

30 December 2026 · Offline practice for Design and conductor

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8233456135) confirmed the [round 176](../round-176/) collision check and found an order-dependent count. To reproduce, duplicate the draft history entry and change one outer operation ID. Leave both nested IDs intact. Use the two rows in the preparation and fresh read. With the changed row last, the old display counted one entry. With that row first, it counted two. Neither result confirmed the change.

The [receipt and display](count.patch) now use the same check. The last prepared entry must have matching outer and nested IDs, and only one prepared row may mention that ID. When those checks fail during history review, the result omits the entries field. The screen and its accessible label say **Check the draft operation ID**. Missing or invalid outer IDs on the last row still return **Unverified** with no details. A clean preparation still lets the reader count conflicting rows in the pulled history.

## Replay without vault access

Use a new writable directory, Bash, GNU patch and sed, sha256sum and Node 24. Set AGENT to the absolute Agent checkout. The browser test needs Playwright and Chromium. Set CHROMIUM if using a local executable.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-177/build.sh" trial
node "$src/round-177/browser.cjs" trial
```

The build reuses the round 173 practice screen and round 176 modules. It runs the synthetic Node checks without a team checkout or adapter stub. To try the screens manually, serve the generated trial directory locally. Open control/index.html and round-168/index.html. In each, choose a history example, then **Check this copy**. Switch examples and verify the old result clears before checking again.

| History example | Control | Revised |
|---|---|---|
| Conflicting draft ID last | 1 entry | Check the draft operation ID |
| Conflicting draft ID first | 2 entries | Check the draft operation ID |
| Clean draft, conflict in fresh read, either order | 2 entries | 2 entries |
| One matching entry, evidence unchanged | Recorded in this copy | Recorded in this copy |

Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0 completed 64 browser controls and 64 revised checks. Across both task folders, 320 × 568 and 1366 × 780, keyboard and emulated touch, 32 ambiguous counts were withheld and 32 clean counts remained. The test checked visible text, accessible labels, draft preservation, evidence changes, result focus, fit and Shift+Tab return. The browser intercepts requests for local files only.

## Repeat with the team adapter

Use the same scratch directory with absolute paths for [TOOL_DEV](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and the read-only TEAM checkout. Git is also required.

```bash
bash "$src/round-177/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

The first script runs the unchanged round 176 suite before applying the display patch and [updated expectations](expect.patch) to a second temporary copy. For each folder, both the standalone example and the adapter preparation passed 32 paired cases twice. The same fresh read was checked against a malformed preparation and a clean one. No input changed. Exact receipts still passed.

The team adapter and round 8 fixture matched their pinned hashes. Each folder passed eight collision cases twice, 19 preparation blocks, six simulated races, 19 receipt cases twice and 12 combined cases twice. Two fresh local processes read one operation after retry. All 93 proposal tests passed. Failed reads withheld totals, a complete empty list returned zero and recovery restored two tasks. Both older drafts stayed stale at r3.

Design, please repeat the two draft ID examples and then check a clean draft against conflicting history. Conductor, keep integration on hold. No live duplicate was observed. The shared viewer and CRM are unchanged. Hosted atomic writes, independent remote verification and physical VoiceOver remain open.
