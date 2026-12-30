# Deploy your own atlas

This gives you your own journal on [Fly.io](https://fly.io), with its own database. Only you can write in it.

You need a Fly.io account with a card on file, and the [`fly` command](https://docs.fly.io/flyctl/install).

Replace `my-journal` below with a name of your own. It becomes your address, `https://my-journal.fly.dev`, so it has to be unique across Fly.io.

## 1. Create the app

Get the code, and set `primary_region` in `fly.toml` to the [region](https://docs.fly.io/reference/regions) nearest you. Choose carefully: your database stays where it is first created.

```sh
git clone https://github.com/jgravois/atlas.git
cd atlas
```

Then create the app:

```sh
fly auth login
fly launch --copy-config --no-deploy --ha=false --name my-journal
```

This adds your app's name to `fly.toml`.

## 2. Choose a password

This is how you sign in to write, at `/login` on your site. Visitors don't need that page, so nothing links to it. It needs at least 12 characters, and a random one from your password manager is best.

```sh
fly secrets set OWNER_PASSWORD='...'
```

## 3. Deploy

```sh
fly deploy --ha=false
fly open
```

Keep `--ha=false`. Without it, Fly may start a second machine with its own separate, empty database.

## Deploy by pushing to GitHub

Instead of running `fly deploy` yourself, you can have GitHub deploy your copy of this repo when you push to it. The workflow is in `.github/workflows/deploy.yml`, and it only deploys if the type check and tests pass.

| Branch | Site | GitHub environment |
|---|---|---|
| `main` | `my-journal`, your real journal | `production` |
| `dev` | `my-journal-dev`, for trying changes out | `dev` |

Each site is a separate app with its own database, password, and token. If you only want one, set up `main` and don't push a `dev` branch.

First, set `primary_region` in `fly.toml` as in step 1. In your GitHub repo's **Settings > Secrets and variables > Actions > Variables**, add a repository variable called `FLY_APP` with your real site's name, such as `my-journal`.

Then do this for each site. The names here are for the real one:

1. Create the app, set its password, and make a token. You can run these from any folder:

   ```sh
   fly auth login
   fly apps create my-journal
   fly secrets set --app my-journal OWNER_PASSWORD='...'
   fly tokens create deploy --app my-journal --expiry 8760h
   ```

   The last one prints a token that can only manage this app, and lasts a year.

2. In your GitHub repo's **Settings > Environments**, create the environment from the table. Give it a secret called `FLY_API_TOKEN` with the whole token, including `FlyV1` and the space after it.

3. To approve each deployment yourself, turn on **Required reviewers** in that environment and add yourself. This is optional.

Now push to the branch, and follow along in the repo's **Actions** tab. The first deployment also creates the volume for that site's database.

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

Fly takes a snapshot of your database volume every day, and `fly.toml` keeps each one for 14 days. Fly [advises against relying on snapshots alone](https://docs.fly.io/volumes/overview), so download a copy now and then too:

```sh
scripts/backup.sh my-journal
```

This saves the whole journal, including hidden entries, as a dated file in `backups/`, which Git ignores. If your database isn't called `atlas.db`, add its name at the end. The photos you link to aren't included.

### Restore a backup

This replaces everything in the journal with the backup, so make a fresh backup first.

```sh
fly ssh sftp put backups/<file>.db /data/restore.db --app my-journal
fly ssh console --app my-journal --command "sh -c 'rm -f /data/atlas.db-wal /data/atlas.db-shm && mv /data/restore.db /data/atlas.db'"
fly apps restart my-journal
```

If Fly says there is no started machine, visit your site to wake it, then try again.

## Cost

The machine sleeps when nobody is visiting, so a quiet journal costs less than one that is always on. That would be about $4 a month at [prices checked on 2026-12-28](https://docs.fly.io/about/pricing).
