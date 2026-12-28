# atlas

> a time capsule/journal/diary map

A personal journal where the map is the way in. Each entry ties a memory to a time and a place.

## Status

Early. You can browse a map of made-up entries and read them. Login, writing, route import, and deployment come next.

## Run it locally

Needs Node 24 or later.

```sh
npm install
npm run seed   # adds sample entries to data/atlas.db
npm run dev
```

To start over, stop the dev server, delete the `data` folder, and seed again. Set `DATABASE_PATH` to use a different database file.

## Docs

- [Spec](docs/spec.md): what atlas does, what's in scope, and what's still undecided
- [Decisions](docs/decisions/): significant choices and why they were made

The first pass at this idea is [atlas-research](https://github.com/jgravois/atlas-research).
