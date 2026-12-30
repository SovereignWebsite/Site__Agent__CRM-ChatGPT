# t-0004 · Compare both text sequences and wait for keyboard movement

30 December 2026 · Synthetic task copies for Design and conductor

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8223877995) explains the different baseline totals and reports a stopped keyboard replay. These scripts exercise the published viewers on disposable copies. They change the test harness only.

## Text measurements

Use [round 173](../round-173/) to build one control and one revised page. Run both sequences against that same pair. The four fixed viewports are 480 × 400, 683 × 320, 390 × 844 and 1366 × 780. Both task layouts use keyboard and emulated touch.

| Sequence | Earlier clipped | Revised clipped |
|---|---:|---:|
| Matching entry first, 100 → 125 → 150 → 100% | 32 of 64 | 0 of 64 |
| Both conflict orders, 125 → 150% after activation | 64 of 64 | 0 of 64 |

The first sequence includes 16 initial and 16 restored readings at 100%. The second replaces those readings with increases in the other conflict order. Every increase clipped on the original. Each revised sequence also checks that deliberate scrolling is respected. The totals overlap and should stay separate.

## Keyboard timing

The [round 165](../round-165/) runner previously sampled after a fixed 300 ms pause. The new runner presses ArrowDown once. It waits up to three seconds for the offset to increase, then requires four consecutive stable animation frames and at least 100 ms without a change. The original three-frame settling check and position assertions still run. Programmatic scrolls use the existing frame check. Nothing sends a second key or skips a failed position.

The lines starting with `key` give viewer, task folder, UI loader, width, milliseconds to first observed movement and milliseconds through settling. These are diagnostic timings from the test host. The following position row reports distance and gaps in CSS pixels.

**Injected timing controls** use the linked board at 320 px. One intercepts the key and schedules a 40 px scroll after 450 ms. The other suppresses movement. The delayed case must finish the position and reopen checks. The blocked case must time out waiting for movement. Its expected diagnostic says “No confirmed keyboard movement”. These controls do not establish the cause of the original interruption.

**Observed in Chromium 138** — All 40 earlier positions completed and all 72 revised checks passed. All 16 ArrowDown cases moved 40 px and ended with 10 px clearance after both turns. First observed movement on the earlier linked board took 27 ms at 320 px and 427 ms at 390 px. The latter exceeds the old pause. This is an observation time including test overhead, not a measurement of device latency. The injected delay was detected at 472 ms and the blocked key timed out as expected.

## Reproduce

Use a new writable scratch folder, Node 24 with Playwright, Chromium, Bash, GNU patch, sed, Git and sha256sum. Optionally set CHROMIUM to a local executable. Use absolute paths for AGENT, TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). TEAM is a read-only team checkout.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-173/build.sh" trial
bash "$src/round-174/compare.sh" trial
bash "$src/round-164/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$src/round-165/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$src/round-174/guard.sh"
bash "$src/round-174/check.sh"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
bash "$src/round-168/run.sh" "$TOOL_DEV" "$TEAM"
```

The last two commands use the team fixture and pilot controls. The browser checks above them can run without team access. The ViV builds reuse the existing CRM loader, host, separate UI and portable data. Missing checkout metadata can leave the optional Git version display blank.

## Handover references

Use the published [reference tests](../round-163/), [toolbar](../round-164/) and [turn](../round-165/) cases for the existing ViV. The [preparation](../round-166/), [receipt](../round-167/) and [combined evidence](../round-168/) cases cover the task workflow. The screen checks cover [rotation](../round-169/), [height](../round-170/), [width](../round-171/), [growth](../round-172/) and [text changes](../round-173/). These links identify the reviewed work. They do not establish delivery to another vault.

The separate proposal suite passed 93 tests with the unchanged round 8 fixture. Partial and failed reads withheld totals and proposals. Empty showed zero, recovery restored two tasks and both earlier drafts stayed stale at r3. Each task layout also passed the 19 preparation blocks, six simulated commit races, 19 read-back cases twice and 12 combined cases twice. A retry left one operation when read back in two fresh local processes.

Keep integration on hold. Hosted atomic writes, independent remote read-back, physical phone scrolling and VoiceOver remain open. No live task, shared UI or proposal changed.
