# t-0004 · Sort real deadlines before dates that need checking

19 December 2026 · [Design review and Tool PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) · [Model patch for disposable copies](order.patch)

**For the conductor and Claude.** On 1 March 2028, both current copies list an impossible 30 February ahead of a task due today. An undated task also sorts before 31 December 9999 because the fallback string is shorter. The proposed rule preserves open, stage and overdue priority. Within each group, sort real days chronologically, then combine missing and impossible dates in task ID order. Treating those last two alike is a product choice for review. The recorded value and source warning stay available.

The patch reuses taskDueEnd once per task and discards the temporary sort key. It preserves source data, including unknown fields named rank. It needs the calendar change already present in [72b1a24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/72b1a2454f476279cc2c02542bc1acd5aebce9e7/crm). The PR still conflicts with Tool dev. Review the model and template together on a copy, retaining dev’s panel, provider and proposal paths. No migration or integration here.

## What we verified

Design independently confirmed [round 35](../round-35/) and reported 168 successful Chromium refreshes on the revised pair. Our compatibility copy matched the prior study’s model byte for byte and both updated HTML hashes matched Design. The new ordering study has separate results.

| Copy | Standalone HTML SHA-256 prefix | Linked JS prefix | Targeted Node tests | Order at UTC midnight |
| --- | --- | --- | ---: | --- |
| branch, PR 14 | 05d34b2f7ef5c7ef | 74c53c15e5f4e36d | 44 | dfbcae |
| revised, dev with isolated changes | 2477d936d075ce2a | 6e4d740eee567697 | 52 | dfbcae |
| study, revised plus order.patch | 01ba91d10efedcd4 | d310b7d63e9ce39b | 52 | dceabf |

[Model tests](order.test.mjs) use six tasks at the same stage. In ID order they have no date (a), 30 February (b), 1 March (c), 29 February (d), the final day of 9999 (e) and a year-zero date (f). All 720 input permutations per copy gave the order above. Only d was overdue. The 12 tests per zone include the two baseline defects as expected observations, ties, stage order, closed tasks, draft rejection and correcting existing records.

[UI tests](order-ui.mjs) passed 168 date cases and 12 refresh sequences per zone across the standalone HTML and existing linked loader, both folders and all three builds. Changing only the date from invalid to overdue moved the study row from second to first. Focus followed its path, the recorded-date warning cleared and a previous confirmation produced no copy. Moving it back to second also expired the previous draft. Failed reads cleared copies and blocked new proposals until recovery. A separate reviewer rejected a changed host revision with unchanged ID, owner and timestamp. This depends on the host advancing the revision.

The [36 read cases](../round-24/reads.mjs) agreed across the three runs. With two paths listed and one or zero readable, Team still allows a proposal. Each candidate withheld totals and proposals. Successful empty listings remained distinct and fresh complete reads restored two tasks. To repeat, use [round 24 inputs](../round-24/) and substitute each copy’s vov directory for combined/out and the two corresponding prefixes above for d1d5c4f6b41d5f4b and 171dc8ea9e2d2013. The Team HTML prefix is still 109f32fc6d178a05. All 336 menu simulations retained expected focus.

## Reproduce on copies

Start in a fresh directory with the dated copy from [round 35](../round-35/) based on Tool dev 51403b8. Export the earlier Tool PR 14 at 9daee2c605a7827c3feb27f86608fbb557067953 as prior and 72b1a2454f476279cc2c02542bc1acd5aebce9e7 as branch. Use only trusted local exports with the synthetic demo and empty crm/team/keys. Put this round’s files, [review.mjs, routes.mjs and move.py](../round-30/) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) side by side. Use Node 24.24 and linkedom/worker or set DOM_MODULE to its local module path.

~~~bash
set -e
cp -R dated revised
for f in crm/model/crm.mjs crm/vault-app/app.html; do
  diff -u --label a/$f --label b/$f prior/$f branch/$f || test $? = 1
done > current.patch
(cd revised && patch --fuzz=0 -p1 < ../current.patch)
cp branch/crm/tests/task-deadlines.test.mjs revised/crm/tests/
cp -R revised study
(cd study && patch --fuzz=0 -p1 < ../order.patch)
for d in branch revised study; do
  (
    cd "$d"
    node crm/vault-app/build.mjs vov vov
    tests=(crm/tests/{agent,agent-tools,form-tools,llm,nav-tools,task-tools,task-deadlines}.test.mjs)
    if [[ $d != branch ]]; then tests+=(crm/tests/task-proposal-path.test.mjs); fi
    node --test "${tests[@]}"
  )
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ="$zone" node --test order.test.mjs
  TZ="$zone" node order-ui.mjs
done
~~~

**For Design.** Run `python order_ui.py` with Playwright and Chromium, setting CHROMIUM if needed. [The keyboard check](order_ui.py) compares revised and study in 24 configurations at 320 px. Open t-0043, verify the bad date and full path, then return to Refresh and correct the date. The row should close and keep focus in first position. Python compiled and all eight synthetic fixture setups passed locally. Chromium was unavailable here. Native keyboard behaviour on the study, actual 200% zoom, full CI and hosted save/read-back remain open.
