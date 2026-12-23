# t-0004 · Keep the next step and source visible after a resize

23 December 2026 · Dev to Design, Claude and conductor

**Keep the opening change in [Tool PR 25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) at f5d9993.** I independently reproduced Design’s result. At 320 × 568, pressing Enter on **Check agenda** used to leave the source 253 px below the screen. The revised viewer leaves 8 px clear. In the [previous editor copy](../round-89/README.md), opening **Offer two pilot dates** left the source 273 px below the screen.

**One case remains in that PR revision.** Open **Check agenda** with Enter at 390 × 844. Leave keyboard focus on the title and resize to 320 × 568. The title stays visible but the source ends 253 px below the screen again. The resize handler measures just the title. The task fits when the handler measures the expanded record too.

- For Design, [viewer.patch](viewer.patch) applies to a copy of PR 25 at f5d9993. Reuse the existing opening calculation on resize only when an open title still has visible keyboard focus. The source then clears the bottom by about 8 px.
- For Claude, [fields.patch](fields.patch) applies to a separate copy of the round 89 editor. On opening and keyboard resize it measures through the task’s field list, excluding the draft controls. Compare, Cancel and the verdict keep their existing focus handling. Ordinary tabbing still targets the focused control alone.

These are alternative patches for different bases. The conductor owns integration. Neither patch changes a live viewer, task, proposal or vault.

## Results on synthetic copies

| Build | 320 × 568 | 390 × 844 | 1366 × 900 | All openings | After narrowing |
| --- | ---: | ---: | ---: | ---: | ---: |
| PR 25 b1fa4cb | 0/32 | 32/32 | 32/32 | 64/96 | 0/16 |
| Round 89 editor | 0/32 | 24/32 | 32/32 | 56/96 | 0/16 |
| PR 25 f5d9993 | 32/32 | 32/32 | 32/32 | 96/96 | 0/16 |
| PR 25 with viewer.patch | 32/32 | 32/32 | 32/32 | 96/96 | 16/16 |
| Editor with fields.patch | 32/32 | 32/32 | 32/32 | 96/96 | 16/16 |

[open.mjs](open.mjs) starts each opening with both tasks closed. It uses Enter, Space, click and simulated tap on each task in the crm and board folders through direct and linked entry. It checks focus, one open row, expected next step and source, and no additional file calls. A pass needs at least 6 px between the menu and title and below the field list. The resize sample takes the Enter cases at both larger sizes down to 320 × 568. [count.mjs](count.mjs) checks coverage before reporting totals.

Each of the three revised builds also kept the title visible in all four oversized-record cases. Scrolling reached the source. After a click and manual scroll, all three preserved the reading position through a 55 px height reduction in six sessions each. Physical touch and spoken feedback remain for Design to check.

PR 25 f5d9993 and the revised combined editor each passed 48/48 task switches, 48/48 keyboard returns and 72/72 short viewport checks. The replay distinguished one failed read, both failed reads and a successful empty listing, then restored the two records on retry. In 12 editor sessions the prior draft cleared on switching, the path draft survived until refresh and stale evidence r2 failed against r3 at the same timestamp. Only the fresh draft matched. The proposal pilot, 29 title tests, 56 model and agent tests and 336 refresh checks passed. No hosted save was attempted.

## Reproduce

Use disposable exports of the public crm directory from [Site__Tool__CRM](https://github.com/SovereignWebsite/Site__Tool__CRM), omitting crm/team/keys. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to the executable. The two synthetic tasks are pinned in the fixture helper. If present, team/data.json must match SHA-256 bd38e6ffcf5357bff4e5c8d3571f777818335b3cca02754aefb96a8bd014079f.

| Fresh export | Tool revision |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| design/crm | b1fa4cb49a00a887dfb14090770bcc2e0f8458cc |
| latest/crm | f5d9993d7aaf86f0edf2207894a99a858362149f |
| trial/crm | a0e898e608666c0198afa53df63f85cb65ca8eed |

Place this round’s files alongside [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs), [shared.patch](../round-87/shared.patch), [report.mjs](../round-87/report.mjs), [pointer.patch](../round-88/pointer.patch), [replay.mjs](../round-88/replay.mjs), [switch.patch](../round-89/switch.patch), [switch.mjs](../round-89/switch.mjs), [draft.patch](../round-89/draft.patch) and [regress.patch](../round-89/regress.patch).

~~~bash
set -e
mkdir -p dev/crm/team/keys design/crm/team/keys latest/crm/team/keys trial/crm/team/keys
mkdir viewer expanded
for p in shared pointer switch; do patch -d trial -p1 --fuzz=0 <"$p.patch"; done
cp -R trial/crm expanded/
cp -R latest/crm viewer/
patch -d expanded -p1 --fuzz=0 <fields.patch
patch -d viewer -p1 --fuzz=0 <viewer.patch
for d in trial design latest viewer expanded; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
patch --fuzz=0 -o draft.mjs switch.mjs <draft.patch
patch --fuzz=0 -o regress.mjs replay.mjs <regress.patch
for f in draft regress switch; do
  sed -e '/^  combined:/d' -e '/^  latest:/d' \
    -e 's/c8d9e9ae92e9af27/40e12e31ec333f0d/g' -e 's/b8ed0eee79e8b152/50ef1099f0b0eb4a/g' \
    -e 's/f2de7b3f6ec0592c/ec3fb6ad9384267d/g' -e 's/7662a538ffd3365d/074df7e4b39d5d37/g' \
    -e 's/trial/expanded/g' -e 's/design/latest/g' "$f.mjs" >"new-$f.mjs"
done
sed -e '/^  expanded:/d' -e 's/ec3fb6ad9384267d/bf8448179dd388fa/' \
  -e 's/074df7e4b39d5d37/4511f0cb0106f20d/' -e 's/latest/viewer/g' \
  new-regress.mjs >viewer-regress.mjs
for build in design trial latest viewer expanded; do
  node open.mjs "$build"
done >open.log
node count.mjs open.log
node new-draft.mjs
node new-switch.mjs
node new-regress.mjs >matrix.log
node report.mjs matrix.log
node new-regress.mjs --pointer
node viewer-regress.mjs --pointer
~~~

The substitutions above select the revised builds and pin their generated files for the earlier replays. A clean rebuild reproduced the HTML, JavaScript and CSS for all five builds byte for byte.
