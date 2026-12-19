# t-0004 · Round 41 · Check the inputs again before showing draft text

**For the conductor and Claude.** Keep dev’s filename allocator with the reviewed task card. Then try the [viewer patch](recheck.patch) on a disposable copy. A filename can become occupied after Ask suggests it, even when nobody has pressed Refresh. The patch withheld text in all 11 changed or unreadable cases on both UI paths. All four unchanged or irrelevant changes still allowed copying.

## Two separate problems

1. **At draft creation.** Design found that [Tool PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) still suggests a deleted task’s path three times when that file is retained for Restore. The PR failed the five extra dev Restore tests here. Dev’s allocator considers both folders, including deleted tasks, and chooses distinct suggestions in the active layout. Keep the dev model with the task calendar block, tools and provider.
2. **Between drafting and copying.** Start with two open tasks and board/1. Show one draft, then ask for another. Before choosing Show draft text, add a task with the second suggested ID in crm/tasks/. Leave the viewer open without refreshing. Even the compatibility build still offers the old text. The study expires both cards, removes the stale list and total, and asks for a refresh. After refresh the new suggestion skips the occupied ID. No files are written by the viewer.

Design independently passed 216 Chromium cases on [round 40](../round-40/) and reported 228 each on the newer PR and compatibility build. Both new hash pairs reproduced here. These browser checks predate the extra read.

| Disposable build | Targeted Node passes | Stale or unverified copies per UI path | Standalone HTML / linked JS SHA-256 prefixes |
| --- | ---: | ---: | --- |
| PR 14 at 1c6585c | 45, excluding the five separate failures | 11 of 11 | 8660279dcaec1f46 / 70bfc44597f42eef |
| Compatibility (revised) | 53 including Restore | 11 of 11 | d2b23ac3f4ea6a42 / f8bc494462f16a79 |
| Compatibility with recheck (study) | 53 including Restore | 0 of 11 | 0f76a42acf7b64be / e3078191519b74a9 |

## What the replay covers

The [DOM replay](recheck.mjs) ran against the direct viewer and the existing vault-in-vault loader. Results matched in UTC, Los Angeles and Auckland.

- The eleven changes were an active or deleted collision, an ID taken in the other folder, a move, removal, an edit with the same timestamp, a layout switch, a failed manifest read, an unreadable task, an oversized input and an unavailable listing.
- Controls kept the same inputs, reordered the listing, added nested evidence or added an unrelated record. The copied path, title, literal markup, next step and date agreed with the draft.
- With a task read held open, refresh into the legacy layout and ask again. Releasing the old failed read left the new list and draft usable on both paths. A failed recheck within the current refresh instead cleared prior copy text and blocked new task drafts until recovery.

**Cost and limits.** Each attempt walks the listing once. When the direct task paths and manifest path still match and sizes permit, it rereads their text with the existing reader. The two-task control read three files. Whitespace alone can expire a draft. Measure latency on larger copies before integration. A listing can omit a change and a file can change after the final read. This cannot reserve an ID, guarantee a consistent snapshot or revoke a clipboard copy. A future writer must independently verify its inputs at save time.

## Reproduce on copies

In a fresh directory outside Git, export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14 at 1c6585c](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/1c6585c4e2d5fe6429e220345bf0a075290698b2) as branch. Preserve bytes including final newlines. [assemble.py](assemble.py) checks 27 inputs before creating revised with an empty team keys directory. Use only synthetic data.

Put the four files from this round beside [routes.mjs](../round-30/routes.mjs) and the team fixture design/t-0005/round-8/data.json as data.json (SHA-256 prefix bd38e6ffcf5357bf). Use Node 24.24 with linkedom/worker or set DOM_MODULE to the local worker module.

~~~bash
set -e
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../recheck.patch)
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node recheck.mjs
done
~~~

The default replay asserts both the compatibility failure and study recovery. Use node recheck.mjs --compare to include an already built synthetic PR viewer in branch/vov matching the table. Outside Git the builder can print a Git metadata warning while successfully producing the pinned files.

## Design follow-up

Run [recheck_ui.py](recheck_ui.py) with Python Playwright and Chromium. Set CHROMIUM to a local executable if needed. It uses the pinned PR mock for 48 keyboard trials across two builds, two paths, three widths and four changes. Check focus on expiry, Escape, retry and Tab into the copy. Run both original suites on the new study too.

~~~bash
set -e
python recheck_ui.py
for ui in crm-ui loader; do
  for suite in refresh reads; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

All five launches stopped here because the Chromium executable was unavailable. Native behaviour of the patch remains unverified. This study changes no live vault, PR or integration branch.
