# Contributing

This is an initial release with no established external contributor community. Useful contributions include specific bug reports, accessibility improvements, clearer documentation and small improvements requested by actual artists.

When reporting a bug, include browser/OS, what happened, what you expected and minimal reproduction steps. Use fictional records. Never include customer details, private archives, unpublished artwork or signed certificates in public issues.

Discuss significant changes before implementation. Keep the app small, offline and free of runtime network dependencies. Preserve backup compatibility or document an explicit migration. Treat imported metadata as untrusted text and avoid rendering it as HTML.

For a change:

1. Modify the source in `src/` or `index.html`.
2. Add focused tests when behavior changes could cause data loss or invalid exports.
3. Run `npm test` and `npm run build`.
4. Verify add/edit, JSON export/import and certificate printing in a browser. Check a narrow screen and a desktop screen for UI changes.
5. Include the rebuilt `dist/Artwork_Register.html` and describe the behavior and validation in your pull request.

By submitting a contribution, you agree that your contribution is offered under the project's MIT License. Do not contribute assets or code you do not have permission to share.
