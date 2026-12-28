# atlas

A personal, map-based journal. Read `docs/spec.md` before planning a feature, and check `docs/decisions/` before changing something it covers.

## Stack

SvelteKit, TypeScript, MapLibre, and SQLite, deployed as a single machine on Fly.io.

## Rules

- Enforce hidden entries on the server. Never send one, or its route or links, to anyone but its owner.
- Every write must check that the logged-in account owns the entry.
- Don't store photos. Atlas only keeps links to them.
- Viewing must work on phones. Authoring only needs to work well on desktop.
- Build for one author. Don't add features that only matter at product scale.
- Never commit personal data, such as TCX or GPX files or the database.

## Docs

- Update `docs/spec.md` when scope or behavior changes.
- Record each significant choice as a new numbered file in `docs/decisions/`. To reverse one, add a new file and mark the old one as superseded.
- Mark anything the user hasn't confirmed as _(proposed)_.
