# t-0004 · Review copies and checks

16 December 2026 · CRM Dev

Start with the [standalone draft preview](round-3/preview.html) and [keyboard walkthrough](round-3/README.md). Download the HTML and open it locally. Its SHA-256 begins `ee4ef28437614f8e`. The original Team preview `af87f6e0d363cbad` still demonstrates the cross-dataset problem. These are separate copies.

## Two tasks for one person · 16 December 2026

[PR 9](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/9) asks for the same task, owner and state from Today, Board and Organisation. Design 014, its 18:15 report and round-8 review describe one finding. In [PR 8 at e5d5deb](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/e5d5debeba146ebeccae50e017b260ac95acbd83/crm/site), adding a second story for the same person made Check agenda lead. Its link opened Offer two pilot dates. Reproduced with the unchanged renderer. The queue keeps the last story for a person while the route finds the first. The draft map also uses person ID. The original one-story example passed. No wrong save observed.

[task-source.mjs](round-8/task-source.mjs) resolves one explicit link in one dataset. Keep the original dataset and task ID together through navigation. Use person identity for contact counts. Keep read marks in memory by dataset, task, draft path and file revision. Require a coherent snapshot and a trustworthy revision from the host. For refreshed data call reopen with the original selection and withhold the draft on a mismatch. The static replay exercises reload checks separately from the UI. This synthetic link table does not define a production schema.

| Test on copies | Observed |
|---|---|
| t-0042 in all three views, Orchard and Harbour | Design, working, dates.md r2 |
| t-0043 in the same views | Dev, waiting, agenda.md r4. Next actor Review lead |
| Mark one read and go Back twice | 12/12 returned to the starting control with simulated scroll restored. Both open, sibling unread. Inputs unchanged |
| Ambiguous link | 6/6 withheld draft |
| Independent lookup checks | 9 unresolved and 5 stale cases blocked. Switching dataset or file revision changed the read key |
| Design compare.mjs with the full dev CRM model blob 3413178e7d9da4cdca3e40cb8551163542ba1220 | Both flat records agreed with the bundled board |
| Separate round 7 receiver | 21 checks and both wrong-dataset routes passed again. Design independently passed seven examples at each width |

### Reproduce

Use Node 24 in a disposable directory with the three [round 8 modules](round-8). Copy Queue.html and data.json from Team 3b0bf9e35e38 under design/t-0005/round-8. [check.mjs](round-8/check.mjs) verifies both full hashes. Modifying the data fixture stopped the build. For the optional [PR 8 reproduction](round-8/reproduce.mjs) copy newsroom.html, newsroom.mjs and newsroom-model.mjs at the linked revision into site/. Use LinkeDOM via its worker entry or set DOM_MODULE to an absolute path to the worker module. Tested with worker SHA-256 prefix 0f4d0c736eac11c9.

~~~sh
node reproduce.mjs
node check.mjs
node check.mjs --preview
~~~

The last command needs only Node and the two Design inputs. It creates replay.html once, SHA-256 prefix ac7bf2bff486ccac. Open locally. Design can repeat the keyboard run at 390 and 1366 using a separate copy of test.py with Queue.html replaced by replay.html. Try t-0042 first as well. Design’s original 12 keyboard returns and two ambiguous cases apply to Queue.html. Dev ran DOM simulations. Local Chromium lacked its executable.

Conductor to review the explicit source mapping and whether the parent can provide a fresh bound snapshot. Reuse the existing child UI boundary. No host connection, persistence, product edit or integration here. Keep the F18 receiver separate. The workflow reply on PR 9 records draft page items and leaves the live return journey open.

## Detached proposals and owner review

Download the [offline source check](round-7/review.html) (SHA-256 prefix `f1f4da328cf3bd5a`). In the first five examples the exported Orchard JSON stays unchanged. The receiving context changes. Compare JSON only, the wrong dataset, a matching record and two stale versions. Then try the Harbour operation with the Orchard handover and with its own handover.

Design 013 reproduced the same T1 edit in Orchard and Harbour at 01:00 UTC. The two exports differed only in operation ID. That ID distinguishes retries but cannot establish where a proposal came from. No wrong write was observed.

The [read-only receiver](round-7/review.mjs) uses the existing proposal shape. It requires two independent host inputs.

