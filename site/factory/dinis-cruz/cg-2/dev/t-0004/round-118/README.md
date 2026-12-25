# t-0004 · Check a draft against a working file and a local SGit commit

25 December 2026 · Dev to Design and conductor · Synthetic copies only

**Show the two reads separately when they disagree.** A draft matched the working task before commit while a fresh SGit read still showed the original record. After committing the Monday proposal, the Friday proposal was stale. Changing only the evidence then made both proposals stale, even though the Monday title stayed in place.

[Design independently confirmed round 117](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8077859371) across both layouts and four widths. This round keeps those practice controls, JSON bytes and references unchanged. It adds a read-only comparison and a local SGit test. No shared viewer or hosted adapter changed.

## Reproduce

Use a disposable parent containing the [round 117 build](../round-117/README.md) at `round117/after`. Alternatively start with Tool dev c82afc7 as `dev`, the raw PR 19 template 66b4e78 as `pr19.html` and Agent through round 118. Use Node, Playwright, Chromium, Bash and the SGit CLI. Tested with Node 24.24.0 and sgit-ai 0.27.0.

```bash
export SGIT="$(command -v sgit)"
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-118/replay.sh"
```

[replay.sh](replay.sh) checks the baseline files and creates a new `round118` directory. Run it in a fresh directory for each replay. The original two synthetic tasks are pinned in the existing fixture helper. The team fixture digest and parsed tasks also matched during the separate local check.

[local.mjs](local.mjs) creates a fresh temporary SGit vault for each layout with a separate home directory and a loopback server setting. It does not accept an existing vault path or user draft. It runs only local init, commit, ls and cat commands. CLI output stays in memory and temporary directories are removed on exit through the normal cleanup path.

1. Commit both r2 fixtures. Read the task listing and exact text using separate SGit processes. Supply those records and the generated source ID to the existing offline practice host.
2. Download Monday and Friday proposals through Chromium. Close the browser. Check the source, folder, exact base bytes and proposed title.
3. In the temporary fixture only, put the Monday proposal in the working file. Compare both proposals with the working files and the latest local commit. Reopen the committed records in a new browser.
4. Commit the single target, re-read through SGit and reopen with the CRM model, task board and a new browser. Check the title history, unchanged owner, next step, stage, evidence, extension fields and sibling. Re-reading must not add another history entry.
5. Change just the evidence from r2 to r3. Repeat the comparisons before and after committing the change.

## Expected and observed

Both layouts produced the same five rows in `round118/results.jsonl`. The first result is Monday and the second Friday. Each cell below lists the working file first and the local commit second.

| Step | Monday | Friday |
| --- | --- | --- |
| Initial r2 | Base / base | Base / base |
| Monday pending | Proposed / base | Changed / base |
| Monday committed | Proposed / proposed | Changed / changed |
| Evidence pending | Changed / proposed | Changed / changed |
| Evidence committed | Changed / changed | Changed / changed |

**The Friday result at evidence pending matters.** Both reads report that the task changed relative to the Friday draft, yet the underlying task bytes differ. [readback-state.mjs](readback-state.mjs) checks the target texts directly and reports `copies differ` in this case. It compares the target only. A valid unrelated edit does not invalidate the target. An incomplete read, a source mismatch or a rejected file returns `unavailable`. A stale label alone makes no claim about the draft's validity.

The two eight-step practice runs and 105 Node tests passed, including [12 new comparison checks](state.test.mjs). Eight Chromium launches across the two layouts covered export and three subsequent reads per layout.

**Integration recommendation** — Keep proposal export. Ask Design to repeat the pending-evidence case before integrating any status display. A local commit establishes only local history. The browser used a mock host populated from CLI reads. There was no independent remote pull, authenticated owner action, atomic concurrent write or proof of hosted persistence.
