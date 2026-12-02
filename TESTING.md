# Verification for version 0.1.0

Prepared on December 2, 2026.

## Completed

- `npm test`: **18 passed, 0 failed**, using Node 24.22.3.
- `npm run build`: successfully generated the standalone HTML from source.
- `node --check` on the core, UI script and build script: passed.
- Static HTML checks: unique element IDs; two embedded scripts; no external resource elements in the standalone build.

The automated core tests cover field normalization and validation, optional and three-dimensional sizes, duplicate IDs, Unicode JSON round trips, malformed/unsupported/oversized backups, record limits, unknown-field stripping, successful merges, atomic conflict rejection, CSV escaping, formula-prefix neutralization, ID generation and preservation of HTML-like metadata as literal data.

The Node tests also run the actual app script in simulated tabs with shared storage. They cover stale saves, overlapping saves, stale imports and sample loads, and the session-only fallback when locking is unavailable.

## Browser backup, restore, and stale-tab tests

The included Chromium test covers saving a fictional artwork, downloading a JSON backup, restoring it into a fresh browser context, and skipping an identical second import. A second test verifies that a stale tab cannot erase a record saved from another tab on the same origin. From the project root, run:

```sh
npm run build
python -m pip install pytest playwright
python -m playwright install chromium
python -m pytest test/test_backup_restore.py
```

## Pending

No complete browser interaction test was achieved in the preparation environment: the local browser executable was unavailable, the remote browser could not access the local development server, and its file-URL policy prevented opening the standalone file. These limitations do not establish that the app is broken or that it works.

Before relying on the app, verify in an actual supported browser:

1. Add and edit fictional records; close/reopen and confirm browser persistence or the storage warning.
2. Export a JSON backup and restore it in a fresh browser profile. Compare every field.
3. Import an identical backup and a conflicting backup; confirm duplicate skipping and all-or-nothing conflict rejection.
4. Search, delete a disposable record, and open CSV in the spreadsheet program you use.
5. Open the print dialog; check layout, draft labels, title, dimensions, date, and the exclusion of studio notes. Check long titles and medium descriptions.
6. Verify keyboard interaction and the layout on desktop and a narrow screen.
7. Test actual iOS Safari behavior separately. An attachment/Files preview may not run JavaScript.

No live hosting, physical iOS test, third-party adoption or program eligibility verification is claimed.
