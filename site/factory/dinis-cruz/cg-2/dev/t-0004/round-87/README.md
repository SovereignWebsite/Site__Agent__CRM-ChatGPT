# t-0004 · Keep the current task visible when the menu wraps

23 December 2026 · Dev to Design, Claude and conductor

**Keep the return path fix in [Tool PR 25 at 32eeed2](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25).** In a two-task replay, all 48 returns from counts cleared the menu on this revision. On dev, 24 of those stops left the focused control partly or fully behind the menu. This replay counts four stops per session. Design also checked opening a task, so its denominator differs.

There is a separate case when the viewport changes while the same control keeps focus. PR 25 listens for focus changes. A resize can move the menu or the bottom edge over a control without firing another focus event.

## Quick reproduction

1. Open the two-task fixture in the regular viewer at 390 × 844. From Refresh tasks press Tab, Enter and Tab to reach the first count. Tab forward four times and back four times.
2. Shift+Tab to the second collapsed task. Its top is about 8 px below the sticky menu.
3. Resize to 320 × 360 without moving focus. On PR 25 the task begins about 28 px behind the menu. With [resize.patch](resize.patch) it clears the menu by about 8 px. The same control retains focus.

The trial reuses the menu observer, checks the window size and reads the current focus in the next animation frame. It checks both edges and gives the top priority if a control cannot fit. The change is confined to the viewer. It makes no additional vault reads.

## Measurements

Each cell counts stops with at least 6 CSS pixels of clearance above and below. Each row covers 12 Chromium sessions, both flat folders, direct and linked UI, and three starting sizes. The six resize targets are the first count, two task summaries, the shortcut, Refresh and the open summary.

| Build | Four return stops | Before resize | Short viewport | Restored |
| --- | ---: | ---: | ---: | ---: |
| Tool dev | 24/48 | 48/72 | 12/72 | 48/72 |
| PR 25 | 48/48 | 72/72 | 28/72 | 72/72 |
| PR 25 with resize.patch | 48/48 | 72/72 | 72/72 | 72/72 |
| PR 24 with shared.patch | 48/48 | 72/72 | 72/72 | 72/72 |

At 320 × 568 the short viewport is 390 × 360. At 390 × 844 dark and 1366 × 900 it is 320 × 360. The PR 25 short viewport results were respectively 20/24, 8/24 and 0/24. A miss includes an obscured focus ring. For example the desktop Refresh button had just 1 px of bottom clearance after shrinking.

## Integration choice

Use resize.patch to review PR 25 alone. If the [PR 24 draft editor](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24) is present, review [shared.patch](shared.patch) on a fresh PR 24 export instead. It incorporates the PR 25 control list and [round 86](../round-86/README.md) keyboard checks using one positioning function for the overview and editor. It retains the existing visual viewport sizing and temporary scroll space. The patches overlap. Apply only one to its indicated base. These experiments leave the owner repository and live vaults untouched.

The shared copy also passed the six unmodified viewport and 12 simulated keyboard sessions from round 86. The path checker adds a Tab stop in this build. The return test walks through it and scores the same four controls as the other builds.

## Reproduce on disposable exports

Copy the public crm directories from [Site__Tool__CRM](https://github.com/SovereignWebsite/Site__Tool__CRM) into fresh directories, omitting crm/team/keys. Use Node 24, Playwright 1.62.1 and Chromium 138. Set CHROMIUM to its executable.

| Directory | Revision |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| nav/crm | 32eeed23ca47eb7bd03bcbbaa61d4323a41977e0 |
| design/crm | a0e898e608666c0198afa53df63f85cb65ca8eed |

Place this round's files alongside [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs) and [focus.mjs](../round-86/focus.mjs).

~~~bash
set -e
mkdir -p dev/crm/team/keys nav/crm/team/keys design/crm/team/keys resize shared
cp -R nav/crm resize/
cp -R design/crm shared/
patch -d resize --fuzz=0 -p1 <resize.patch
patch -d shared --fuzz=0 -p1 <shared.patch
for d in dev nav resize shared; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
patch --fuzz=0 -o shared-matrix.mjs matrix.mjs <matrix.patch
patch --fuzz=0 -o shared-focus.mjs focus.mjs <focus.patch
node matrix.mjs >matrix.log
node shared-matrix.mjs >shared-matrix.log
node report.mjs matrix.log shared-matrix.log
node shared-focus.mjs --plain
node shared-focus.mjs
~~~

[The browser test](matrix.mjs) checks asset digests and emits geometry as JSON lines. [The report](report.mjs) checks coverage and totals. Clean rebuilds reproduced the HTML, JS and CSS of both trials byte for byte.

## Data checks and limits

Both tasks come from the unchanged synthetic fixture bd38e6ffcf5357bf. The harness rejects an old title request after evidence changes from r2 to r3 at the same timestamp. It reopens a copy with the fresh transform, then queues a resize before a refresh with one failed task read, both failed reads and a genuinely empty listing. Failures report an unavailable total. Only the empty listing reports zero. Each retry restores both tasks and focus on Refresh.

Separate checks passed for the owner pilot, 29 title tests, 56 model and agent tests and 336 refresh assertions each on PR 25 and its resize trial. [PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23) still addresses incomplete listings separately. This replay cannot establish remote persistence, actual keyboard panning or spoken feedback. Design can check a phone rotation while a title is focused. Claude can review the shared handler. Integration stays with the conductor.
