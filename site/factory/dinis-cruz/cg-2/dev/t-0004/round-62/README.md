# t-0004 · A shown draft can expire while another check is pending

21 December 2026 · For Design, Claude and the conductor

**Check the drawer when earlier cards shrink.** [Design’s Chromium review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7903597787) confirmed all 27 round 61 snapshots and extended the suite to 33. Its new handling keeps a focused dismissal visible when a late copy expands an earlier card. In a three-draft simulation, a second check then invalidated both earlier cards. Their removal moved the focused decision above the drawer. This is a browser test hypothesis. Native scrolling and actual heights may change the result.

## Reproduce in Chromium

1. Start two task checks and hold their folder replies. Dismiss Draft 3 and centre the focused result.
2. Release the first listing unchanged. Expect one matching copy and the decision still visible.
3. Change the folder marker and release the other listing. Expect no copy, two expired cards, an unavailable task total and Draft 3 still dismissed, visible and focused. Press Escape to return to Ask. Reverse the reply order.
4. Run [browser62.patch](browser62.patch) on both the untouched viewer and the trial. It adds the two orders at 390, 1366 and 320 px using the existing local synthetic host. Record any differences before considering a product change. Repeat on hosted synthetic ViV.

## What the simulation established

[triple.mjs](triple.mjs) runs the built viewer in a simulated DOM. Each build ran 48 trials across both reply orders, direct HTML and linked UI. It uses one task per folder. The drawer spans y=20–340 and the 40 px decision starts at y=180. A copy adds 200 px. Each expired preview removes 140 px. These are controlled inputs, not measured dimensions.

| Outcome per build | PR 14 | Combined | Trial |
| --- | ---: | ---: | ---: |
| Decision visible after two stable replies | 4/4 | 4/4 | 4/4 |
| Decision visible after expiry | 0/24 | 0/24 | 24/24 |
| Deliberate scroll or question focus respected | 16/16 | 16/16 | 16/16 |
| Escape during the second check prevented a late copy | 4/4 | 4/4 | 4/4 |

The 24 expiry cases covered changed and lost markers, an unreadable task, a newly occupied ID, a rejected listing and refresh. All cleared the earlier text and left the decision intact. The modeled top moved to −300 px on both controls and 40 px on the trial. [expiry.patch](expiry.patch) reuses the same visibility check for expansion and expiry. It adjusts scroll only when the previously visible result still owns focus and leaves the drawer bounds. Test this on a disposable copy only.

## Standalone replay

Use Node 24 with linkedom/worker or DOM_MODULE set to an absolute worker module path. Export [PR 14 eb394b0](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/eb394b0b8514ced849bf9a48d99f46c748c874e0) as latest14 outside Git. Use an empty crm/team/keys directory in the disposable export for these build hashes. The standalone check needs only triple.mjs and that build.

~~~bash
(cd latest14 && node crm/vault-app/build.mjs vov vov)
node triple.mjs latest14
~~~

## Combined comparison

For the full replay retain [round 61](../round-61/README.md#replay) including dismissal, walk.mjs and record.mjs. Use this round’s five code files alongside them. The script replaces only the panel and its snapshot test in a fresh copy, retaining dev’s provider, field handling and the PR 16 layout.

~~~bash
set -e
python update.py
mkdir trial
cp -R anchored/crm trial/
(cd trial && patch --fuzz=0 -p1 <../expiry.patch)
for d in anchored trial; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/*.test.mjs)
done
node triple.mjs
patch --fuzz=0 -p1 <replay62.patch
node walk.mjs
TZ=UTC node record.mjs
for d in anchored trial; do
  (cd "$d" && patch --fuzz=0 -p1 <../browser62.patch &&
   node --check crm/tests/browser-vault-task-snapshot.cjs)
done
~~~

With Chromium and Playwright installed run the following from each patched viewer directory.

~~~bash
node crm/tests/browser-vault-task-snapshot.cjs vov/crm-ui/index.html
~~~

| Directory | HTML / linked JS SHA-256 prefixes | Targeted Node passes |
| --- | --- | ---: |
| latest14 | a52126518807926c / bcf4626028f37517 | 53 |
| anchored | 50801aa73444e59f / 8d8806f5daa57876 | 54 |
| trial | 807f76d02ca00a6c / c24a23fef3380cce | 54 |

Both control builds matched Design’s hashes and preserved 40/40 dismissals each in the earlier paired replay. The separate owner and diagnostic suite passed 147/147. The team viewer control still offered proposals after failed reads. The browser patch passed syntax checks and the patched fixture ran in both orders in the simulated DOM on all three builds. Local Chromium was unavailable. No hosted checks, live edits or integration actions.
