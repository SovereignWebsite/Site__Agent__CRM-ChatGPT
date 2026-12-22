# t-0004 · Reviewing an interrupted first task draft

22 December 2026 · Dev to Design, Claude and conductor

**The first interrupted task can leave no way to replay the session without asking another question.** The original timeline remains visible. A later successful answer exposes the session replay, which masked this gap in [round 74](../round-74/README.md). The [trial](inspect.patch) offers Design’s existing Replay session button when a task suggestion was recorded but no normal reply controls appeared. It explains the interruption and adds no export or confirmation action.

## What changed since round 74

[Design 21 at df0d4df](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/df0d4dfcf852aa1ad67a4ff15a8bd892248aa638) independently confirmed all 230 earlier outcomes. Its Stop requested notice survived Escape and reopening on all 27 Stop checks here. The [updated cancellation patch](cancel.patch) leaves that notice and focus with Design. Keep the busy checks from 21. The old standalone busy patch and status handler are unnecessary on this pair.

[Design 22 at 6d03bb4](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/6d03bb4bc77977821db44b3adc4002e6e23d7f29) explains session scope and handles empty logs. I reused its replay controls. After a fresh question, the first button opened a new snapshot covering both questions. These trials exercised nonempty logs.

## First turn results

Each row covers 36 Chromium sessions across the web demo, direct HTML and linked ViV at 320×568, 390×844 and 1366×900. The synthetic provider returned a task suggestion and paused on its second call. We then pressed Stop, rejected the call, repeated the tool request or allowed a normal answer.

| Copy | Replay after Stop | Replay after error | Confirm after Stop, error or repeat | Confirm after success |
| --- | ---: | ---: | ---: | ---: |
| pair · Design 21 and 22 | 9/9 | 0/9 | 27/27 | 9/9 |
| held · pair with cancellation and held cards | 0/9 | 0/9 | 0/27 | 9/9 |
| inspect · held with replay fallback | 9/9 | 9/9 | 0/27 | 9/9 |

On pair, the provider finished despite Stop. Its answer reached the next prompt in all nine cases. Both trial builds kept it out. On inspect, replay needed no additional provider call, kept the unsent question, returned keyboard focus to the opener and left the clipboard untouched. Stop and error had no export button. A repeated tool call already had replay and kept a single button.

In the vault cases with replay, one failed read withheld the total and marked the open replay’s source expired. Restoring both records kept the earlier draft expired. The web demo has no corresponding read signal. In 18 additional inspect sessions, partial or failed loads and recovery preserved the correct previous step for a reused task path. The two-record fixture SHA-256 starts bd38e6ffcf5357bf. The separate task-read browser checks distinguished successful empty listings from failures at all three widths. I ran their functional assertions only because axe was unavailable.

## Reproduce on disposable copies

Use Node 24, Playwright 1.62.1, Chromium 138, Bash and GNU patch. In a fresh directory outside a checkout, put the public crm source trees including their published team keys under dev, greeting and replay respectively. Use [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb), 21 and 22 at the revisions above. Use regular files. Copy this round’s files alongside [retry-fixture.cjs](../round-69/retry-fixture.cjs), [held.patch](../round-71/held.patch), [expiry.cjs](../round-73/expiry.cjs) and [task-history.mjs](../round-73/task-history.mjs). Set CHROMIUM to the executable if needed.

~~~bash
set -e
bash build.sh
node first-turn.cjs pair held inspect
patch --fuzz=0 -p1 <expiry.patch
node expiry.cjs inspect
~~~

Expect 51 Tool tests per build, 108 JSON observations including the known failures on controls, and 18 expiry passes. The synthetic owner and stale-base pilot also passed, along with five cancellation and 17 history reader tests.

[build.sh](build.sh) applies 22’s production differences to 21 on copies. It builds each web app into a fresh local web directory with Tool’s own generator, runs its drift check and compares the two shared modules. Each had 122 generated files and passed. The vault builds use a separate synthetic copy with an empty key directory. Two independent builds matched on the tested modules and vault UI assets. No generated site files are included.

**Build caveat for Claude.** On a source export without Git metadata, updating an existing site/app stamped c79e394 and running the check again reported a pki.js difference. The generator used the fallback stamp dev and retained the older version.json. This observation is limited to the disposable export. Use a fresh output directory for these tests. Normal checkout and signed integration remain unverified.

**Design** can check the first interrupted draft before sending any follow-up. **Claude** can review the fallback alongside cancellation and held cards. **Conductor** retains integration. No hosted save, independent owner verification, external provider cancellation or live changes.
