# Artwork Register

A small, offline studio utility for artists: maintain artwork records, export a portable archive, and prepare unsigned certificate drafts.

**Status: initial version 0.1.0.** Test with fictional records and verify a backup round trip before relying on this version for your studio archive.

Fourteen automated core tests pass. A browser backup-and-restore test is included but has not yet run successfully in the preparation environment. Printing and physical-device testing are also pending; see `TESTING.md`.

## Use it

1. Download `dist/Artwork_Register.html` and open it in a browser that allows local HTML with JavaScript.
2. Add an artwork. Give it a unique permanent ID, title, artist and medium. Dimensions, year, edition, availability and private notes are optional.
3. Click **Save artwork**. The app tries to save on the current browser and reports when storage is unavailable.
4. Download a **JSON backup** regularly and keep it somewhere safe. Reimport that file to restore your records. CSV export is for spreadsheets, not restoration.
5. Select a saved artwork, then **Print certificate draft**. Use the browser's print dialog; Save as PDF depends on the browser/OS. Review and sign a certificate separately before issuing it.

On iPhone/iPad, Files or attachment preview may display HTML without running the app. Use a browser that supports local HTML, or serve the source as a static website. No iOS device has been tested for this release. Do not rely on file-preview storage; keep JSON backups.

No account, backend, runtime package install, API key or paid service is required. This app makes no network requests. A separate hosting provider could log requests if you later host it online. Local records are not encrypted; anyone with access to the same browser profile may be able to see them.

## What it includes

- Add, edit, search and delete artwork records; case-insensitive ID uniqueness.
- H × W or H × W × D in centimeters or inches.
- Available, reserved and sold statuses.
- Versioned JSON backups; imports merge new IDs, skip identical records and reject any conflicting backup without overwriting the archive.
- CSV exports with quoting and formula-prefix neutralization.
- Unsigned certificate drafts with artwork ID, title, artist, year, medium, dimensions, edition and draft-preparation date. Studio notes and availability are excluded from certificates.
- Reusable validation, backup, merge, dimension-formatting and CSV functions in `src/core.js`.
- A single-file build for offline use, without external fonts, images or libraries.

## Limits

- Up to 250 artworks per archive in this version. JSON imports are limited to 5 MB.
- Use one tab for editing. If another tab saved first, the app keeps your unsaved form and asks you to copy your changes before reloading. Browsers without cross-tab locking keep edits in the current session only; export a JSON backup before closing.
- Browser storage can fail, be cleared, or vary for local files and private browsing. A download notice confirms only that a download was requested, not that you saved it.
- Records are local to this browser/device. There is no account sync or backup server.
- Certificate drafts do not establish authenticity, provenance, title or legal ownership. The app does not verify any of these.
- Photos, electronic signatures, pricing, customer data, translation, PDF generation and imports from unrelated formats are outside version 0.1.
- If existing browser data cannot be parsed, it is left untouched; the app works in memory until you recover the archive. Export your session before closing.

## Develop

Use a current Node.js release with `node:test` support (tested with Node 24). No `npm install` is needed:

```sh
npm test
npm run build
```

Edit `index.html` and `src/`, then rebuild `dist/Artwork_Register.html`. To serve the source locally with Python:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`. The HTML source also uses only local assets. Keep real studio exports outside a public web directory.

Reuse the core in Node:

```js
const { normalizeRecord, toCSV } = require('./src/core.js');
const record = normalizeRecord({
  id: 'EX-0001', title: 'Example artwork',
  artist: 'Example Artist', medium: 'Ink on paper'
});
console.log(toCSV([record]));
```

In browsers, `src/core.js` exposes `globalThis.ArtworkRegister`. Records and backups are deliberately plain JSON; no proprietary service is needed to read them.

## Publishing and contributing

See `CONTRIBUTING.md` for changes and `MAINTENANCE.md` for upkeep. Source and included build use the MIT License. Artwork, names, logos, certificate text supplied by users, and private archives are not automatically licensed by the software license.
