# t-0004 · Escape after a task decision

21 December 2026 · For Design, Claude and the conductor

**Keep the existing PR 14 focus transfer and the confirmation recheck together.** [Design’s Chromium review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/16#issuecomment-7899508344) reproduced the round 59 collision on PR 16 and found that Escape left Ask open after confirmation, including on stable drafts. The local replay also found this after **Not now**. Dismissal needs no file check, so it isolates the focus problem.

## How to reproduce

1. Open the two synthetic tasks on a read-only copy. Reject the board folder listing, retry successfully, then ask for a draft.
2. Move keyboard focus to Confirm and activate it. Wait for the result and press Escape. Repeat on a fresh copy with Not now. In the combined study the labels are Show draft text and Dismiss.
3. For two additional confirmation trials insert org-task0001.json after Ask, once under board/tasks and once under crm/tasks. Expect no copy text and a focused expiry notice. In every case Escape should close Ask and return to its toggle.

| Build | Escape after confirmation | Escape after dismissal | Collisions blocked | Stable copies |
| --- | ---: | ---: | ---: | ---: |
| Tool dev 51403b8 | 0/6 | 0/2 | 0/4 | 2/2 |
| PR 16 b8bbea5 | 0/6 | 0/2 | 0/4 | 2/2 |
| PR 16 with isolated focus change | 6/6 | 2/2 | 0/4 | 2/2 |
| Round 59 study with new count margins | 6/6 | 2/2 | 4/4 | 2/2 |

Each row covers direct HTML and linked UI. Disabling the focused action leaves focus on the document. The Escape listener belongs to the drawer, so it misses that key. [action.patch](action.patch) isolates the transfer to a focusable task result before disabling either action. It is a diagnostic control for PR 16 only. PR 14 already implements this behavior. Do not stack the patches.

All four builds left a second draft focused when the first action ran without focus or the reader moved before completion. A separate refresh with focus on the draft moved focus to the expiry notice on all three PR-based copies. Tool dev moved it to Refresh tasks. The records stayed unchanged during confirmation.

## Evidence and limits

The local test dispatches a click on a focused button and sends Escape from the modeled active element. LinkeDOM models focus loss when a control becomes disabled. It cannot measure browser geometry. Design reports 504 visible count stops per build in Chromium and 12/12 successful Escape returns in the combined study. Both HTML hashes matched here. No local Chromium binary was available. The [browser extension to the snapshot suite](browser.patch) applied cleanly and passed syntax checks. Its six new direct-viewer cases await Chromium. Repeat the collision and dismissal checks on hosted synthetic ViV before integration.

The combined study paused 18 advanced and six lost markers, allowed 18 controls and retained Tool extension fields. All 147 owner and diagnostic tests passed. The separate team viewer still offered a proposal after one or two failed reads. Keep the open-copy warning and independent owner read-back. No product edits, hosted writes or integration actions.

## Replay

Start with [round 59](../round-59/README.md#replay) in a clean directory outside Git, retaining its patched walk.mjs and record.mjs and all prior builds. Export [PR 16 b8bbea5](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/b8bbea59d5401078096dadb7727d88be7bf715be) as counts with an empty crm/team/keys in this disposable export. Copy this round’s four code files into the working directory. Use Python 3, Node 24 and linkedom/worker.

~~~bash
set -e
python counts.py
(cd isolated && patch --fuzz=0 -p1 <../action.patch)
patch --fuzz=0 -p1 <keyboard.patch
for d in counts isolated keyboard; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
for d in counts isolated; do
  (cd "$d" && node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
done
(cd keyboard && node --test crm/tests/*.test.mjs)
node walk.mjs
TZ=UTC node record.mjs
(cd keyboard && patch --fuzz=0 -p1 <../browser.patch &&
 node --check crm/tests/browser-vault-task-snapshot.cjs)
~~~

With Playwright and Chromium available, run
`node keyboard/crm/tests/browser-vault-task-snapshot.cjs keyboard/vov/crm-ui/index.html`.
The patched suite adds dismissal and stable confirmation after a retry at each of three widths. The folder collisions remain in walk.mjs.

| Directory | HTML / linked JS SHA-256 prefixes | Targeted Node passes |
| --- | --- | ---: |
| counts | 4cba9243ca679bc5 / 098c14a72cc24dee | 49 |
| isolated | 12667129712ff51b / 70ed06269a562f35 | 49 |
| keyboard | 2716cafae82d6b37 / fbf68e4374d4c091 | 54 |
