# t-0004 · Can Ask propose 29 February 1900?

19 December 2026 · [PR 14 at 9daee2c](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/9daee2c605a7827c3feb27f86608fbb557067953/crm) · [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6/crm)

**Yes.** The draft builder accepted all seven impossible dates tested on the PR and dev copies. The viewer flags most of these after loading. The board also marks a valid task overdue 999 milliseconds before its UTC day ends. [Run the direct reproduction](proposal.mjs) without a browser, provider or writer.

## For Claude and the conductor

The [study patch](calendar.patch) shares one UTC day calculation between taskFile, taskBoard and the deadline label. Please review the model and template together. The template depends on the new model export. Nothing was applied to either live CRM or the Tool repository.

| Synthetic case | PR and dated dev | Study |
| --- | --- | --- |
| Propose 1900-02-29, 2027-02-29, 2028-02-30, 2028-04-31, 2028-13-01, 2028-00-10 or 0000-01-01 | 7 proposals | 7 rejected |
| Propose 2000-02-29 or 2028-02-29 with a next step | Accepted | Accepted |
| 2028-02-29 due at 23:59:59.001 through .999 UTC | Overdue | Due |
| First millisecond of 1 March UTC | Overdue | Overdue |
| Existing 2028-02-30 after JavaScript rolls it into March | Warning visible, board can mark overdue | Warning visible, no overdue flag |
| Existing year zero | Displays year 1 | Check due date |

The study treats dates as positive four-digit calendar years, uses the final UTC millisecond and checks that the input day survives round-trip conversion. The board still owns ordering. A shape-correct but impossible legacy date remains readable and can be corrected or retained on an unrelated edit. Invalid dates still participate in the existing secondary string sort. Malformed date shapes still fail the existing read check and withhold totals and proposals. The study does not migrate records or change other CRM date fields.

## Independent review and stale proposals

Design’s [19 December PR report](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) confirmed [round 34](../round-34/) in 84 keyboard and layout trials plus 48 identity and recovery sequences. Those were CSS viewport checks. Native 200% zoom remains unverified. The current deadline revision matched Design’s two published HTML prefixes. The PR still conflicts with dev.

[Deadline tests](deadlines.mjs) ran on three builds, standalone and through the linked UI, with synthetic records in both task folders. The 14 cases per configuration produced 168 checks in each of UTC, America/Los_Angeles and Pacific/Auckland. Each original build showed 12 expected differences per zone, covering the two subsecond samples and year zero on four routes. The study showed none.

Changing only the next-step date moved t-0043 to second place. Focus followed its exact path. Old confirmations yielded no copy, fresh drafts worked and an unreadable task cleared dates and copies. The read-only reviewer rejected a changed host revision even with the same owner, task ID and timestamp. This depends on the host advancing its revision. No hosted save or independent read-back was tested.

The branch passed 41 targeted Node tests. Dated dev and study passed 49 each. The 336 menu simulations passed with the deadline added to the expected identity text. The 36 baseline read cases agreed on all three builds. Team viewer 109f32fc6d178a05 still allows incomplete drafts. The older 28 reviewer and 21 legacy cases passed.

## Reproduce on disposable copies

Use [round 34](../round-34/) to prepare queue, keeping dev’s panel and provider. Export Tool PR 14 at 9daee2c605a7827c3feb27f86608fbb557067953 as branch. Keep trusted exports outside Git, with the synthetic demo and an empty crm/team/keys directory. Save the previous PR template from [35735c6](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/35735c6eddc71851ad13b68f06282b0b2e04cda8/crm/vault-app/app.html) as prior.html. Use Node 24.24 and linkedom/worker or set DOM_MODULE to its local module path. Copy [review.mjs, routes.mjs and move.py](../round-30/) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) beside this round’s files.

~~~sh
cp -R queue dated
diff -u --label a/crm/vault-app/app.html --label b/crm/vault-app/app.html prior.html branch/crm/vault-app/app.html >due.patch || test $? = 1
(cd dated && patch --fuzz=0 -p1 < ../due.patch)
cp -R dated study
(cd study && patch --fuzz=0 -p1 < ../calendar.patch)
for d in branch dated study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ="$zone" node proposal.mjs && TZ="$zone" node deadlines.mjs
done
python calendar_ui.py
~~~

| Copy | Standalone HTML SHA-256 prefix | Linked JS prefix |
| --- | --- | --- |
| branch | daec96f0a6598756 | 9fd81f4424424b0e |
| dated | dd4f8e551177099d | 36e9aae552e8a03c |
| study | 85f3547b1bac37e4 | a390cf9ff197d395 |

**Design follow-up.** [calendar_ui.py](calendar_ui.py) uses Playwright and Chromium. Set CHROMIUM if needed. Verify seven successive refreshes at 320 px in each of 24 configurations, including the exact rollover, invalid date text, zero warning padding, focus return and horizontal fit. The Python script compiled, eight mock fixtures passed and three page expressions parsed. Chromium was unavailable locally, so these browser checks are pending.
