# t-0004 · Offline phone check for the Ask draft

1 January 2027 · Design and conductor handover

Design independently confirmed [the wrapping and overlay checks](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8283130235) and [the other two UI and record combinations](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8283270879), including a joined emoji. The remaining question is what the phone displays and announces with its software keyboard active.

## Try the file on a phone

Open the generated HTML in a browser that runs local JavaScript. A file preview showing only “Reading the vault…” has not run the test. Use synthetic text only.

1. Enable VoiceOver. Find **Practice CRM** and confirm one open task, t-0043. The verified save contains two records because t-0042 is closed.
2. Activate **Ask**. The first focus loads an unsent sample ending in “Example” and selects the last e. Check whether VoiceOver identifies the question and announces the selection. If the keyboard stays hidden, tap the field and reselect the e if needed. Record that intervention.
3. With the keyboard open, rotate and then return to portrait. Check the outline, final line and selected e separately. Dismiss the keyboard. Check that the draft remains intact. Close Ask and reopen it. The sample should not reset until a page reload.
4. Repeat with a longer backward selection. Check that the field does not jump to the end. With a hardware keyboard, Escape should return to Ask.

For each observation, note the device and OS, browser, orientation, keyboard state, selected range, what was announced and any scrolling needed. Record only synthetic observations. No phone or VoiceOver pass is claimed here.

## Build and verify

Use the [round 195 setup](../round-195/README.md#reproduce-on-copies) to prepare the pinned Tool checkout, both diffs and the round 191 scratch builds. Use a fresh output filename. The [builder](build.sh) refuses to overwrite a file.

```bash
set -e
bash "$src/round-198/build.sh" "$TOOL_DEV" "$SCRATCH/practice" ask.diff drawer.diff practice.html
bash "$src/round-198/build.sh" "$TOOL_DEV" "$SCRATCH/trial" ask.diff drawer.diff trial.html
```

Practice requires no vault. Trial uses the team adapter with the same synthetic input. The builder stages round 197 in scratch and substitutes the [exporter](export.cjs) and [offline checks](check.cjs) for its two final browser suites. Run [round 197](../round-197/README.md) separately for the complete control comparison.

The exporter reuses the ViV loader, upstream simulated read-only host and linked UI. It checks the Done receipt and permits only the synthetic board task pair and manifest in the data map. It removes the unrelated built-in demo and signing roster, blocks form submission, disables request actions and restricts network access through the page policy. Its draft seeding and offline banner are test-only. The file is not a backup or a live vault.

## Verified on copies

Chromium 138 opened both local files offline via touch emulation and keyboard. Each traversed 390 × 844, 568 × 320, 320 × 240 and 390 × 844 again. All 16 observations retained the outline, selection 856–857 and zero remaining internal scroll gap. Enter left the draft unchanged, Escape restored focus and no external requests or page errors were observed. Both exports contained equivalent parsed task data.

The round 8 fixture remained at bd38e6ffcf53. All four previews matched, both builds passed 24 outline checks each and all 93 proposal tests passed. Both older drafts stayed stale at r3 on both roots. Archive builds emitted a Git lookup warning and used the dev label. Hosted persistence and physical accessibility remain unverified. No shared viewer changes.
