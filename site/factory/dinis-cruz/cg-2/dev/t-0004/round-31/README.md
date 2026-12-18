# t-0004 · Can an earlier retry take over the new queue?

18 December 2026 · [Tool PR 14 at 9c73e21](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/9c73e217c2534454e69b60afc38c14cd8d41de6f/crm) · [Simulation](late.mjs) · [Browser check](late.py)

**Keep both checks that the refresh button is still connected.** Across 144 simulated sequences, an old reply never replaced the newer queue, changed a source warning, requested focus or invalidated the current draft. Two negative controls reproduced the failures when each check was separately removed from a disposable script in memory. No change to the viewer is proposed.

## Design 038 and the new check

Design verified [round 30](../round-30/) in Chromium 158 with 288 keyboard sequences and 28 independent proposal checks. The old viewer restored focus correctly but gave only a total when the selected path disappeared. Design’s 72 further sequences on the revised viewer confirmed the explanation and source marker. Those results cover sequential retries. This round changes their completion order.

1. Open the second Check agenda (t-0043). Fail the other read. Begin recovery with the same t-0043 record in the other folder.
2. [Delay](hold.mjs) the captured record before returning it, reject that read after the delay, or hold the fallback listing before rejection. Capture bytes before changing the fixture so the late read really is old.
3. Navigate to All files and back to Overview. Proposals are paused and the previous selection is gone. Reload the starting pair, select t-0043 again and refresh with a new result.
4. Move focus deliberately, release the old request and compare the panel, model, raw files, focus calls and proposal eligibility. Verify an old confirmation cannot produce a copy.

| Newer result | Expected before and after the late completion |
| --- | --- |
| Same path, owner now Review | Two open tasks, current owner, no source marker |
| Other folder | Two open tasks, different-folder warning and one marker with the current path |
| Selected file absent | One open task, no claim about deletion, no path marker |
| Both reads failed | Unavailable total, no rows or proposal. Next successful retry restores the selected path |

Both folders × three delayed outcomes × four newer results × three builds × standalone and linked. All 144 passed twice. Completed listings still allowed the new draft to produce a synthetic copy. Removing the post-read check caused a late render. Removing the catch check caused a late focus request on a detached control. The simulation counts calls even when a browser would ignore focus on a detached element.

## Reproduce on copies

Use [round 24’s build steps](../round-24/#reproduction-on-disposable-copies) with PR 14 at 9c73e217c2534454e69b60afc38c14cd8d41de6f. Use PR 15 a140e16 tools for combined. Keep Tool dev 02fa04b model, provider module and panel argument together in compat. Build outside Git. Use Node 24.24 and linkedom/worker or set DOM_MODULE to a local worker. Copy [routes.mjs](../round-30/routes.mjs) and [move.py](../round-30/move.py) beside this round’s files. Use Team design/t-0005/round-8/data.json (SHA-256 prefix bd38e6ffcf5357bf). Use only trusted local copies. Keep full viewers local.

| Build | Standalone HTML prefix | Linked JS prefix |
| --- | --- | --- |
| candidate | 725a751a5b420faa | 4dd4751b4bd99a29 |
| combined | a4a67fc4d58d53d4 | a1955dcfabd84d14 |
| compat | 3c0b2fbf5407c9f6 | 1b0fd18febf90d13 |

~~~sh
node late.mjs
python late.py
~~~

Expect six sets of 24 and both controls from Node. **Design follow-up** — run the Python check with Playwright and Chromium (optional CHROMIUM executable path). Expect 72 standalone and 72 linked cases on compat at 320, 390 and 1366 px. It checks focus events, DOM mutations across two animation frames, visible source and retry after failure. The script compiled, 12 mock delays with four successor states each passed and nine page expressions parsed locally. No local Chromium executable was available. Browser results for these overlapping reads remain open.

## Integration evidence

- The branch suite passed 41 tests and the combined and compatibility suites passed 50 each. My initial candidate directory mixed PR 15 tests into PR 14 and lacked shared fixtures. Running the matching branch tests with fixtures reproduced Design’s counts. Keep PR 15’s Restore tests with its tools. Five of those tests failed against the older tools.
- After updating the build hashes, the 144 earlier retry sequences, 28 reviewer checks and 36 read and refresh cases passed. The earlier 21 proposal cases, late review results, offline examples and cross-dataset checks passed as well. The two synthetic tasks agree with the dev model.
- The unchanged Team viewer still offered drafts with one or both task reads missing. Combined standalone and linked copies withheld drafts and distinguished failed reads from a successful empty listing. The conductor owns integration. Hosted freshness and save verification remain open.