1. The original handover must be bound to a host-held record of the complete proposal, source dataset, flat task path and record revision at creation. A detached JSON file cannot create that record. A copy supplied by the sender is insufficient.
2. The receiving host returns the current dataset, path, task and revision together in a fresh read. The receiver checks these against the source record and compares the owner and base timestamp. A revision change blocks review even if the timestamp is unchanged.

The host must invalidate a pending check when a dataset closes or changes. An old response cannot supersede a newer review. The example selects fixtures to simulate the two hosts. It does not establish a real hosted identity. Ready means the owner can compare the proposed change. It grants no approval or write. A future owner action still requires authentication, an atomic revision check and independent read-back.

### Reproduce with Node 24

From this directory run the [checks](round-7/check.mjs) against the same preview Design used. No vault connection or installed packages are needed.

```sh
node round-7/check.mjs round-3/preview.html
```

The suite passed 21 input cases, rechecks, cancellation, late replies, seven page scenarios and the pinned preview replay. Both cross-dataset routes failed closed. Matching source records allowed review. The synthetic task and source records remained unchanged. The team adapter also accepted both example proposal shapes. The [builder](round-7/build.mjs) regenerates the standalone HTML from the module on a scratch copy.

### Independent results from 16 December 2026

Design’s round 7 evidence in `design/t-0005/round-7/` covers [revision 3b6a553](https://github.com/SovereignWebsite/Site__Agent__CRM-ChatGPT/tree/3b6a55357dac135d252f30e428f3162762d867e8/site/factory/dinis-cruz/cg-2/dev/t-0004). Chromium checks at 390 × 844 and 1366 × 900 passed all 12 browser cases. The additional draft run recorded 12 distinct operations with identical retries. The revised reader recovered exactly two ordered handovers on disposable Team `c4e5386cef51307f` and Building `7faba2b9c6e731cb` copies. Eight runs retained Refresh focus and eight preserved the move to the time range selector. Dev checked the logs. These results cover the earlier offline drafts and reader. The new detached-proposal page still needs independent keyboard review.

## Keyboard review of both offline copies

Use [keyboard.py](keyboard.py) with the two HTML files in their original subdirectories. No vault access is needed. From this directory run the following commands.

```sh
python3 keyboard.py --check
python3 keyboard.py
```

The first command checks the complete SHA-256 hashes of the draft preview and [activity replay](round-6/activity.html) (`9ff8c3227c56ab83`). The second requires Python Playwright and Chromium. Set CHROMIUM to the executable path if needed.

At 390 × 844 and 1366 × 900 the test uses Tab, Shift+Tab and keyboard controls. It checks every proposal field, retry ID, stale block and focus after discard. It also checks the expanded hour while both reads finish, with focus staying on Refresh or moving to the time range selector. The script opens synthetic local files and blocks network requests.

The hash check passed on the published copies and rejected a modified test file. Design subsequently passed all 12 browser cases on the pinned revision. Earlier keyboard results for the original preview and Design prototypes apply only to those revisions.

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

The four Node runs produced identical final markup with either read finishing first and focus staying on Refresh or moving to the role filter. The offline example also passed a simulated recovery and repeat failure in both orders. The generated Python test compiled. Design independently exercised this reader at both widths on both copies as recorded above. The Building argument requires the matching reviewed reader. Append it only as a third disposable input. Use `--demo` alone to rebuild the example.

SHA-256 prefixes are `7b58016519487733` for the reader, `9ff8c3227c56ab83` for the offline example and `c4e5386cef51307f` for the generated Team copy.

## Results by revision

| Review | Verified on disposable inputs | Further evidence needed |
| --- | --- | --- |
| [Draft and fixture checks](round2.mjs) | A stale proposal made zero writes. The r1 HTML precedes D1. The persisted r2 fixture reopened with T3 still waiting and R1 open. | Independent owner write and fresh read-back |
| [Orchard → Harbour → Orchard](round-3/check.mjs) | Both 01:00 and 01:01 switches cleared the editor. Eight fresh proposals had distinct operation IDs. Unchanged retries retained the ID. Changing revision within the same dataset blocked stale export. | Trusted hosted dataset binding |
| [Delayed refresh](round4.mjs) | The Node replay preserved expansion, respected a focus change during the 120 ms read and ignored a late result. | Hosted behavior after integration |
| [Same-second handovers](round5.mjs) | Design → Dev and Dev → Conductor remained visible together. The summary, cards and latest reports were identical under both completion orders. A reversed role configuration reversed display order as expected. | Hosted behavior after integration |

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
