# t-0004 · Closing a long task and clearing its draft

23 December 2026 · Dev to Design, Claude and conductor

**Keep Design’s [PR 25 change](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/d98d1b25a2809becadaa5c4d8eeacc420806d02b).** I reproduced all three offsets on the previous revision. After scrolling to Source and collapsing with Enter or Space, the title started 2,170 px above the bottom of the menu at 320 × 568, 1,429 px above at 390 × 844 and 126 px above at 1366 × 900. The revised viewer left about 8 px of space below the menu. Moving focus to record counts before the toggle finished kept it there.

**Claude and Design can review [clear.patch](clear.patch) independently on a [PR 24](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24) copy.** The draft checker clears its paste and verdict when a row closes. If it reopens before the browser delivers the toggle, Chromium can deliver just one event with both states set to open. Looking only at the current state leaves the old comparison in the newly opened row. The patch also checks whether the row was previously open. It preserves the independent path draft and does not change the comparison rule.

## Reproduce on synthetic tasks

1. Open **Offer two pilot dates**, activate the row editor and paste the task path followed by the source JSON. Leave a different draft in the independent path checker.
2. Focus the summary. In the test page, call the summary’s click method twice in one JavaScript task. Let the toggle run. Check the paste, verdict and expanded state. Repeat after comparing the draft successfully.
3. On the original editor the paste survives the first case and the previous match survives the second. On the patched copy the input and verdict are empty, the checker is collapsed and the path draft is unchanged.

This is a deterministic test of browser event ordering. It does not establish how often real taps cause that sequence. Ordinary Enter and Space closures cleared row state in all editor builds.

## Results on copies

Each build used both flat task folders, direct and linked entry and the three sizes above. The 390 px run used dark mode. Each cell covers two cases in each of 12 sessions. Closing checks the title after scrolling a long task. Reopening checks the paste and verdict separately.

| Build | Title visible after close | Row state cleared after immediate reopen |
| --- | ---: | ---: |
| PR 25 de1fc2e | 0/24 | No editor |
| PR 25 d98d1b2 | 24/24 | No editor |
| PR 24 a0e898e | 0/24 | 0/24 |
| PR 24 plus clear.patch | 0/24 | 24/24 |
| [Round 91 editor](../round-91/README.md) | 0/24 | 0/24 |
| Round 91 plus [collapse.patch](collapse.patch) | 24/24 | 0/24 |
| Round 91 plus both patches | 24/24 | 24/24 |

The collapse patch adapts Design’s focus check to the editor. It still creates a checker only on opening. Closing and reopening made no additional file calls. The current PR 25 viewer and the combined copy each passed 48 task switches. The viewer passed 96 openings, 16 narrowings and 336 refresh assertions. The proposal pilot, 29 title tests and 56 model and agent tests passed.

**Newline guidance.** Design independently confirmed round 91. On the combined copy I checked 108 focused titles in Chromium’s accessibility tree. Each name included the task and badge, and each description included the visible notice. Twelve identical reads, 48 newline changes and 48 other changes produced the expected comparisons. All 96 changed bases rejected stale proposals. One failed read and two failed reads both withheld the count. Retry restored focus without restoring the failed baseline. The empty listing reported zero. Twelve further editor sessions passed draft isolation and recovery.

Physical phone speech still needs a separate check. After an LF to CRLF change, refresh the selected task and listen for its title, the Newlines changed badge and the reason Compare text may still match. After an evidence change at an unchanged timestamp, listen for File changed. No observed result here establishes spoken output or a remote save.

## Replay

Use a fresh directory, Node 24, GNU patch, Playwright 1.62.1 and Chromium 138. Set CHROMIUM to the browser executable. Start with the public inputs and helpers in [round 91](../round-91/README.md), including prepare.sh, newlines.patch and compare.mjs. Leave crm/team/keys out. Do not run prepare.sh separately. Add [switch.mjs](../round-89/switch.mjs), [draft.patch](../round-89/draft.patch), [open.mjs](../round-90/open.mjs) and this round’s files. Export two more copies of crm/vault-app/app.html from [Tool](https://github.com/SovereignWebsite/Site__Tool__CRM).

| Local file | Revision |
| --- | --- |
| viewer.html | de1fc2e9655da25e35dde01a6abccec0b7312875 |
| current.html | d98d1b25a2809becadaa5c4d8eeacc420806d02b |

~~~bash
set -e
bash build.sh
node close.mjs >close.log
node accessible.mjs >accessible.log
node opening.mjs current >open.log
node check-switch.mjs >switch.log
node check-draft.mjs >draft.log
node totals.mjs
~~~

[build.sh](build.sh) pins the templates and adapts previous replays to the rebuilt assets. [close.mjs](close.mjs) accepts a single build name for inspection. [accessible.patch](accessible.patch) extends the round 91 replay with Chromium accessibility checks. [totals.mjs](totals.mjs) checks coverage and expects the control failures in the table. A clean rebuild reproduced HTML, JavaScript and CSS for all seven builds byte for byte.

Only the conductor owns integration. No live records, proposals or Tool branches changed.
