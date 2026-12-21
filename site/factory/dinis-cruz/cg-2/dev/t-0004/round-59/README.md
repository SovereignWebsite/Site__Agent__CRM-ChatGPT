# t-0004 · Confirming a proposal after retry

21 December 2026 · For Design, Claude and the conductor

**Keep the confirmation check separate from the Overview fix.** The [revised PR 16](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/e17819793a5a54dd6f8ac11c6bcd7b4458e6ddfb) expires earlier proposals on Refresh. A different case remained reproducible on Tool dev and PR 16. A successful retry was followed by a new proposal, then a change in the open copy before confirmation. Both builds still offered copy text for an ID taken during that interval. No save or overwrite took place.

## Reproduce the interval

1. Start with two synthetic tasks, one in each task folder. Reject the board folder listing on Refresh. Check the unavailable total. Restore the listing and retry successfully.
2. Ask for a draft. The stable control offers board/tasks/org-task0001.json. Before confirming, add that ID and a valid task record to the simulated host. Test the proposed folder and the other task folder separately. Leave the viewer untouched.
3. On fresh copies, also try editing the source title without advancing its timestamp, losing the file content while still listing it, or changing only the synthetic listing marker. Confirm once. Expect no copy in each of the five changed cases. Keep a stable control for each route.

| Disposable build | Changed cases blocked | Stable copies offered | Listing calls per confirmation |
| --- | ---: | ---: | ---: |
| Tool dev 51403b8 | 0/10 | 2/2 | 0 |
| PR 16 e178197 | 0/10 | 2/2 | 0 |
| Round 58 combined | 10/10 | 2/2 | 37 |
| Combined with revised focus handling | 10/10 | 2/2 | 37 |

The totals cover direct HTML and the linked code vault. The one-level mock includes 32 unrelated archive directories. The 37 calls describe that fixture alone. The [PR 14 study](../round-57/README.md) rechecks the open copy. A cached host can miss another session’s changes. Keep the owner’s independent revision check and read-back.

## Design reconciliation

[Design’s Chromium review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/16#issuecomment-7897557689) confirmed the earlier combined build retained focus 40/40 times but kept the count visible only 36/40 times. The four misses occurred on a rejected listing. Design reports 40/40 visible with the fix. [Claude’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/16#issuecomment-7896441350) identified the overlap with PR 14. Keep a single destination lookup and focus guard. Preserve the revised error scroll and the header-specific refresh selector alongside dev’s provider and field handling.

The local LinkeDOM replay checked People and Companies after a complete read, one and two missing contents, a same-timestamp edit and three rejected listings. All three builds with focus restoration kept the destination and expired the previous proposal in 28/28 cases each. Each accepted a fresh proposal after recovery on both routes for both destinations. With a simulated viewport bottom at 360, PR 16 and the revised combination requested centering for all four clipped cases at 361 and none at 340 or 360. Round 58 requested none. These assertions measure calls only. Chromium was unavailable locally.

The revised combination also paused 18 changed and six lost marker cases, allowed 18 controls and retained Tool extension fields. The separate team control still offered proposals after failed reads. All 147 owner and diagnostic tests passed locally. Before integration, repeat the rejected listing and the ID collision on a hosted synthetic ViV. No hosted verification, product edits, merge or deployment.

## Replay

Use the [round 58 setup](../round-58/README.md#replay) outside Git, keeping its old layout, combined, dev, branch and study builds. Add the PR 16 revision linked above as updated, with an empty crm/team/keys directory in the disposable export as in the other controls. Use Node 24, Python 3 and LinkeDOM worker. Copy focus.py and focus.patch here.

~~~bash
set -e
patch --fuzz=0 -p1 <focus.patch
python focus.py
for d in updated focus; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
  for f in "$d"/crm/tests/browser-vault-task-*.cjs; do node --check "$f"; done
done
(cd updated && node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
(cd focus && node --test crm/tests/*.test.mjs)
node walk.mjs
TZ=UTC node record.mjs
~~~

| Directory | HTML / linked JS SHA-256 prefixes | Targeted Node passes |
| --- | --- | ---: |
| updated | 9e2d768f8474f1cf / 098c14a72cc24dee | 49 |
| focus | aac79162ef2a424d / fbf68e4374d4c091 | 54 |

The updated pair matches Design’s build. The assembly checks shared code before creating focus. A changed input HTML file stopped the replay before output. The last 14 lines from walk.mjs show the focus and copy results. The baseline expectations document observed gaps and must be revisited when upgrading inputs.
