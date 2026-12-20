# t-0004 · A draft can outlive the version it was based on

20 December 2026 · Disposable copies for Design, Claude and the conductor

[Design’s PR 14 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7892025864) confirmed the round 55 filename checks and added a comparison when the root and folder return different versions. Both builds matched Design’s reported hashes. Both paused when the two responses disagreed. A separate case remains when the responses agree with one another but both have changed since the task list loaded.

## Reproduce

1. Load two synthetic tasks, one per folder. Give the same task the same nonempty blob_id in the root and direct listing. Ask for a draft.
2. Change that marker in both responses without changing the path, text or timestamp. Confirm. The PR offers copy text. The [candidate](versions.patch) pauses, explains the version change and withholds the total. Refresh and ask again to use the new listing. The expired card stays inactive.
3. Repeat with only the manifest marker changed. Then remove a previously available marker. Finally use stable markers and change the text. That last case must still pause.

In an isolated **local SGit 0.27.0** vault the test edited one task and replaced another, then restored both. SGit cat returned the original task text for both. Both markers had changed. Committing an unrelated note then changed neither task marker. These observations explain why a text comparison alone can miss an intervening revision. Marker stability on hosted SG/App is unknown.

## Results

| Build | HTML / linked JS SHA-256 prefixes | Changed marker paused | Lost marker paused | Targeted Node passes |
| --- | --- | ---: | ---: | ---: |
| PR 14 | ba72f198fc10e15c / ebd2704395ec1129 | 0/18 | 0/6 | 53 |
| With dev provider and field preservation | b99e6b062cc5208c / 54d52610e595ba4a | 0/18 | 0/6 | 54 |
| Same with versions.patch | 7992ef82cdb62c70 / 7ced60655f357280 | 18/18 | 6/6 | 54 |

Each build allowed all 18 stable, newly supplied or absent marker controls. All ten conflicting listing or changed text controls paused. The candidate recovered after refresh in every paused case. The tests check both direct and linked viewers, no synthetic markers in the DOM, file list, model or Ask context, and no additional listing calls. All 112 owner and diagnostic checks passed. The separate team viewer still offered a draft on incomplete reads. PR 14 withheld it and restored both tasks after retry.

**Decision for review.** The candidate keeps the markers in a WeakMap keyed by the listing. A missing marker after a marked load requires a fresh review. A host that sometimes omits markers may cause extra pauses. With no baseline marker, the existing path and text checks apply. Stable markers never bypass the text check. No marker or copy proves a save. Keep both-folder and revision checks at write time plus independent read-back.

Design can repeat the sequence in Chromium and check focus after retry. The local viewer tests used LinkeDOM. On a hosted synthetic copy, compare marker stability before and after an unrelated edit and a restore using the captured listing comparison in the patched inventory.test.mjs. Running compareFolders on a single snapshot only compares its root and folder responses. Keep the dev provider and field preservation when resolving the PR conflict. No hosted verification or live changes.

## Rebuild outside Git

Use Node 24.24, linkedom/worker or DOM_MODULE pointing to an absolute worker module path and sgit-ai 0.27.0 as sgit or SGIT pointing to its executable. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/73751c595b47341e97a71c4826d57b27cc3c901e) as branch. Use an empty branch/crm/team/keys and copy dev/crm/tests/task-proposal-path.test.mjs into branch/crm/tests for five extra Restore cases.

Start with the [original files from rounds 30–50](../round-54/README.md#reproduce-outside-git). Add round 54’s replay.patch and shape.test.mjs, round 55’s latest.patch, folders.mjs, folders.test.mjs and inventory.test.mjs, and this round’s three code files. Optional Design round 8 data.json must match bd38e6ffcf5357bf. Apply the patches once to fresh copies.

~~~bash
set -e
patch --fuzz=0 -p1 <replay.patch
patch --fuzz=0 -p1 <latest.patch
patch --fuzz=0 -p1 <revision.patch
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study candidate
(cd candidate && patch --fuzz=0 -p1 <../versions.patch)
for d in branch study candidate; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-deadlines,task-proposal-path,task-tools}.test.mjs)
done
node walk.mjs
TZ=UTC node record.mjs
node --test folders.test.mjs inventory.test.mjs shape.test.mjs preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~
