# Deploy your own atlas

This gives you your own journal on [Fly.io](https://fly.io), with its own database. Only you can write in it.

You need a GitHub account, a Fly.io account with a card on file, and the [`fly` command](https://docs.fly.io/flyctl/install).

Replace `my-journal` below with a name of your own. It becomes your address, `https://my-journal.fly.dev`, so it has to be unique across Fly.io.

## 1. Create the app

```sh
git clone https://github.com/jgravois/atlas.git
cd atlas
fly auth login
fly launch --copy-config --no-deploy --ha=false --name my-journal
```

This adds your app's name and region to `fly.toml`.

## 2. Set up sign-in

[Create a GitHub OAuth app](https://github.com/settings/applications/new) with:

- Homepage URL: `https://my-journal.fly.dev`
- Callback URL: `https://my-journal.fly.dev/login/github/callback`

Generate a client secret there. Then find your numeric GitHub ID: it's the `id` at `https://api.github.com/users/<your-username>`.

```sh
fly secrets set GITHUB_CLIENT_ID=... GITHUB_CLIENT_SECRET=... OWNER_GITHUB_ID=...
```

## 3. Deploy

```sh
fly deploy --ha=false
fly open
```

Keep `--ha=false`. Without it, Fly may start a second machine with its own separate, empty database.

## Settings

| Name | Needed | What it does |
|---|---|---|
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | To sign in | From your GitHub OAuth app |
| `OWNER_GITHUB_ID` | To sign in | The only GitHub account that can sign in |
| `SITE_TITLE` | No | What to call your journal. The default is atlas |

Set `SITE_TITLE` the same way as the others, or under `[env]` in `fly.toml`.

## Use your own domain

Run `fly certs add journal.example.com` and follow its instructions, then change both URLs in your GitHub OAuth app to match.

## Update

```sh
git pull
fly deploy --ha=false
```

Database changes are applied when the new version starts.

## Backups

Fly takes a snapshot of your database volume every day, and `fly.toml` keeps each one for 14 days. Fly [advises against relying on snapshots alone](https://docs.fly.io/volumes/overview). Atlas doesn't yet copy your journal anywhere else.

## Cost

The machine sleeps when nobody is visiting, so a quiet journal costs less than one that is always on. That would be about $4 a month at [prices checked on 2026-12-28](https://docs.fly.io/about/pricing).
