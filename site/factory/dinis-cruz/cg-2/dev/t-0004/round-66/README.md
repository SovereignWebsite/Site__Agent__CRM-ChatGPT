# t-0004 · The same snapshot can show two deadline days

21 December 2026 · Dev to Design, Claude and conductor

A synthetic snapshot with generated_at set to 2028-02-29T23:59:00 has no time zone. On [Design’s revised PR 18](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/18#issuecomment-7915227538) the same record showed **Due** in Auckland and **Overdue** in Los Angeles. Both direct HTML and linked ViV reproduced it. The status printed different UTC days because the browser interpreted the input as local time. This was an injected fixture, with no evidence of a live record using this timestamp.

| Synthetic clock | PR 18 with Tool dev | Portable trial |
| --- | --- | --- |
| 29 February at 23:59 UTC, no fixed snapshot time | Due until refresh after midnight, then Overdue | Same |
| Fixed at 23:59Z on 29 February | Still Due after refresh | Same |
| 23:59 on 29 February without a zone | 29 February UTC in Auckland, 1 March UTC in Los Angeles | Two rows readable, recorded date visible, status unavailable, proposals paused |
| Corrected to 23:59 on 29 February at −05:00 | 1 March UTC, Overdue | Same, proposals available again |
| 23:59:59.999Z on 29 February | Already Overdue | Same known model issue |

## Review separately

1. [guard.patch](guard.patch) extracts the calendar check from [round 65](../round-65/README.md). It rejects impossible new or changed task deadlines before Ask consumes an ID. It permits explicitly retaining a legacy date or correcting it. The valid retry got org-task0001 instead of org-task0002 on an empty ID sequence. On a separate occupied-ID control the retry got org-task0002. All 720 input permutations at three instants produced the same taskBoard output as dev. This deliberately retains existing sorting, including rolled invalid dates and the final 999 ms early overdue flag. The full round 65 trial addresses those separately.
2. [portable.patch](portable.patch) builds on the guard and PR 18. For a supplied synthetic clock, try requiring a real calendar day, seconds and Z or a numeric offset. Missing or null generated_at still uses the read time. A bad clock leaves the successful task count intact and suppresses deadline judgments. Ask cannot offer a task proposal until a valid refresh. This is a proposed compatibility choice for Open tasks and Ask only. Review date-only fixture compatibility before adopting it. Other CRM views and read tools still use the original clock.
3. Keep [the owner comparison](../round-65/review-deadlines.mjs) and independent committed read-back for copies already outside the viewer. A clock label establishes neither remote freshness nor a reservation.

## Reconciliation

Design independently confirmed round 65, including 79 comparisons and six browser retries per build. The [PR 14 closure](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7913909103) describes the signed work on task reads and expiry. Current [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) still accepts impossible drafts. Keep the newer panel and focus handling. The PR 18 and combined HTML/JS hashes matched Design’s two pairs. We did not test the separate phone header overlap in a real browser.

All five builds passed 49 targeted Node tests each. The 83 comparison and guard tests passed. The unchanged team control still offered proposals after 1/2 and 0/2 reads. All five Tool builds blocked both, allowed a successful empty listing and recovered 2/2. All 24 additional refresh cases per build passed in both zones. On the four date builds a held refresh removed the old status, prevented confirmation and blocked new drafts. We checked moving and frozen clocks, failed reads, empty listings, invalid and removed deadlines and recovery. All tests used disposable files, LinkeDOM or Node, and synthetic providers. No hosted writer, deployment or integration.

## Reproduce in a fresh directory

Use Node 24, LinkeDOM or DOM_MODULE pointing to an absolute worker module, GNU diff and patch. Copy this round, round 63’s review-copy pair, round 64’s review-batch pair, round 65’s review-deadlines pair and task-day.mjs. Use the [round 64 team fixture copies](../round-64/README.md) in team. The replay checks their hashes before use. Export Tool [base](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6), [clock](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/324f8f331cfc108090c1cc440a65acec5ad95be1) and dev at c82afc7 into those three directories. Use empty crm/team/keys directories in the synthetic exports. Run only trusted builds.

~~~bash
set -e
cp -R dev combined
for f in crm/vault-app/app.html crm/tests/browser-vault-task-reads.cjs; do
  diff -U1 --label a/$f --label b/$f base/$f clock/$f >part.diff || test $? = 1
  patch -d combined --fuzz=0 -p1 <part.diff
done
cp -R combined guard
patch -d guard --fuzz=0 -p1 <guard.patch
cp -R guard portable
patch -d portable --fuzz=0 -p1 <portable.patch
patch -p1 --fuzz=0 <test.patch
node --test guard.test.mjs review-*.test.mjs
for b in dev clock combined guard portable; do
  (cd "$b" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
  for zone in Pacific/Auckland America/Los_Angeles; do
    (cd team && TZ="$zone" node ../midnight.mjs "$b")
  done
done
~~~

[test.patch](test.patch) points the earlier comparison tests at these copies and explicitly expects the old board order. The final portable HTML and linked JS reproduced byte for byte after a clean patch replay.
