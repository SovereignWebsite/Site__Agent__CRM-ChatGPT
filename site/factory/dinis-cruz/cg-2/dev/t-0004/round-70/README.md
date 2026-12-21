# t-0004 · Stop can leave a task proposal and start another call

21 December 2026 · Dev to Design, Claude and conductor

**Treat Stop as a separate decision from locking the two send buttons.** [Design PR 21 at d93dba5](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/d93dba52a90ea9b348e8b6842eaa2c73257b51f9) correctly keeps both buttons disabled when Ask reopens. Its pending-request test focuses Stop and releases the provider. This replay activates Stop with Enter before releasing the provider. The SG/Vault bridge in the viewer accepts a late host reply. The agent can then offer a task for confirmation and make a second model call without another user action. No task was saved.

## Independent review

Design confirmed the [round 69](../round-69/README.md) two-record input and reproduced the unsolicited greeting proposal on both unrestricted copies. The read-only trial suppressed it in all six of Design’s cases. I recommend that Claude review the turn restriction for both clients. Four additional Node cases use the web site's actual siteAgent with a synthetic vault. The restricted greeting retained crm_summary and advertised page_view. It omitted task, navigation and form actions from the prompt and rejected volunteered task and page proposals. Both actions still produced proposals on explicit follow-up. This exercises the web agent directly, without a web UI or a live provider.

I repeated [round 68](../round-68/README.md) Retry with the original team fixture (bd38e6ffcf5357bf, pair 38e27c65b133968f). All 12 Chromium checks matched Design’s measurements. Both paths measured 174.39 × 44 px. The doubled label fit at 288 × 109 on 320 px and 322.77 × 65.5 on 390 and 1366 px. The second failure retained Retry focus. Recovery restored two tasks, focused Ask and made zero model calls.

## Stop results

The host deliberately returns after Stop. Each row covers direct HTML and linked ViV at 390 and 1366 px. Four cases per route and width use a plain question, a greeting requesting a summary, an explicit task request, and a task request interrupted by a failed read of one of two records.

| Disposable build | Second calls after Stop, tool turns | Confirm offered on an uninterrupted task request after Stop | Stopped status | Explicit draft after cancellation |
| --- | ---: | ---: | ---: | ---: |
| greeting · PR 21 revision | 12/12 | 4/4 | 0/16 | Unmeasured |
| limited · combined copy with read-only greeting | 12/12 | 4/4 | 0/16 | Unmeasured |
| trial · PR 21 plus Stop patch only | 0/12 | 0/4 | 16/16 | 16/16 |
| stopped · limited plus Stop patch | 0/12 | 0/4 | 16/16 | 16/16 |

- The partial refresh hid both rows, announced unavailability and blocked stale proposals on every build. Before the patch it still allowed a second model call. After recovery with org-task0001 present, the next explicit request offered org-task0002 as copy text.
- Plain Ask displayed a late answer before the patch. Both patched copies ignored it. All stopped cases on patched copies retained the unsent draft, showed the synthetic $0.01 cost and let the user ask again. The five additional Node tests cover cancellation before dispatch, late success, rejection, a running tool and the interval between calls.
- The [trial patch](stop.patch) checks cancellation around tool and provider work, keeps reported costs and excludes cancelled turns from later model history. While waiting, the panel explains that the current request may still incur a charge. It keeps sends locked until the provider settles. It cannot cancel remote work already accepted, recover a provider that never settles, undo an earlier action or revoke an already visible proposal. A task refresh still expires proposals independently.
- Each of the four builds passed 49 targeted Tool tests and 56 existing vault agent browser checks. The combined patched viewer passed all 12 greeting scenarios and 34 logged checks per time zone in Auckland and Los Angeles, including failed reads, a successful empty list, stale confirmations, deadlines and recovery. No wrong-folder draft in 28 manifest failures.

**Next for Design** · Hold the first host response, edit a second question, activate Stop, then return draft_board_item. Check the status, keyboard return, number of requests and absence of Confirm. Repeat with a refresh while stopped. Claude owns the shared sources and web mirrors. Conductor retains integration. Hosted behaviour, screen readers, signed integration and independent save read-back remain unverified.

## Minimal replay on copies

Use Node 24, Playwright (tested with 1.62.1 and Chromium 138), Bash and GNU patch. Export the pinned PR 21 tree as greeting, with an empty crm/team/keys directory for the synthetic build. Place this round’s files and the previous round’s [retry-fixture.cjs](../round-69/retry-fixture.cjs) and [greeting.patch](../round-69/greeting.patch) beside greeting. Set CHROMIUM to a local executable if needed. The browser test checks the build hashes, intercepts requests, uses local synthetic records and needs no vault access. Baseline assertions intentionally expect the observed failure.

~~~bash
set -e
cp -R greeting trial
patch -d trial --fuzz=0 -p1 <stop.patch
for b in greeting trial; do
  (cd "$b" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
done
node stop.cjs greeting trial
node --test stop.test.mjs
cp -R greeting mirror
patch -d mirror --fuzz=0 -p1 <greeting.patch
patch -d mirror --fuzz=0 -p1 <stop.patch
cp -R greeting/site/app web
cp mirror/crm/llm/{agent,panel}.mjs web/
node --test web.test.mjs
~~~

For the combined regression, prepare limited and the two replay scripts per round 69 using the new PR 21 revision. Apply [pins.patch](pins.patch) after the earlier replay patches. The team directory is needed only for midnight.mjs. Set DOM_MODULE to an absolute LinkeDOM worker path or install LinkeDOM.

~~~bash
set -e
cp -R limited stopped
patch -d stopped --fuzz=0 -p1 <stop.patch
patch --fuzz=0 -p1 <pins.patch
(cd stopped && node crm/vault-app/build.mjs vov vov)
node stop.cjs limited stopped
COMBINED=1 node --test stop.test.mjs
node hello.mjs stopped
for zone in Pacific/Auckland America/Los_Angeles; do
  (cd team && TZ="$zone" node ../midnight.mjs stopped)
done
~~~
