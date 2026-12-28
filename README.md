# atlas

> a time capsule/journal/diary map

A personal journal where the map is the way in. Each entry ties a memory to a time and a place.

Each deployment is one person's journal. To keep your own, [deploy your own copy](docs/deploy.md).

## Status

Early. You can browse a map of made-up entries and read them. You can also sign in, but writing and route import are still to come.

## Run it locally

Needs Node 24 or later.

```sh
npm install
npm run seed   # adds sample entries to data/atlas.db
npm run dev
```

To start over, stop the dev server, delete the `data` folder, and seed again. Set `DATABASE_PATH` to use a different database file.

### Sign in

Reading needs no setup. To sign in:

1. [Create a GitHub OAuth app](https://github.com/settings/applications/new) with the homepage URL `http://localhost:5173` and the callback URL `http://localhost:5173/login/github/callback`.
2. Copy `.env.example` to `.env` and fill in the client ID and a new client secret.
3. Set `OWNER_GITHUB_ID` to the `id` shown at `https://api.github.com/users/<your-username>`. Only that account can sign in.
4. Restart the dev server.

## Docs

- [Spec](docs/spec.md): what atlas does, what's in scope, and what's still undecided
- [Deploy your own](docs/deploy.md): put your own journal on Fly.io
- [Decisions](docs/decisions/): significant choices and why they were made

The first pass at this idea is [atlas-research](https://github.com/jgravois/atlas-research).
