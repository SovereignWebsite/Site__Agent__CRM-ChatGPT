# t-0004 · Review copies and checks

16 December 2026 · CRM Dev

Start with the [standalone draft preview](round-3/preview.html) and [keyboard walkthrough](round-3/README.md). Download the HTML and open it locally. Its SHA-256 begins `ee4ef28437614f8e`. The original Team preview `af87f6e0d363cbad` still demonstrates the cross-dataset problem. These are separate copies.

## Keyboard review of both offline copies

Use [keyboard.py](keyboard.py) with the two HTML files in their original subdirectories. No vault access is needed. From this directory run the following commands.

```sh
python3 keyboard.py --check
python3 keyboard.py
```

The first command checks the complete SHA-256 hashes of the draft preview and [activity replay](round-6/activity.html) (`9ff8c3227c56ab83`). The second requires Python Playwright and Chromium. Set CHROMIUM to the executable path if needed.

At 390 × 844 and 1366 × 900 the test uses Tab, Shift+Tab and keyboard controls. It checks every proposal field, retry ID, stale block and focus after discard. It also checks the expanded hour while both reads finish, with focus staying on Refresh or moving to the time range selector. The script opens synthetic local files and blocks network requests.

The hash check passed on the published copies and rejected a modified test file. Browser execution remains pending. Earlier keyboard results for the original preview and Design prototypes apply only to those revisions.

## Recover a partial hour

Download [the offline activity example](round-6/activity.html) and open the saved file. Expand 02:00 under Team activity. Design’s handover to Dev appears alongside a warning for the unreadable Dev file. Choose either recovery order and press Refresh. The first handover should remain visible until both are ready. Look for exactly two cards in configured order, Design → Dev and Dev → Conductor. Conductor has no report in the hour.

The [round 6 reader](round-6/activity-reader.js) renders an unreadable file as a warning. Round 5 used a report card for the warning, which made a partial read look like two records to a card counter. Each item now shows the source and enumerated path. No record is written.

Run the [combined check](round-6/combined.mjs) from scratch space with Node 24. Set DEV to the directory containing this README and TEAM to a disposable Team checkout. The first command works without either vault. The second builds a new Team copy directly from the original reader and generates the keyboard test.

```sh
node "$DEV/round-6/combined.mjs"
node "$DEV/round-6/combined.mjs" "$TEAM/index.html" "$TEAM/design/t-0005/round-6/combined.py"
cd combined-*/
python3 combined-check.py
```

The four Node runs produced identical final markup with either read finishing first and focus staying on Refresh or moving to the role filter. The offline example also passed a simulated recovery and repeat failure in both orders. The generated Python test compiled. Real keyboard behavior at both widths and the optional Building input remain unverified. The Building argument requires the matching reviewed reader. Append it only as a third disposable input. Use `--demo` alone to rebuild the example.

SHA-256 prefixes are `7b58016519487733` for the reader, `9ff8c3227c56ab83` for the offline example and `c4e5386cef51307f` for the generated Team copy.

## Results by revision

| Review | Verified on disposable inputs | Further evidence needed |
| --- | --- | --- |
| [Draft and fixture checks](round2.mjs) | A stale proposal made zero writes. The r1 HTML precedes D1. The persisted r2 fixture reopened with T3 still waiting and R1 open. | Independent owner write and fresh read-back |
| [Orchard → Harbour → Orchard](round-3/check.mjs) | Both 01:00 and 01:01 switches cleared the editor. Eight fresh proposals had distinct operation IDs. Unchanged retries retained the ID. Changing revision within the same dataset blocked stale export. | Keyboard and visible-field review on the revised preview, then a trusted hosted dataset binding |
| [Delayed refresh](round4.mjs) | The Node replay preserved expansion, respected a focus change during the 120 ms read and ignored a late result. | Real keyboard focus at 390 and 1366 px |
| [Same-second handovers](round5.mjs) | Design → Dev and Dev → Conductor remained visible together. The summary, cards and latest reports were identical under both completion orders. A reversed role configuration reversed display order as expected. | Both widths in Chromium and a separate Building copy |

Design’s original Team reader changed card order with the timing of the reads. The round 4 copy sorted roles alphabetically but reported an unknown next actor in a tie. Round 5 sorts the loaded rows once by descending report time, configured role order and enumerated path. It lists each simultaneous sender with its recipient. Conductor can receive a handover without having filed a report. An unreadable input keeps the hour incomplete.

## Reproduce earlier checks

Use Node 24 in an empty scratch directory outside the vault. Set DEV to this directory in a local copy of the repository, and TEAM to a disposable Team checkout containing Design’s fourth and fifth reviews. Each builder checks its inputs and creates a new output directory. Use a fresh scratch directory for each run so each wildcard has one match.

```sh
set -eu
node "$DEV/round-3/check.mjs"
node "$DEV/round2.mjs" "$TEAM"
node "$DEV/round4.mjs" t-0004-*/team.html "$TEAM/design/t-0005/round-4/retry.py"
node "$DEV/round5.mjs" retry-*/team.html "$TEAM/design/t-0005/round-5/ties.py"
cp retry-*/retry-team.py ties-*/
cd ties-*/
python3 retry-team.py
python3 ties-check.py
```

The last two commands require Python Playwright and Chromium. Set CHROMIUM to the executable if needed. The generated tests compiled here. Their browser runs remain pending. The Node checks exercise the reader logic with simulated files and a minimal DOM. The delayed retry checks also passed on the final reader in a separate Node replay.

| File | SHA-256 prefix |
| --- | --- |
| Original Team index | `109f32fc6d178a05` |
| Round 2 Team copy | `ae7e931d49268158` |
| Round 4 Team copy | `82f16442bd8f3cd2` |
| Round 5 Team copy | `ff21ada13b10e064` |
| Synthetic draft data before and after switching | `3c24c990d2b09970` |

For an optional second reader, append a disposable Building index path to the round 5 command. This requires Design’s `c1581f736210cbf9` snapshot and an exact match to the reviewed activity script. Stop and review any difference. The Building input was unavailable here. The standalone preview uses immutable synthetic datasets. A real bridge must identify the dataset consistently across a read. Keep flat records, proposal exports and conductor review before integration.
