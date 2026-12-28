import type { DatabaseSync } from 'node:sqlite';

/** Append new migrations. Never edit one that has already run somewhere. */
const migrations = [
	`
	CREATE TABLE account (
		id INTEGER PRIMARY KEY,
		username TEXT NOT NULL UNIQUE COLLATE NOCASE,
		display_name TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	) STRICT;

	CREATE TABLE entry (
		id INTEGER PRIMARY KEY,
		account_id INTEGER NOT NULL REFERENCES account (id),
		title TEXT NOT NULL,
		body TEXT NOT NULL DEFAULT '',
		-- The earliest and latest day it could have been, or the days a trip spans.
		starts_on TEXT NOT NULL CHECK (starts_on IS date(starts_on)),
		ends_on TEXT NOT NULL CHECK (ends_on IS date(ends_on)),
		-- Overrides how the date is shown, such as "Summer 1994".
		date_label TEXT,
		geometry TEXT NOT NULL
			CHECK (json_extract(geometry, '$.type') IN ('Point', 'LineString', 'MultiLineString')),
		hidden INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
		CHECK (ends_on >= starts_on)
	) STRICT;

	CREATE INDEX entry_by_account ON entry (account_id, starts_on);

	CREATE TABLE entry_link (
		id INTEGER PRIMARY KEY,
		entry_id INTEGER NOT NULL REFERENCES entry (id) ON DELETE CASCADE,
		position INTEGER NOT NULL DEFAULT 0,
		url TEXT NOT NULL CHECK (url LIKE 'https://%'),
		image_url TEXT CHECK (image_url LIKE 'https://%'),
		caption TEXT NOT NULL DEFAULT ''
	) STRICT;

	CREATE INDEX entry_link_by_entry ON entry_link (entry_id, position);
	`,
	`
	-- Null for accounts nobody can sign in to, such as the sample author.
	ALTER TABLE account ADD COLUMN github_id INTEGER;
	CREATE UNIQUE INDEX account_by_github_id ON account (github_id);

	CREATE TABLE session (
		-- A hash, so that a leaked database can't be used to sign in.
		token_hash TEXT PRIMARY KEY,
		account_id INTEGER NOT NULL REFERENCES account (id) ON DELETE CASCADE,
		-- Milliseconds since 1970.
		expires_at INTEGER NOT NULL
	) STRICT;
	`
];

export function migrate(db: DatabaseSync): void {
	const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
	for (let version = user_version; version < migrations.length; version++) {
		db.exec('BEGIN');
		try {
			db.exec(migrations[version]);
			db.exec(`PRAGMA user_version = ${version + 1}`);
			db.exec('COMMIT');
		} catch (error) {
			db.exec('ROLLBACK');
			throw error;
		}
	}
}
