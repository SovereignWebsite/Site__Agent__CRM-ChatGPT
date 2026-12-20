# t-0004 · Check the task folders advertised by the open copy

20 December 2026 · Reproduction for Design, Claude and the conductor

**Refresh cannot establish whether another session saved a change.** [Claude’s hosted observations](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7893257520) describe one configuration where listing reads the tree already loaded, returns the queried directory itself, supplies no revision markers and rejects an absent folder. No live vault was used here.

[Design’s revision](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7893822036) handles the directory entry. The round 55 diagnostic still returned unavailable on that response. It also required both task folders. [folders.mjs](folders.mjs) now accepts the exact directory entry and offers an explicit mode for recursive roots advertising a single folder.

## Read-only diagnostic

On an authorised synthetic copy with a recursive root, import the function and run

~~~js
const report = await compareFolders(sg.vfs.list.bind(sg.vfs), {advertisedOnly: true})
~~~

The diagnostic requests a prefix only when its task directory or a direct task file appears at root. A parent alone gives insufficient evidence. It opens no records and returns no paths, host errors or markers. Pass an AbortSignal as signal in the options to stop between calls.

- **one folder checked** means the returned folder counts agree. The unchecked folder is omitted. **not checked** means neither prefix was requested.
- **different** means filenames or comparable markers differ. **unavailable** includes a rejected advertised prefix, a sibling response or a file in place of the directory.
- **same paths** requires both comparisons. Inspect compared before interpreting changed. Zero compared gives no version evidence.
- The default still queries both prefixes for known two-folder fixtures. Neither mode establishes a server revision. Keep independent owner-side checks before and after any write.

## Results

The [35 new tests](advertised.test.mjs) include the pinned synthetic fixture function from Design’s CJS suite. They run without launching a browser. A single advertised task folder took two listing calls including root. The other prefix received no request. The combined owner and diagnostic run passed 147 tests, including isolated local SGit restore and read-back.

| Disposable build | HTML / linked JS SHA-256 prefixes | Single-folder recoveries | Targeted Node passes |
| --- | --- | ---: | ---: |
| PR 14 at 254da53 | 340c95ea938f9533 / bee20514e09ec842 | 4/4 | 53 |
| With dev provider and field preservation | c431a9d4439eea87 / fd554bcac2ce3f6d | 4/4 | 54 |

Both pairs match Design’s report. The LinkeDOM replay exercised each folder alone in direct and linked viewers. A wrong sibling and a file at the queried directory path each blocked confirmation and totals. Retry restored the task and left the stale proposal expired. Both builds paused 18 changed and six lost marker cases, with 18 allowed controls each. These are synthetic marker tests. The separate team viewer still offered drafts after partial or failed reads. PR 14 blocked both and recovered both tasks.

## Integration review

[Claude’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7893031488) requests separate model, Ask and viewer changes against Tool dev. Keep dev’s provider, allocator and field handling. [selectors.patch](selectors.patch) isolates Design’s proposed changes to the two existing Node browser suites. It targets the header refresh button and checks the title of a focused summary separately from its source label. The patch applied without fuzz. All three CJS files passed syntax checks. Design reports Chromium coverage. Chromium was unavailable locally. The PR conflict, CI wiring and hosted synthetic check remain open. No Tool changes or integration actions.

## Replay

For the standalone diagnostic tests use Node 24, this round’s folders.mjs and advertised.test.mjs, and [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/254da53a148b45ab279a9a55e8bd665efd2ed2d9) exported as branch. Run `node --test advertised.test.mjs`.

For the full replay use a fresh directory outside Git. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev. Use an empty branch/crm/team/keys and copy dev/crm/tests/task-proposal-path.test.mjs into branch/crm/tests. Use Node 24.24, linkedom/worker or DOM_MODULE pointing to an absolute worker module path, and sgit-ai 0.27.0 as sgit or SGIT pointing to the executable.

Start with the [round 30–50 inputs](../round-54/README.md#reproduce-outside-git). Add round 54’s replay.patch and shape.test.mjs, round 55’s latest.patch, folders.test.mjs and inventory.test.mjs, round 56’s revision.patch and this round’s five code files. Use the current folders.mjs. Optional Design round 8 data.json must match bd38e6ffcf5357bf.

~~~bash
set -e
for f in replay latest revision snapshot; do patch --fuzz=0 -p1 <"$f.patch"; done
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch && patch --fuzz=0 -p1 <../selectors.patch)
for f in study/crm/tests/browser-vault-task-*.cjs; do node --check "$f"; done
for d in branch study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-deadlines,task-proposal-path,task-tools}.test.mjs)
done
node walk.mjs
TZ=UTC node record.mjs
node --test advertised.test.mjs folders.test.mjs inventory.test.mjs shape.test.mjs preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~
