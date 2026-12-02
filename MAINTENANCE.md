# A small maintenance routine

Nothing is scheduled automatically. When you return to work on the project, use this checklist.

## Weekly, initially about one hour total

- Read actual bug reports and tester feedback. Prioritize data loss, backup failures and accessibility over new features.
- Reproduce one reported issue using fictional data, make a focused fix, then run tests and rebuild.
- Record changes and limitations in `CHANGELOG.md`.
- Download your own JSON backup after significant artwork updates.

## Before a release

- Run `npm test` and `npm run build` from a clean source checkout.
- Add, edit, search and delete records. Test duplicate-ID errors.
- Export JSON, restore in a fresh browser profile, and compare record counts and fields. Test a conflicting import and confirm nothing is overwritten.
- Inspect a certificate's print layout, including long titles and media. Verify studio notes do not appear.
- Check narrow-screen layout and keyboard access. Test the actual target browsers, especially iOS Safari, before claiming their support.
- Confirm the source and single-file build make no external requests.
- Review only real dependency changes; currently the app has no runtime packages to update. Browsers and developer tools still change over time.

## A useful first issue list

These are proposed improvements, not work that has already been completed:

1. Verify use and downloads on physical iOS devices.
2. Based on user feedback, assess English/Spanish labels and print layouts.
3. Decide whether photos are worth larger backups and more storage complexity.
4. Consider a documented JSON Schema only if another developer wants to integrate the record format.

Keep evidence of real use with consent: issue links, releases, integrations and anonymized feedback. The offline app intentionally collects no analytics.
