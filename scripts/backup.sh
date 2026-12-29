#!/bin/sh
# Downloads a copy of a journal's database from Fly.io into the backups folder.
# Usage: scripts/backup.sh <fly-app-name> [database-file]
set -eu

app=${1:?Usage: scripts/backup.sh <fly-app-name> [database-file]}
db=${2:-atlas.db}
case $db in /*) ;; *) db=/data/$db ;; esac
case $app$db in *[!A-Za-z0-9._/-]*) echo "Names can only have letters, numbers, and . _ - /" >&2; exit 1 ;; esac

name=$app-$(date -u +%Y-%m-%dT%H%M%SZ).db
remote=/tmp/$name
folder=$(cd "$(dirname "$0")/.." && pwd)/backups
# Backups include hidden entries, so only you should be able to read them.
umask 077
mkdir -p "$folder"

# Visiting the site wakes the machine if it is asleep.
curl -fsS --max-time 60 -o /dev/null "https://$app.fly.dev/"

# Copying the file directly could miss recent changes, which SQLite keeps in a second file.
# This has SQLite write a complete copy, and prints its checksum.
output=$(fly ssh console --quiet --app "$app" --command "node -e '
	const db = new (require(\`node:sqlite\`).DatabaseSync)(\`$db\`, { readOnly: true });
	db.prepare(\`VACUUM INTO ?\`).run(\`$remote\`);
	const copy = require(\`node:fs\`).readFileSync(\`$remote\`);
	console.log(\`sha256=\` + require(\`node:crypto\`).createHash(\`sha256\`).update(copy).digest(\`hex\`));
'")
expected=$(printf '%s\n' "$output" | tr -d '\r' | sed -n 's/^sha256=//p')

fly ssh sftp get --quiet --app "$app" "$remote" "$folder/$name.partial"
fly ssh console --quiet --app "$app" --command "rm $remote"

actual=$( (sha256sum "$folder/$name.partial" 2>/dev/null || shasum -a 256 "$folder/$name.partial") | cut -d' ' -f1)
if [ -z "$expected" ] || [ "$actual" != "$expected" ]; then
	rm "$folder/$name.partial"
	echo "The download doesn't match the original, so it can't be trusted. Try again." >&2
	exit 1
fi
mv "$folder/$name.partial" "$folder/$name"
echo "Saved backups/$name"
