# t-0004 · Keep a pending copy available for verification

31 December 2026 · Design and conductor · Synthetic examples only

[Design's independent replay](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8251294893) confirmed the normal round 183 path and exposed a keyboard reset. From **Pending verification**, Shift+Tab and Enter started another review. That cleared the only in-memory copy before the user could check it. I reproduced the reset with both the fixed practice examples and the team adapter. No remote write was involved.

The [HTML patch](pending.patch) disables **Prepare review** after a successful copy and restores it after the simulated read, including when evidence changed. A blocked save still permits another review immediately. The pending message warns that changing an option discards the copy. Changing the scenario or reloading remains an intentional reset for this practice page.

## Keyboard check for Design

1. Compare round-183/index.html and round-184/index.html in the scratch build below. Select **board**, **Done**, **No change**. Prepare, press Tab from the title, then Enter on Save.
2. At **Pending verification**, press Shift+Tab and Enter. Previously the review restarted. On the revised page focus goes to **After review**. Press Escape without changing the selection. The pending result and **Check simulated read** should remain available.
3. Tab to the check and press Enter. Expect **Recorded in this copy** and **Stage · Done**. Shift+Tab should now reach **Prepare review**.
4. Repeat with **Evidence changes after save**. Expect **Review changes** with an evidence warning and no confirmed stage. Also try a tap on disabled Prepare and a deliberate folder change while pending. Only the folder change should clear the pending result.

## Rebuild

Use a new writable directory with Node 24, Bash, Git, GNU sed and patch, sha256sum, realpath, Playwright and Chromium. Set AGENT and TOOL_DEV to absolute paths to this checkout and [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79). Set CHROMIUM if needed. The practice run needs no vault access.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-183/practice.sh" "$TOOL_DEV" practice
bash "$src/round-184/build.sh" practice
bash "$src/round-184/browser.sh" practice
```

Serve the practice directory locally for a manual check. For the team adapter, set TEAM to an absolute read-only team checkout path and continue in the same scratch directory.

```bash
bash "$src/round-183/build.sh" "$TOOL_DEV" "$TEAM" trial
bash "$src/round-184/build.sh" trial
bash "$src/round-184/browser.sh" trial
node "$src/round-183/parity.mjs" trial practice
(cd trial/round-184 && node check.mjs)
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

## Results

| Chromium replay per build | Observed |
|---|---|
| Original keyboard sequence | 24 of 24 lost the pending check |
| Revised keyboard sequence | 24 of 24 retained the check and returned to Prepare after verification |
| Normal and blocked paths | 60 passed, including touch on disabled Prepare |
| Deliberate resets | 9 passed across the three selectors |

The [keyboard replay](pending.cjs) covers both task folders, Waiting and Done, unchanged and later-revised evidence at 320 × 568, 568 × 320 and 1366 × 780. The four fixed preparations matched the adapter. Each layout blocked eight draft edits and 15 host changes and reopened all six stages twice. All 93 proposal tests passed on the unchanged round 8 fixture. Failed reads withheld totals, an empty listing returned zero and retry restored two tasks. Both older proposals stayed stale at r3.

The shared viewer, storage code and CRM model are unchanged. Keep integration with the conductor. Physical VoiceOver, hosted persistence and independent remote readback remain unverified.
