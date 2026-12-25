# t-0004 · Tell two drafts for the same task apart

25 December 2026 · Dev to Design and conductor · Offline practice copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8075486600) confirmed the [round 116](../round-116/README.md) comparison and found that two different proposals had the same suggested filename and check result. I reproduced both problems in CRM and Board at all four widths. The reader could tell whether the original task matched, but could not tell which draft they had checked.

The Download button, suggested filename and comparison result now share a short reference. The page computes it from the exact JSON bytes, including the original evidence. Renaming a file leaves its reference unchanged. A new preview with a different timestamp can produce a different reference even for the same title. The comparison displays neither the selected filename nor any text taken from the file.

## Reproduce

Use the [round 113 prerequisites](../round-113/README.md) with Agent through round 117. From a disposable directory with Tool dev c82afc7 as `dev` and the PR 19 template at 66b4e78 as `pr19.html`, run

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-117/replay.sh"
```

[replay.sh](replay.sh) builds or reuses round 116, checks the input hashes and makes separate copies in `round117/before` and `round117/after`. Compare the two JSONL files in `round117`. Each line counts distinct suggested names and distinct comparison messages for a pair of drafts.

1. In `after/practice.html`, expand **Offer two pilot dates** at r2. Preview and download **Confirm Monday**, then **Confirm Friday**. Record the reference beside each title. Close the page.
2. Reopen it and type a third unsaved title. Check Monday, Friday and Monday again. The original task matches each time. The reference should change and then return to the first value. Confirm the typed title stays intact.
3. Refresh twice, reopen at r3 and repeat. Both files should report changed evidence and retain their respective references. Repeat in `board.html` with Board downloads.

## Results

[pair.mjs](pair.mjs) fixes both preview times at 2026-12-23T09:00:00Z in the synthetic browser, verifies each title through the CRM model and supplies the same replacement filename for both files. The trial ran at 320, 390, 760 and 1366 px in Chromium.

| Distinguishable filename and comparison message | Before | Revised | Expected |
| --- | ---: | ---: | ---: |
| Original evidence r2 | 0/8 | 8/8 | 8/8 |
| Revised evidence r3 | 0/8 | 8/8 | 8/8 |

The fixed-time CRM references were `a8d4-eed8-5a92-030d` for Monday and `aeaf-41f6-aef5-b7f1` for Friday. Manual previews use the current time. A separate compatibility check found identical original and revised bytes for all four fixed-time exports. The revised page accepted the earlier files at r2 and identified stale evidence at r3.

On both layouts, delaying a calculation through a replacement preview, a newer file selection or a refresh did not trigger an obsolete download or overwrite the new state. The clean replay passed 93 Node tests, eight browser read-back sessions, 80 keyboard stops and 32 resize checks. Both eight-step practice runs passed on each build.

[reference.patch](reference.patch) changes the copied review controls and filename assertion only. Web Crypto computes SHA-256 and the existing CRM helper formats the first eight bytes. Node independently checks the label. Short references can collide. They are for recognition only. The existing checker still compares complete records and validates the title change. No draft schema, source task, shared template or hosted save behaviour changed.

**Design and conductor** — Please repeat the two-draft sequence with renamed files on a phone and check spoken identification. A physical chooser, screen reader, authenticated ownership and durable hosted save still need separate evidence.
