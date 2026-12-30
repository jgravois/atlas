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
	`,
	// One journal per deployment: the owner is a setting, so accounts go away.
	`
	CREATE TABLE new_entry (
		id INTEGER PRIMARY KEY,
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
	INSERT INTO new_entry
		SELECT id, title, body, starts_on, ends_on, date_label, geometry, hidden, created_at, updated_at
		FROM entry;
	DROP TABLE entry;
	ALTER TABLE new_entry RENAME TO entry;
	CREATE INDEX entry_by_date ON entry (starts_on);

	CREATE TABLE new_session (
		-- A hash, so that a leaked database can't be used to sign in.
		token_hash TEXT PRIMARY KEY,
		-- Who signed in, so that changing the owner ends the old owner's sessions.
		github_id INTEGER NOT NULL,
		-- Milliseconds since 1970.
		expires_at INTEGER NOT NULL
	) STRICT;
	INSERT INTO new_session
		SELECT token_hash, github_id, expires_at
		FROM session JOIN account ON account.id = session.account_id
		WHERE github_id IS NOT NULL;
	DROP TABLE session;
	ALTER TABLE new_session RENAME TO session;
	DROP TABLE account;
	`,
	// Sign-in changed from GitHub to a password, which ends existing sessions.
	`
	DROP TABLE session;
	CREATE TABLE session (
		-- A hash keyed with the owner's password. See sessions.ts.
		token_hash TEXT PRIMARY KEY,
		-- Milliseconds since 1970.
		expires_at INTEGER NOT NULL
	) STRICT;
	`,
	// Adds polygons, and a radius for circles.
	`
	CREATE TABLE new_entry (
		id INTEGER PRIMARY KEY,
		-- Empty when the entry goes by its date.
		title TEXT NOT NULL DEFAULT '',
		body TEXT NOT NULL DEFAULT '',
		-- The earliest and latest day it could have been, or the days a trip spans.
		starts_on TEXT NOT NULL CHECK (starts_on IS date(starts_on)),
		ends_on TEXT NOT NULL CHECK (ends_on IS date(ends_on)),
		-- Overrides how the date is shown, such as "Summer 1994".
		date_label TEXT,
		geometry TEXT NOT NULL CHECK (
			json_extract(geometry, '$.type') IN ('Point', 'LineString', 'MultiLineString', 'Polygon')
		),
		-- In meters. Makes a point into a circle.
		radius REAL CHECK (
			radius IS NULL OR (radius > 0 AND json_extract(geometry, '$.type') = 'Point')
		),
		hidden INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
		updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
		CHECK (ends_on >= starts_on)
	) STRICT;
	INSERT INTO new_entry
		SELECT id, title, body, starts_on, ends_on, date_label, geometry, NULL, hidden, created_at, updated_at
		FROM entry;
	DROP TABLE entry;
	ALTER TABLE new_entry RENAME TO entry;
	CREATE INDEX entry_by_date ON entry (starts_on);
	`,
	`
	CREATE TABLE entry_tag (
		entry_id INTEGER NOT NULL REFERENCES entry (id) ON DELETE CASCADE,
		-- Tidied up by tags.ts, so that the same tag is always spelled the same way.
		name TEXT NOT NULL CHECK (name <> ''),
		PRIMARY KEY (entry_id, name)
	) STRICT, WITHOUT ROWID;
	`
];

/** `target` is only for testing older versions. */
export function migrate(db: DatabaseSync, target = migrations.length): void {
	const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
	// Rebuilding a table would otherwise delete the rows that refer to it.
	db.exec('PRAGMA foreign_keys = OFF');
	for (let version = user_version; version < target; version++) {
		db.exec('BEGIN');
		try {
			db.exec(migrations[version]);
			if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Broken references');
			db.exec(`PRAGMA user_version = ${version + 1}`);
			db.exec('COMMIT');
		} catch (error) {
			db.exec('ROLLBACK');
			throw error;
		}
	}
	db.exec('PRAGMA foreign_keys = ON');
}
