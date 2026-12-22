# Record guide

## Items

One line each. Order the parts as shown and leave out those you do not need:

```text
- [x] C-1 Outcome | check: `command` | saw: what you ran or did, and the result
- [ ] C-2 Outcome | check: what to look at | yours: what only the user can do
- [ ] C-3 Outcome | check: `command` | dropped: "the user's words"
```

- If wording was wrong, correct it. The script will show both versions, so tell the user why.
- For a long list, group items under headings. Keep numbers in one sequence.

## What the script prints

| Word | Meaning |
| --- | --- |
| `no result` | Ticked, but `saw:` is empty or says it was not checked |
| `open`, `yours`, `dropped` | Not ticked, waiting on the user, or dropped by the user |
| `MISSING` | In an earlier version, skipped in the numbering, or not written as an item |
| `REWORDED` | Differs from its first wording. Both are shown |
| `NOT COMPARED` | No earlier version exists, so an item dropped before now would not show. Normal on the first run |
| `NOT SAVED` | This version could not be kept, so a later change to it may not show |

Ticked items with a written result are only counted. The script does not check that what they say is true.

Exit 0 means only that the list matches its earlier versions. Items may still be open or wrongly ticked. Exit 2 means something is missing, dropped or reworded, or could not be compared or saved. Exit 1 means the list could not be read, for example because an item has no checkbox. `--read-only` saves nothing.

Earlier versions are kept in `<record>.history/`. Keep that folder with the record, rename them together, and never edit it.

## Limits

The script compares items only, not the quoted requests or the superseded and later lines. It cannot tell a true result from a false one or a strong check from a weak one, and it cannot see an item that was never written down. Repeating the checks and the attack are for that.

## Older records

Records with separate Source, Accept, Verify and Evidence lines still work. Keep their layout, IDs, findings and history. The script reads them and compares them with their saved versions. Add new items as single lines, continuing the numbering. An older "VERIFIED COMPLETE" was a check of the wording, so re-run anything you rely on.
