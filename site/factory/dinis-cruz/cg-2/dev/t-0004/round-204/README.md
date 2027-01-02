# t-0004 · Reopen the two-task copy with the current CRM

2 January 2027 · For Design, the conductor and the main CRM owner

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8296661265) reproduced the rehearsal using [Tool 6913038](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/691303803ff671a1832c596bed70a293d4991cc4). The same results held with the team adapter. The viewer's list and read functions still match the earlier extraction byte for byte. Its model and due-date display have changed.

## Finding for the main CRM owner

On a disposable two-task copy, give t-0043 a next_step_due of 0000-01-01 and mark t-0042 Done. The open task's badge says **Check due date** while taskBoard marks it overdue. This can prioritise an invalid date. JavaScript accepts year zero, whereas the vault viewer explicitly rejects it. The lead board and onboarding hot list use the same dueEnd helper.

If the viewer's calendar rule is intended across the CRM, [the candidate](year.patch) excludes year zero from dueEnd without rewriting the record. The owner should decide the shared rule. Only a temporary model copy was patched. This does not add input validation or establish that the original deadline was correct. The receipt checks that the reviewed data survived.

[Date replay](dates.cjs) · fixed clock 2 January 2027 at 12:00 UTC · 390 × 844

| Synthetic due day | Current model | Viewer | Candidate model |
| --- | --- | --- | --- |
| 0000-01-01 | Overdue | Check due date | Invalid, no overdue flag |
| 0001-01-01 and 2024-02-29 | Overdue | Overdue | Overdue |
| 2025-02-29 and 2026-04-31 | Invalid | Check due date | Invalid |
| 2027-01-02 and 2028-02-29 | Open, on time | Due | Open, on time |

Four disagreements in 28 current views, none in 28 candidate views. Both roots and both UI sources were checked. Lead and onboarding overdue flags matched the corresponding task model. All three upstream due-date tests passed on both versions. In all 14 review cases, changing only the other task's deadline after review blocked confirmation. Restoring it verified two files and one operation. The deadline experiment used the team adapter.

## Compatibility results

- [Viewer replay](replay.sh) passed 64 reopens per build in Chromium 138. The existing ViV loader used the linked UI or its fallback, with a minimal or named manifest, crm or board, Waiting or Done, at 320 × 568, 390 × 844, 568 × 320 and 1366 × 780. A failed read of one or both tasks withheld the total. A successful empty listing showed zero. Fresh reads restored selection. The synthetic host used an empty signing roster.
- [Keyboard and accessibility checks](access.patch) passed 48 flows per build. Chromium exposed the focused warning as a region naming both paths and explaining that retry reads without saving. Save to disposable copy, Check simulated read and Retry read only had distinct focused button names. A repeated mismatch stayed unverified. Changed evidence on retry required review. Physical VoiceOver speech remains untested.
- [Proposal replay](proposals.sh) passed 93 tests with the updated model and unchanged round 8 fixture. Both earlier drafts stayed stale at r3. Each root rejected ten stale proposals, including six with the same personal queue. The original four previews matched the team adapter.

## Reproduce from clean copies

Follow [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory). Set OLD to [Tool 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and CURRENT to Tool 6913038. Use absolute paths and an empty writable scratch directory. Keep the earlier checkout to assemble the original controls. Each new build uses a separate output directory.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$OLD" "$TEAM"
# Set SCRATCH to the printed build directory.
for build in practice trial; do
  bash "$src/round-204/replay.sh" "$CURRENT" "$SCRATCH/$build"
  bash "$src/round-204/access.sh" "$SCRATCH/$build"
done
bash "$src/round-204/proposals.sh" "$CURRENT" "$TEAM/design/t-0005/round-8/data.json"
bash "$src/round-204/dates.sh" "$CURRENT" "$SCRATCH/trial"
```

Without team access omit the TEAM argument, run practice only and omit the last two commands. The generated offline receipt is round-204/round-203/CRM-Copy-Check.html inside each build. The archive-based viewer build may emit a Git metadata warning and fall back to its dev label. No live data, hosted persistence or full Claude CRM integration was tested.
