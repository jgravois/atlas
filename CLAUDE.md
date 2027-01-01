# atlas

A personal, map-based journal. Read `docs/spec.md` before planning a feature, and check `docs/decisions/` before changing something it covers.

## Stack

SvelteKit, TypeScript, MapLibre, and SQLite, deployed as a single machine on Fly.io.

## Commands

- `npm run dev`: start the dev server
- `npm run seed`: add sample entries to an empty database
- `scripts/backup.sh <fly-app-name>`: download a deployed database to `backups/`
- `npm run check`: type-check
- `npm test`: run the tests
- `npm run build`: build for production

## Code

- `src/lib/server/entries.ts`: all entry reads. They take `isOwner`, and hidden entries are filtered here.
- `src/hooks.server.ts`: sets `locals.isOwner`, which is true when the journal's owner is signed in.
- `src/lib/server/schema.ts`: migrations. Append new ones, and never edit one that has shipped.
- `src/lib/draft.svelte.ts`: the entry being written, shared by the form (`EntryForm.svelte`) and the map.
- `src/lib/import-file.ts`: turns GeoJSON, TCX, and GPX files into the start of an entry, in the browser.
- `src/lib/Map.svelte`: the map. It lives in the root layout, so it stays put between pages.
- Files that Node runs directly (`scripts/`, tests, and what they import) use relative imports with a `.ts` extension.

## Rules

- Enforce hidden entries on the server. Never send one, or its route or links, to anyone but the owner.
- Every write must call `requireOwner` first.
- Don't store photos. Atlas only keeps links to them.
- Viewing must work on phones. Authoring only needs to work well on desktop.
- Each deployment is one person's journal. Don't model users in the database.
- Anything that differs between deployments is a setting in `src/env.ts`, never a code change.
- Never commit personal data, such as GeoJSON, TCX, or GPX files or the database.
- Reuse or extend existing code before writing something new.

## Commits

- Use [Conventional Commits](https://www.conventionalcommits.org/), such as `feat: import TCX routes`.
- Keep commits atomic: one logical change each, with the project still working.
- Leave out AI attribution, including `Co-Authored-By` trailers and "Generated with" lines, in commits and pull requests.

## Deployment

Pushing to `main` deploys the real journal to Fly.io, and pushing to `dev` deploys a trial site, through `.github/workflows/deploy.yml`. Both are public. Never push to either without asking first.

## Docs

- Update `docs/deploy.md` when settings or deployment steps change.
- Update `docs/spec.md` when scope or behavior changes.
- Record each significant choice as a new numbered file in `docs/decisions/`. To reverse one, add a new file and mark the old one as superseded.
- Mark anything the user hasn't confirmed as _(proposed)_.
