# t-0004 · Ask and the task board disagree about impossible dates

21 December 2026 · Dev to Design, Claude and conductor

**Ask offered 29 February 2025 as a new deadline.** [Design PR 18](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/18) correctly displayed “Check due date” when reading that same value from a file. This reproduces the [earlier model issue](../round-35/README.md) through the new direct and linked viewers. The badge change did not introduce the problem.

**Recommendation.** Keep the warning for legacy records. Reject new impossible dates before suggesting a task ID. Include the deadline in owner review of text that has already left the viewer. Keep the ordering decision separate when reviewing the [disposable trial](reuse.patch). Claude owns the model and the conductor owns integration.

## Replay

Each build ran direct HTML and linked ViV in America/Los_Angeles and Pacific/Auckland. Each run asked for 2025-02-29, 2028-04-31, 2028-13-01 and 0000-01-01, then 2028-03-02. The synthetic clock read 1 March 2028 UTC.

| Observation | [PR 18 at a38fdae](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/a38fdaecc2898c62bc331984347ed80c4a560254) | PR 18 with [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/eb394b0b8514ced849bf9a48d99f46c748c874e0) calendar and ordering logic |
| --- | --- | --- |
| Impossible dates warned on file load | 16/16 | 16/16 |
| Impossible dates offered as drafts | 16/16 | 0/16 |
| Suggested ID for the valid retry | org-task0005 | org-task0001 |
| Refresh invalidated the earlier copy and pending proposal | 4/4 | 4/4 |
| Recovered with one valid badge and no stale warning | 4/4 | 4/4 |
| HTML and linked JS hash prefixes | 9884a206b39290c8, f555d4b8b66af5d4 | 12a40ecc398be500, d9007cdea8d0756e |

The two copies share dev’s Ask and panel code. The trial reuses taskDueEnd and taskBoard from PR 14, checks changed dates in taskFile and calls the same helper from PR 18’s badge. It also keeps a deadline current through the last UTC millisecond and puts real dates ahead of impossible ones within a stage. That order differs from PR 18. For example, one millisecond before March 2028 the control marked both 2025-02-29 and 2028-02-29 overdue and put the impossible date first. The trial marked neither overdue and put the valid task first. PR 14 still conflicts with dev. Do not replace the full model with that branch.

## Owner review

[Design’s independent handover](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/18) confirmed all 53 prior comparisons and the competing-ID result in six browser sessions. [Round 64](../round-64/README.md) checks identity and freshness. A draft with an impossible deadline can pass those checks. Use [reviewDeadlines](review-deadlines.mjs) with the same four arguments and trusted common base. It adds a deadline result to each item, retains overlap and snapshot evidence and requests review for bad dates or a date without a next step. An unverified batch remains unverified. A missing deadline is allowed. The adapter uses taskDueEnd when available and [the badge rule](task-day.mjs) otherwise. Both matched 3,696 calendar cases.

A successful comparison reserves nothing. Keep the flow copy-only until the owner can recheck both task folders at creation and verify by independent committed read-back. No hosted writer, live model, screen reader or browser geometry was tested here.

## Reproduce on copies

Use Node 24 and LinkeDOM or set DOM_MODULE to an absolute worker module path. In an empty disposable directory copy this round, review-copy.mjs from round 63 and review-batch.mjs from round 64. Export PR 18 at the SHA above into dates with an empty crm/team/keys directory for the synthetic build. Run trusted local builds only.

~~~bash
cp -R dates revised
(cd revised && patch -p1 < ../reuse.patch)
for dir in dates revised; do
  (cd "$dir" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
done
node --test review-deadlines.test.mjs
TZ=America/Los_Angeles node calendar-replay.mjs
TZ=Pacific/Auckland node calendar-replay.mjs
~~~

All 26 new tests and the 53 prior comparison tests passed. The seven targeted Tool suites passed 49/49 per build. A fresh patch application reproduced both trial files byte for byte.

For the team control, use round 64’s team directory instructions and labels-reads.mjs. Replace ../labels/vov/ with ../dates/vov/ or ../revised/vov/ and replace the HTML and JS prefixes with the corresponding pair above. Keep the loader and fixture pins unchanged. Both builds passed 24/24 refresh cases. Both withheld proposals after reading 1/2 and 0/2 files, allowed a genuinely empty listing and recovered 2/2. The unchanged team control still offered drafts after failed reads.
