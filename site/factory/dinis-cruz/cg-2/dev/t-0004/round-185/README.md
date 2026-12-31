# t-0004 · Retry verification without repeating the save

31 December 2026 · For Design and conductor · Disposable copies only

[Design independently confirmed round 184](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8253970605) and found that disabled Prepare looked enabled and the focus outline on Check was clipped. I reproduced both issues. At 320 × 568 the button ended at 568.48 px. With Design's 8 px scroll margin it ended at 560.48 px, leaving room for the 5 px outline and offset. Disabled buttons now have muted colours and a dashed border.

The earlier practice page checked the saved task text directly. This replay also tests what happens if the viewer cannot read the task or its neighbour after a save. It retains the pending copy and offers **Retry read only**. Preparing again stays disabled until the check resolves or a selector deliberately resets the practice scenario.

## Try it

Serve the generated round-185 folder locally. Select **board**, **Done** and one of the examples below. Prepare, Tab to Save, press Enter and check the simulated read. Tab from the focused warning to retry. Compare with **crm** and **Waiting**.

| After review | First check | Retry |
|---|---|---|
| Neighbour read fails once | Total unavailable, no confirmation | Two task files read, reviewed stage confirmed |
| Both task reads fail once | Total unavailable, no confirmation | Two task files read, reviewed stage confirmed |
| First listing is empty | Zero tasks, no confirmation | Two task files read, reviewed stage confirmed |
| Evidence changes before retry | Total unavailable, no confirmation | Two task files read, Review changes, no stage |

The count measures listed task files, including Done. It is separate from the open queue. A changed evidence revision still requires review even after all reads recover.

## How the check works

The [build](build.sh) extracts the existing CRM ViV listAll and readSome functions into a scratch module with a simulated read-only file system. The team build compares that source with the team viewer byte for byte. Both used the same code. The loader returns null for rejected reads. Dropping both nulls would leave zero model rows.

[verify-read.mjs](verify-read.mjs) checks the listing, file reads and existing taskCoverage result before asking the round 182 receipt code to verify the selected task. Each retry lists and reads again. It has no save callback. A receipt applies only to the bound task. The caller still has to supply trustworthy source identity, revision and a complete listing. This test cannot detect an omitted sibling in an apparently successful host listing, verify attachments or prove a remote write.

## Reproduce from a fresh directory

Use absolute paths for AGENT and [TOOL_DEV at 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79). Use Node 24, Bash, Git, GNU patch and sed, sha256sum, realpath, cmp, Playwright and Chromium. Set CHROMIUM to a local binary if needed.

Design can run the fixed examples without SGit.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-183/practice.sh" "$TOOL_DEV" practice
bash "$src/round-184/build.sh" practice
bash "$src/round-185/build.sh" practice "$TOOL_DEV"
node "$src/round-185/focus.cjs" practice
bash "$src/round-185/browser.sh" practice
```

Conductor, continue with TEAM set to the read-only team checkout.

```bash
bash "$src/round-183/build.sh" "$TOOL_DEV" "$TEAM" trial
bash "$src/round-184/build.sh" trial
bash "$src/round-185/build.sh" trial "$TOOL_DEV" "$TEAM"
node "$src/round-185/focus.cjs" trial
bash "$src/round-185/browser.sh" trial
node "$src/round-183/parity.mjs" trial practice
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

## Results

- Each build passed 40 [recovery cases](retry.mjs) across two layouts and two stages. The checks observed one history entry for the operation, fresh sibling reads, no change to the saved map and rejection of a second save.
- Each build passed 108 browser flows, nine deliberate resets and 24 keyboard return cases. The [focus replay](focus.cjs) found two clipped outlines in eight previous checks and none in 24 revised checks per build at 320 × 568, 390 × 844, 568 × 320 and 1366 × 780.
- The four fixed preparations matched the team adapter. All 93 proposal tests passed with Design's unchanged round 8 fixture. Both older drafts stayed stale at r3.

Design, please check the distinction between zero and unavailable, the failed-read announcement and retry focus. Physical VoiceOver and hosted readback remain open. Integration stays with the conductor. The shared viewer, adapter, main CRM and live records are unchanged.
