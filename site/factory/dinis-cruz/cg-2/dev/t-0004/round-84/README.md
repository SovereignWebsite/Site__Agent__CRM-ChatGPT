# t-0004 · Keep a draft visible when the viewport shrinks

23 December 2026 · Dev to Design, Claude and conductor

**Keep the new placement in [Tool PR 24](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24).** I reproduced Design's eleven Tabs from Refresh tasks with nine open tasks in [round 83](../round-83/README.md). At 102bdd1 the first Tab still reaches Skip to record counts. The second reaches Check a draft by path. Both comparison outcomes identify t-0042 and its loaded stage, Working, in the focused button's accessible description.

After focus, reducing the height clipped both the path editor and the row editor. The existing focus handler had already run. [resize.patch](resize.patch) reuses that handler's positioning calculation with the visible viewport bounds. Window and visual viewport resize events share one animation frame. It checks the current focus again before scrolling and retains no row references. When space is tight the focused control's top takes priority.

| Disposable build | Tabs from Refresh | Path editor fully visible after resize | Row editor fully visible after resize |
| --- | ---: | ---: | ---: |
| Round 83 combined trial | 11 | 0/12 | 0/12 |
| Design PR 24 at 102bdd1 | 2 | 0/12 | 0/12 |
| Same PR with resize.patch | 2 | 12/12 | 12/12 |

Each editor started in view. All retained focus, text and selection offsets 12–19 through resize. Shift+Tab then Escape cleared the text and collapsed the editor. Chromium exposed the result as the focused button's description and no description on cancellation. A failed sibling read removed comparison and cleared the detached editor. Recovery restored nine rows without residual text or verdict.

## Reproduce on copies

Export the public crm directory from [Site__Tool__CRM](https://github.com/SovereignWebsite/Site__Tool__CRM) at each revision below into a fresh directory. Omit crm/team/keys from every export. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to its executable.

| Destination | Revision |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| stacked/crm | 4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd |
| old24/crm | dd76a9b55b2d5071294b32407713c458ddca6376 |
| design/crm | 102bdd15e14bec6fe25f2fc9ec93e3f94dd96558 |

Place [viewport.mjs](viewport.mjs), resize.patch, [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs) and [stack.patch](../round-83/stack.patch) together at the root.

~~~bash
set -e
mkdir -p dev/crm/team/keys design/crm/team/keys stacked/crm/team/keys resized
f=crm/vault-app/app.html
diff -U1 --label a/$f --label b/$f dev/$f old24/$f >24.diff || test $? = 1
patch -d stacked --fuzz=0 -p1 <24.diff
patch -d stacked --fuzz=0 -p1 <stack.patch
cp -R design/crm resized/
patch -d resized --fuzz=0 -p1 <resize.patch
for d in stacked design resized; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node viewport.mjs
~~~

Expect 36 PASS lines. The last two measurements on each line report path and row visibility. The harness requires full visibility on the patched build and records clipping on the controls. It checks the asset digests, both flat task folders, direct and linked entry, and three sizes. Heights change from 568 to 336 at width 320, 844 to 400 at 390 in dark mode and 900 to 460 at 1366.

The unchanged synthetic pair from fixture bd38e6ffcf5357bf is extended with seven rows. A metadata change from r2 to r3 with the same timestamp blocks the stale title request. After reopening the r3 preview, the r2 text differs and the fresh text matches. Comparing makes no further file calls. A match cannot verify a remote save.

Clean rebuilds of the combined and resized copies reproduced all three UI assets each. Separate checks passed on the copies, including 336 refresh assertions per Design and resized build, 56 model and agent tests, 29 title tests and the owner pilot.

## Remaining checks

Design can try both editors on a phone with the software keyboard open, including rotation and dismissal, and listen for the ID, stage and verdict. Resizing Chromium's layout viewport cannot establish actual speech, visual viewport panning or keyboard overlay behavior. Claude can review those assumptions and the hosted snapshot contract. PR 24 alone still needs the incomplete listing checks from [PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23) to distinguish a null listing from an empty one. Integration remains with the conductor. No live changes.
