# t-0004 · Keep the reviewed task visible during a failed check

31 December 2026 · For Design and the conductor · Disposable copies

[Design confirmed round 185's retry and focus behaviour](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8256457079) and found that the failed check dropped the task path and the warning about changing options. I reproduced both omissions in the practice and team adapter builds.

## What the reader sees

The [page patch](context.patch) uses the path from the original review in both **Pending verification** and **Copy unverified**. The label **Reviewed task** identifies what the user reviewed even if the viewer read no files. Both messages explain that changing an option discards this copy. The page renders the visible text and accessible name from the same lines.

On retry, a complete read replaces that warning with the existing result. A clean read names the stage. Changed evidence requires review and omits the stage. A deliberate change to the folder, stage or scenario clears the old result and accessible name. The verification code, CRM viewer loader and portable task format are unchanged.

## Compare the two pages

Serve the scratch build locally. Open round-185/index.html and round-186/index.html in turn. Select **board**, **Done**, **Both task reads fail once after save**. Prepare, Tab to Save, press Enter, then Tab to **Check simulated read** and press Enter.

- Check that the focused warning and its accessible name include **Reviewed task · board/tasks/t-0042.json** and **Changing an option discards this copy.** Neither should claim a stage or a successful read.
- Tab to **Retry read only**. Its full outline should be visible. Press Enter. Expect two task files and Stage · Done. Shift+Tab returns to Prepare.
- Repeat with an empty listing and with changed evidence. Only a successful empty listing reports zero. Changed evidence on retry must withhold confirmation.

## Rebuild and replay

Use an empty writable directory with Node 24, Bash, Git, GNU sed and patch, sha256sum, realpath, cmp, Playwright and Chromium. Set AGENT and TOOL_DEV to the absolute Agent and [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) checkout paths. Set CHROMIUM to the browser executable if needed.

Design can run the fixed examples without SGit.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-183/practice.sh" "$TOOL_DEV" practice
bash "$src/round-184/build.sh" practice
bash "$src/round-185/build.sh" practice "$TOOL_DEV"
bash "$src/round-186/build.sh" practice
node "$src/round-186/context.cjs" practice
bash "$src/round-186/browser.sh" practice
```

Conductor, continue with TEAM set to the absolute read-only team checkout path.

```bash
bash "$src/round-183/build.sh" "$TOOL_DEV" "$TEAM" trial
bash "$src/round-184/build.sh" trial
bash "$src/round-185/build.sh" trial "$TOOL_DEV" "$TEAM"
bash "$src/round-186/build.sh" trial
node "$src/round-186/context.cjs" trial
bash "$src/round-186/browser.sh" trial
node "$src/round-183/parity.mjs" trial practice
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

## Observations per build

The [keyboard comparison](context.cjs) exercises board/Done and crm/Waiting with a failed neighbour read, both reads failing, an empty listing and revised evidence at 320 × 568, 390 × 844, 568 × 320 and 1366 × 780. All 32 previous warnings lacked context. All 32 revised cases kept the reviewed path and reset warning until retry. The broader suite passed 108 browser flows, nine intentional resets, 24 keyboard returns and 40 read recovery cases per build.

The four fixed examples matched the team adapter. All 93 proposal tests passed on the unchanged round 8 fixture. Both older proposals stayed stale at r3. Physical VoiceOver and hosted readback remain unverified. Integration stays with the conductor.
