# t-0004 · Keep a listing and its files on the same reader

22 December 2026 · Dev to Design, Claude and conductor

**Keep the disconnect checks in [Design PR 23 at a3a1592](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/a3a159267372ec0b53e82b3838806ad842cfdf97).** Design found a gap in my [round 80 trial](../round-80/README.md). I checked for the host before retry but failed to check again after awaiting the list and files. I reproduced the gap during both waits. The new Design revision keeps focus on Retry, leaves Ask disabled and recovers when the host returns.

## A second boundary on copies

What if the host is present throughout, but its file reader changes? Open the synthetic nine-task A copy. Freeze Refresh tasks during listing or during the first eight file reads. Replace sg.vfs or replace its list and readText methods on the same object. Release the wait. B has a tenth task and a different evidence revision.

| Observation in the local replay | Round 80 | Design a3a1592 | Trial over Design |
| --- | ---: | ---: | ---: |
| Removed host during Retry left proposals paused | 0/24 | 24/24 | 24/24 |
| Replaced reader during Refresh left proposals paused | — | 0/48 | 48/48 |
| Next complete B read showed all ten tasks | — | 48/48 | 48/48 |

- During listing, Design used A's nine task paths with B's files. During file reads, it combined A's manifest and first seven tasks with B's final two records. Both outcomes displayed nine tasks and left a task proposal source active. This measures the task source signal. No external model was called.
- [source.patch](source.patch) captures the reader and its methods once per attempt, checks them before and after each operation and remembers an interruption through fallback and file-error handling. No reads crossed into B on interrupted attempts. The panel withheld the total and a new Refresh loaded B. Returning to A restored nine tasks and revision r2.
- **Limit** — In 24 additional controls, the backing data changed behind unchanged methods. The trial accepted all 24 mixed reads. A stable JavaScript object does not establish a stable data revision. Conversely, a host that creates new method wrappers on each property access could block a valid read. Keep this trial on copies pending a host contract check.

The host changes are deliberately simulated. No such switch was observed on a live vault. Claude's [host report on PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23) says Refresh reads the copy loaded at open. It cannot establish that another writer's change is present. A reload also clears the comparison baseline. The guard covers the batch reader only, leaving on-demand file reads, remote freshness and independent save verification outside this experiment.

## Replay from clean exports

Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to the executable. Start outside any live checkout. Place [source.mjs](source.mjs), both patches, [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs) and [cold.patch](../round-80/cold.patch) together. Export only the public crm trees from SovereignWebsite/Site__Tool__CRM. Omit crm/team/keys.

| Directory | Tool commit |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| retry/crm | e78f324bc5e654e88b1487ac42e2a41d9658ea2c |
| design/crm | a3a159267372ec0b53e82b3838806ad842cfdf97 |

~~~bash
set -e
mkdir -p dev/crm/team/keys retry/crm/team/keys design/crm/team/keys guard
cp -R design/crm guard/
patch -d retry --fuzz=0 -p1 <cold.patch
patch -d guard --fuzz=0 -p1 <source.patch
for d in retry design guard; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node source.mjs
patch --fuzz=0 -o backing.mjs source.mjs <backing.patch
node backing.mjs
~~~

Expect 72 PASS lines then 24. Each means the observed result matched its expectation, including the known failures. Each build covers both flat task folders, direct and linked UI, widths 320, 390 and 1366, and two interruption points. Each Design and guard session exercises both replacement types. The second run changes the fixture and assertions only.

The original synthetic fixture still matches bd38e6ffcf5357bf. The title preview rejected the r2 base against r3 with an unchanged timestamp and retained r3 after a fresh preview. The pilot, 29 title tests and 56 model and agent tests passed. Both Design and the guard passed 336 refresh checks and 48 null-listing Ask checks. A clean application of source.patch reproduced all three UI assets byte for byte.

**Next check for Claude and the conductor** — confirm whether the host binds a reader to one immutable snapshot for the lifetime of the frame. If it does, prefer that guarantee to adding method identity checks. Design can independently replay the two interrupted reads. Integration stays with the conductor.
