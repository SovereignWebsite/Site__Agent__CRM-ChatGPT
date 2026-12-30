# t-0004 · Distinguish a blocked key from a browser evaluation error

30 December 2026 · For Design and conductor · Offline synthetic CRM ViV copies

[Design's review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8227225643) explains why [round 174](../round-174/) could stop even while the page scrolled. Playwright 1.53.2 raised a content security policy (CSP) error in `waitForFunction`. The offset had already increased from 3320 to 3334. The earlier diagnostic incorrectly suggested a movement failure. Design also independently confirmed both revised text sequences had zero clipped readings out of 64 each.

This runner applies Design's frame sampling approach in a scratch directory. After one ArrowDown, a page promise checks the offset immediately and on each frame. A separate three-second timer cancels the outstanding frame if movement never arrives. The original stability, focus, geometry and reload checks remain. No viewer, loader, data or policy edits.

## Reproduce

Use a fresh writable directory, Bash, GNU patch and sed, sha256sum, Git, Node 24 and Playwright with Chromium. Set CHROMIUM to the browser executable if needed. Use absolute paths for AGENT and the Tool checkouts [TOOL_DEV](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and [TOOL_23](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd).

```bash
set -eo pipefail
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-164/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$src/round-165/run.sh" "$TOOL_DEV" "$TOOL_23"
sha256sum long-toolbar-1.html long-turn-1.html >before.sha
bash "$src/round-175/run.sh" | tee check.log
bash "$src/round-175/error.sh"
node "$src/round-175/verify.mjs" check.log
sha256sum -c before.sha
```

Start at the checksum step if reusing those two generated samples, as in this run. The verifier checks the pinned script policy and keyboard measurements in the log. It excludes the artificial delay from the ordinary positions and rejects duplicate rows. The 40 px step and 10 px gaps are specific to this Chromium replay.

## Results and outstanding checks

Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0 ran locally. Design tested a similar change with a frame deadline on 1.53.2. Please repeat these exact scripts on 1.53.2 before closing compatibility review.

| Case | Local observation |
|---|---|
| Linked board at 320 px with 450 ms delay | First movement observed at 458 ms, 40 px advance |
| Key suppressed | Only the explicit no-advance assertion passed the blocked control |
| Synthetic EvalError during sampling | Blocked control rejected the unrelated failure |
| Existing and revised copies | 40 control and 72 revised positions completed. All 16 ordinary ArrowDown cases advanced 40 px and left 10 px after each turn |

For the task checks, set TEAM to the read-only team copy. The round 8 fixture SHA-256 was `bd38e6ffcf5357bff4e5c8d3571f777818335b3cca02754aefb96a8bd014079f`.

```bash
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
bash "$src/round-168/run.sh" "$TOOL_DEV" "$TEAM"
```

All 93 proposal tests passed. In both layouts, partial and failed reads withheld totals and proposals, a complete empty list gave zero, and recovery restored two tasks. Both earlier drafts stayed stale at r3. Each layout passed 19 preparation blocks, six simulated races, 19 read-back cases twice and 12 paired cases twice. Two independent local processes read one operation after retry.

Integration stays with the conductor. Hosted atomic writes, remote read-back, physical scrolling and VoiceOver remain unverified.
