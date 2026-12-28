import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Account } from '../types.ts';

export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 90 * 24 * 60 * 60;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Returns the token to keep in the visitor's cookie. */
export function createSession(db: DatabaseSync, accountId: number, now = Date.now()): string {
	db.prepare('DELETE FROM session WHERE expires_at <= ?').run(now);
	const token = randomBytes(32).toString('base64url');
	db.prepare('INSERT INTO session (token_hash, account_id, expires_at) VALUES (?, ?, ?)').run(
		hash(token),
		accountId,
		now + SESSION_SECONDS * 1000
	);
	return token;
}

export function getSessionAccount(
	db: DatabaseSync,
	token: string,
	now = Date.now()
): Account | null {
	const row = db
		.prepare(
			`SELECT account.id, username, display_name AS displayName
			FROM session JOIN account ON account.id = session.account_id
			WHERE token_hash = ? AND expires_at > ?`
		)
		.get(hash(token), now) as unknown as Account | undefined;
	return row ? { ...row } : null;
}

export function deleteSession(db: DatabaseSync, token: string): void {
	db.prepare('DELETE FROM session WHERE token_hash = ?').run(hash(token));
}
