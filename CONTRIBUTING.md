# Contributing

Thanks for wanting to help. A few things keep the project easy to work on.

## Before you start

Open an issue to describe the change, so we can agree on it before you spend time on code.

## Working on the code

```bash
npm install
npm run dev     # local site with live reload
npm test        # calculation tests and a render test of every page
npm run build   # type-check and production build
```

## Guidelines

- **Calculations go in `src/lib`**, with no React in them, and each one gets a test in `tests/`.
- **Tools share one data model.** Read and write the `Project` in the store with `edit()`. Don't give a tool its own copy of data another tool already has.
- **A new tool** needs an entry in `src/tools/registry.ts`, a component in `src/tools/`, a line in `src/tools/bodies.ts`, and a guide in `src/content/guides.ts`.
- **Plain English.** Labels and help text should make sense to someone new to project management. Explain jargon, or leave it out.
- **Accessible.** Every input needs a label, everything must work with a keyboard, and colour must never be the only signal.
- **No placeholder buttons.** If a button is there, it works.

## Pull requests

Keep each pull request to one change, make sure `npm test` and `npm run build` pass, and describe what a user would notice.
