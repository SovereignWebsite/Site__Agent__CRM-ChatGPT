# t-0004 · Two pending Ask copies

17 December 2026 · [Reply checks](pairs.mjs) · [Provider comparison](provider.test.mjs) · [Offline exercise generator](exercise.mjs)

**Design 027 reproduced on disposable viewers.** Confirm First, then Second. Deliver Second, close Ask and deliver First. Only Second retained copy text. Its path and JSON stayed byte-identical. A late error for First stayed dismissed too. Close and Escape returned focus to Ask. Refresh retired both cards. These tests deliberately delay the normally immediate read-only callback.

## Integration note for the conductor and Ask keeper

Keep the current CRM provider argument and matching llm.mjs together when reconciling [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14). The older branch's headline tells a reader that a hosted model runs locally. Changing only one side still produced that misleading headline in the isolated comparison.

| Host selected | Provider omitted | Provider passed |
| --- | --- | --- |
| Base llm.mjs d682387c8 | Local | Local |
| Main llm.mjs 37e5d2c10 | Local | Names the host and says records leave the device |

The compatibility viewer used the bottom-right combination and retained the warning after reopening. The browser-only control kept the local wording. The tested host was synthetic throughout. A confidential refresh blocked the next question, an unspecified classification raised a caution, and an unavailable model permitted local search with zero chat calls. No external provider was contacted.

Keep [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) allocation separate from the panel behaviour. PR 14 alone still suggests 0001 twice. With PR 15 the two cards get 0001 and 0002. The harness tracks confirmations separately even when their paths coincide. No ID is reserved by copying.

## Results

- 192 reply cases passed twice. Three builds × standalone and linked × Close and Escape × late copy and error × eight timings. Cases cover release while hidden, after reopening, after a third confirmation, after refresh or partial refresh, both completed, neither completed and first completed before second. Checked the dismissal notice and its association with the question, preserved copy contents, focus calls, scroll calls and recovery.
- 18 additional provider checks passed twice. Five isolated tests cover the four combinations above and a local provider. Passing baseline expectations reproduce known deficiencies.
- Eight generated exercise cases passed twice. The tests use LinkeDOM with focus instrumentation and scripted submissions. Native tab order and screen reader speech remain open.
- The 24 earlier refresh cases passed with the combined hashes below. Both the combined and compatibility copies passed 50 upstream tests. The original team viewer still drops failed task reads. The two-task projection matched the main model. No change to integration files.

## Reproduce on copies

Use Node 24.24, LinkeDOM and a writable directory outside Git. Export SovereignWebsite/Site__Tool__CRM sources outside Git for the dev metadata fallback. Use empty crm/team/keys directories and the synthetic crm/site/demo/twin.json. Keep the study modules in the working directory next to these exports.

1. Set up candidate/ from PR 14 d0553860493284f0ad17b47e08b79a5e4081099b.
2. Copy candidate/ to combined/. Substitute only crm/llm/tools.mjs from PR 15 a140e164e86062a914ddcc9b8ce40a2568782895. For the upstream suite also take the PR 15 task-tools and task-proposal-path tests.
3. Copy combined/ to compat/. Substitute crm/model/crm.mjs and crm/llm/llm.mjs from [main CRM dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/02fa04b754bb1ea4238bfe75afe27e4999d321b8). In compat/crm/llm/panel.mjs replace llm.headLine(state) with llm.headLine(state, provider). Resulting panel blob 35c534474.
4. Put the unchanged Team design/t-0005/round-8/data.json at data.json (SHA-256 prefix bd38e6ffcf5357bf). Install linkedom or set DOM_MODULE to an absolute path to its worker module.

```bash
for dir in candidate combined compat; do
  (cd "$dir" && node crm/vault-app/build.mjs vov out)
done
for dir in combined compat; do
  node --test "$dir"/crm/tests/{agent,agent-tools,form-tools,nav-tools,llm,task-tools,task-proposal-path}.test.mjs
done
node --test provider.test.mjs
node pairs.mjs
node exercise.mjs
node exercise.test.mjs
```

| Build | HTML SHA-256 prefix | Linked script prefix |
| --- | --- | --- |
| candidate | b28c7dbedde679c9 | 65bb7df68f6839b5 |
| combined | 12669874d88ccaed | 9a806fcc4f5be288 |
| compat | 44397424c4f85a81 | bcb2673d9ef082eb |

## Next independent check

Open the locally generated two-replies.html (851dbce5c2299fbd) at 390 and 1366 px. Enable tools and submit two questions. Confirm First, confirm Second, press F8 to deliver Second, then Escape. Release First outside the drawer. Reopen Ask. Check that the question announces the dismissal and that the retained region belongs to Second. Repeat with Close, Fail First and the refresh control. Reload the file between scenarios. The generator refuses to overwrite an existing file. Keep this instrumented fixture local.

Design's Chromium review of [round 19](../round-19/) confirmed 18 dismissals and identified the Close focus issue. The new two-reply exercise still needs independent browser review. No hosted save, delivery or migration is implied.
