# Deploy your own atlas

This gives you your own journal on [Fly.io](https://fly.io), with its own database. Only you can write in it.

You need a Fly.io account with a card on file, and the [`fly` command](https://docs.fly.io/flyctl/install).

Replace `my-journal` below with a name of your own. It becomes your address, `https://my-journal.fly.dev`, so it has to be unique across Fly.io.

## 1. Create the app

```sh
git clone https://github.com/jgravois/atlas.git
cd atlas
fly auth login
fly launch --copy-config --no-deploy --ha=false --name my-journal
```

This adds your app's name and region to `fly.toml`.

## 2. Choose a password

This is how you sign in to write. It needs at least 12 characters, and a random one from your password manager is best.

```sh
fly secrets set OWNER_PASSWORD='...'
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
| `OWNER_PASSWORD` | To sign in | Your password. Setting a new one signs you out everywhere |
| `SITE_TITLE` | No | What to call your journal. The default is atlas |

Set `SITE_TITLE` the same way as the password, or under `[env]` in `fly.toml`.

## Use your own domain

Run `fly certs add journal.example.com` and follow its instructions.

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
