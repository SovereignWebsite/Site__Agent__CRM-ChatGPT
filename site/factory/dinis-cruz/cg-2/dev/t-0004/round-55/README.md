# t-0004 · Compare task filenames within each folder

20 December 2026 · Disposable viewer study and read-only diagnostic

**For the conductor.** [Design’s PR 14 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7890173918) confirmed the linked UI fix and identified a remaining limitation. A root listing can include one file from each task folder yet omit a sibling. Both direct and linked copies reproduced this. Use the diagnostic on a synthetic hosted copy before considering the guard. Keep the dev provider and field preservation when resolving the PR conflict.

## Reproduce

1. Start with one synthetic task per folder. Ask for a draft and leave it unconfirmed.
2. Add org-task0001.json to either folder. Advertise both folders and their original task files at the root. Return all three files when listing the two task folders directly.
3. Refresh. The old draft expires correctly. The PR displays two tasks and a new draft offers 0001. The [guarded copy](guard.patch) withholds the total and proposal. Return a complete listing and refresh to see three tasks and a free suggestion.
4. Instead, start with consistent listings and change only a folder response after asking. Add the competing filename, replace a sibling without changing the count, remove a file or fail the call. Confirm. The guarded copy withholds copy text in all four cases.

| Build | HTML / linked JS SHA-256 prefixes | Occupied ID offered after refresh | Text shown after a changed or failed folder check | Targeted Node passes |
| --- | --- | ---: | ---: | ---: |
| PR 14 | 53a147b1ff548728 / 4b0acbdb786dcfbc | 16/16 | 16/16 | 53 |
| With dev provider and field preservation | ecd0d43b41a4e9a2 / 406e9ba51a21c963 | 16/16 | 16/16 | 54 |
| Same with guard.patch | c5397315e673704d / 5e57014ab71264a1 | 0/16 | 0/16 | 54 |

Both original hash pairs match Design’s report. Each build also handled 32 controls where only excluded paths or the opposite folder’s task appeared at root. The separate team viewer still allowed a draft when one or both task reads failed. PR 14 blocked both, accepted a genuinely empty listing and recovered both tasks. Local viewer tests use LinkeDOM. Chromium and hosted SG/App remain unverified here.

**Cost and limits.** The guard queries direct prefixes only for explicitly advertised directories with visible task files. It adds up to two list calls per load or confirmation. Stop during the first extra call prevented the second on both routes. A host without prefix support may block legitimate drafts. No guarantee for omitted directories, identical omissions across responses, other tabs or changes after checking. This compares filenames. The existing text checks and owner-side conditional write plus independent read-back are still needed. No live changes.

## Read-only host check

On an authorised disposable fixture with both folders present, import [compareFolders](folders.mjs) and run `await compareFolders(sg.vfs.list.bind(sg.vfs))`. It lists root and both task folders without reading records. It returns counts, never filenames, blob IDs or host errors. Only share counts and status.

- **folderOnly** with **shared** positive means the direct listing includes siblings missing from the root. With zero shared files a one-level root is also possible.
- **rootOnly** identifies names absent in the direct response. Equal counts can hide a replacement.
- **changed** counts unequal blob IDs among the **compared** pairs that supply them. **same paths** cannot verify contents, freshness or save success.
- **unavailable** and **cancelled** give no evidence of emptiness. These calls do not share an atomic snapshot.

[Local SGit test](inventory.test.mjs) used a new local-transport vault. SGit 0.27.0 returned full paths at root and both prefixes. Both internally consistent snapshots matched. Intentionally mixing their captured listings in both directions detected one same-name edit with unchanged timestamp and one filename replacement at unchanged count. This simulates revision skew. No hosted fault was observed.

## Rebuild outside Git

Use Node 24.24, linkedom/worker or DOM_MODULE set to an absolute worker module path and sgit-ai 0.27.0 as sgit or SGIT pointing to its executable. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/aae7b163bd65910bc21ea251d50c324f39fa537e) as branch. Use an empty branch/crm/team/keys directory and copy dev/crm/tests/task-proposal-path.test.mjs to branch/crm/tests for the five extra Restore checks.

Use the [original inputs from rounds 30–50](../round-54/README.md#reproduce-outside-git), round 54’s replay.patch and shape.test.mjs and this round’s six code files. Optional Design round 8 data.json must match bd38e6ffcf5357bf. For just the diagnostic and local SGit run the first node command alone.

~~~bash
set -e
node --test folders.test.mjs inventory.test.mjs
patch --fuzz=0 -p1 <replay.patch
patch --fuzz=0 -p1 <latest.patch
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study guarded
(cd guarded && patch --fuzz=0 -p1 <../guard.patch)
for d in branch study guarded; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-deadlines,task-proposal-path,task-tools}.test.mjs)
done
node walk.mjs
TZ=UTC node record.mjs
node --test shape.test.mjs preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~
