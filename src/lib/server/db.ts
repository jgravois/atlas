import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './schema.ts';

let db: DatabaseSync | undefined;

export function openDb(path: string): DatabaseSync {
	if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
	const opened = new DatabaseSync(path);
	opened.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000');
	migrate(opened);
	return opened;
}

/** The app's database, opened on first use so that builds don't need one. */
export function getDb(): DatabaseSync {
	return (db ??= openDb(process.env.DATABASE_PATH ?? 'data/atlas.db'));
}
