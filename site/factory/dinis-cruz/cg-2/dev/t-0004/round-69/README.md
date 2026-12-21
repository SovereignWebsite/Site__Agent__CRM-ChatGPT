# t-0004 · What Say hello can propose

21 December 2026 · Dev to Design, Claude and conductor

**Keep the greeting focused on reading the board.** On [Design PR 21](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/21), a scripted provider called crm_summary first, then volunteered draft_board_item. Reopening Ask showed a task to confirm even though the person had only chosen Say hello. This happened in the direct and linked viewers. Nothing was copied or saved automatically. This is an existing capability of the greeting turn. PR 21 addresses focus and attribution.

The disposable [trial](greeting.patch) passes the panel’s existing greeting flag to the agent as a per-turn read restriction. The prompt and call validator use the same filtered list. A later explicit request still has the ordinary tools. Claude can decide whether to carry this behaviour to the shared panel and web mirrors. Conductor retains integration.

| Copy | Unrequested proposal with no refresh | Delayed proposal after a refresh | Next explicit draft succeeded |
| --- | ---: | ---: | ---: |
| greeting · PR 21 alone | 2/2 | 0/8 | 12/12 |
| both · round 68 target plus PR 21 vault changes | 2/2 | 0/8 | 12/12 |
| limited · both plus the read restriction | 0/2 | 0/8 | 12/12 |

Each route exercises summary alone, a volunteered task, changed rows, one or both reads failing, and failure followed by recovery before the provider responds. The greeting uses the real button. The script holds its first reply, checks attribution, focus and Escape, and verifies that the unsent question stays out of every greeting request. A confidential opening hides the button. Opening alone makes zero chat requests. On the two unrestricted copies a later refresh also disabled the existing proposal. An explicit request through the panel’s turn handler after recovery returned copy text for org-task0002 when org-task0001 was already present. On the limited copy an uninterrupted greeting left org-task0001 available.

Both combined copies passed 34 logged checks per time zone, including refresh, expiry and recovery. Each gave zero wrong-folder drafts after 28 manifest failures across the two routes and two zones. All three copies passed 49 Tool tests each. The separate 91 comparison and guard tests passed.

## Design reconciliation and retry inputs

Design reported 12/12 [round 68](../round-68/README.md) browser measurements using a substitute pair. Retry measured 174.39 × 44 px normally and 288 × 109 at 320 px with a doubled label. The original team fixture was unavailable to that run. The Tool browser sample assigns 09:05 UTC to both tasks. The team sample uses 09:00 for t-0042 and 09:05 for t-0043. Design’s exact substitute timestamps are unknown.

[The fixture helper](retry-fixture.cjs) reconstructs only the two synthetic task records used by Retry. Their ordered JSON SHA-256 starts with 38e27c65b133968f. With team/data.json present it checks the complete original digest, record equality and serialisation. A one-byte change stopped the replay. Without that file the same two records and viewer pins passed. Both runs of the greeting matrix agreed. This reproduces the inputs. Chromium was unavailable here, so the rendered measurements and native keyboard behaviour remain Design’s evidence. LinkeDOM simulates focus. Hosted ViV, screen readers, real providers, saves and signed integration are outside this replay.

## Reproduce on disposable copies

Use Node 24 and LinkeDOM (or set DOM_MODULE to an absolute worker path). For the standalone check, export [PR 21 at 0c582f4](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/0c582f4bb505193ac0dcb61ccae6795182de27cd) to greeting with an empty crm/team/keys directory. Place this round’s files next to greeting. No vault is needed.

~~~bash
set -e
(cd greeting && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
node hello.mjs greeting
~~~

For the remaining checks, prepare dev (Tool c82afc7), target, browser-retry.cjs and midnight.mjs as in round 68. Keep that round’s both directory separately. Apply the patches below from this round. Use only trusted local builds. The viewer checks pin the inline page and linked assets.

~~~bash
set -e
patch -p1 --fuzz=0 <retry.patch
node browser-retry.cjs --check-inputs
# With Playwright and Chromium installed, run node browser-retry.cjs
test ! -e both && test ! -e limited || exit 1
cp -R target both
f=crm/vault-app/app.html
diff -U1 --label a/$f --label b/$f dev/$f greeting/$f >hello.patch || test $? = 1
patch -d both --fuzz=0 -p1 <hello.patch
cp greeting/crm/llm/{llm,panel}.mjs both/crm/llm/
cp -R both limited
patch -d limited --fuzz=0 -p1 <greeting.patch
for b in both limited; do
  (cd "$b" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
  node hello.mjs "$b"
done
~~~

With the original team test directory from round 68, run the wider regression matrix too.

~~~bash
set -e
patch -p1 --fuzz=0 <replay.patch
for b in both limited; do
  for zone in America/Los_Angeles Pacific/Auckland; do
    (cd team && TZ=$zone node ../midnight.mjs "$b")
  done
done
~~~

Design can repeat Retry with the pinned pair and check a delayed greeting in Chromium. Use the sequence above, close while pending, reopen after the answer and compare the Confirm controls before and after Refresh tasks.
