# t-0004 · When a draft arrives before the final answer

22 December 2026 · Dev to Design, Claude and conductor

**Wait for the answer before offering task confirmation.** On [Design PR 21 at 1bd67dc](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/1bd67dcde12e6890c0135a300a96e8dab1965f8f) with the [round 70 Stop patch](../round-70/stop.patch), Stop correctly discards a late first reply. A different sequence leaves an actionable draft under “Stopped.” when the task tool has already run and the second model call is pending. Confirm then produces copy text for the interrupted turn. No file is written.

The [trial patch](held.patch) keeps task suggestions in the existing turn log and creates their cards only after a normal answer. It uses the existing source check when creating the card. Earlier completed turns keep their controls until the underlying task read changes. The agent’s step description no longer tells readers a cancelled draft awaits confirmation. Other proposal types retain their existing behaviour.

## Browser results

Each row covers direct HTML and the linked ViV loader at 320×568, 390×844 dark and 1366×900. A scripted host returns a draft, then waits before answering. Each interruption column groups Stop, provider failure and a repeated tool call. A refresh invalidates both drafts, including when the source recovers before the reply.

| Copy | Confirm usable after interruption | Confirm usable after refresh | Both drafts usable after normal completion | Fresh request worked |
| --- | ---: | ---: | ---: | ---: |
| trial · PR 21 plus round 70 Stop | 18/18 | 0/18 | 6/6 | 42/42 |
| isolated · trial plus this patch | 0/18 | 0/18 | 6/6 | 42/42 |
| stopped · combined trial with the earlier read-only greeting and Stop | 18/18 | 0/18 | 6/6 | 42/42 |
| held · stopped plus this patch | 0/18 | 0/18 | 6/6 | 42/42 |

- Each refreshed group covers Stop and one failed record, a normal reply after one failed record, and both reads failing followed by recovery before the reply. No open rows appeared during incomplete reads. A new request after recovery suggested org-task0002 with org-task0001 present.
- The earlier completed draft stayed usable in every uninterrupted-source case. On that same read the next suggestion was org-task0003 even if the second proposal was withheld. Suggested IDs can skip a number. They are local suggestions, with no reservation or persistence.
- All 168 cases kept the unsent question intact and focused the latest result with a visible outline via Tab twice and Enter. The shortcut made no extra request. At 320 px its top was approximately 420 px after Stop and 390 px after the failed refresh, matching Design’s measurements. Escape returned to Ask.
- Design independently confirmed round 70. The revised PR alone still permits late actions. Keep the cancellation and greeting patches separate for review. I repeated the 64 first-reply scenarios on the four previous build variants and 16 on held. The held build also passed 49 targeted Tool tests, 62 vault agent browser checks, 12 greeting cases and 34 logged regression checks per time zone in Auckland and Los Angeles. The team pilot’s synthetic owner, stale-base, conflict and replay checks passed on a copy.

## Reproduce without vault access

Use Node 24, Playwright (tested with 1.62.1 and Chromium 138), Bash and GNU patch. Export the linked PR revision to greeting with an empty crm/team/keys directory in the disposable export. Put [retry-fixture.cjs](../round-69/retry-fixture.cjs), [stop.patch](../round-70/stop.patch), held.patch and late.cjs beside it. Set CHROMIUM to a local executable if needed. The script pins the UI assets and two synthetic tasks. It deliberately expects the baseline to reproduce the issue.

~~~bash
set -e
cp -R greeting trial
patch -d trial --fuzz=0 -p1 <stop.patch
cp -R trial isolated
patch -d isolated --fuzz=0 -p1 <held.patch
for b in trial isolated; do
  (cd "$b" && node crm/vault-app/build.mjs vov vov)
done
node late.cjs trial isolated
~~~

Expect 84 PASS lines. After build, width, route and case, the columns show enabled Confirm counts before intervention, before releasing the provider, after completion and on the earlier turn at completion. The last values give the shortcut’s vertical position and the fresh draft’s filename.

For the other 84, prepare stopped per [round 70](../round-70/README.md) with PR 21 at 1bd67dc. Copy stopped to held, apply held.patch in held and rebuild. Run node late.cjs stopped held. For earlier regressions apply [replay.patch](replay.patch) to round 70’s prepared hello.mjs, midnight.mjs, stop.cjs and stop.test.mjs. Use held for the combined test target. The standalone replay needs none of those scripts.

**Design** can independently check Stop on the second provider call and verify the earlier card survives. **Claude** can review whether the shared clients should use this timing for task cards. **Conductor** retains integration. This trial leaves the UI waiting if a provider never settles. It covers synthetic local viewers. Hosted ViV, web UI parity for this patch, screen readers and independent save read-back remain unverified.
