import { createHmac, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 90 * 24 * 60 * 60;

// Keyed with the password, so changing it ends every session. Storing only the hash means a
// leaked database can't be used to sign in.
const hash = (token: string, password: string) =>
	createHmac('sha256', password).update(token).digest('hex');

/** Returns the token to keep in the owner's cookie. */
export function createSession(db: DatabaseSync, password: string, now = Date.now()): string {
	db.prepare('DELETE FROM session WHERE expires_at <= ?').run(now);
	const token = randomBytes(32).toString('base64url');
	db.prepare('INSERT INTO session (token_hash, expires_at) VALUES (?, ?)').run(
		hash(token, password),
		now + SESSION_SECONDS * 1000
	);
	return token;
}

export function isSessionValid(
	db: DatabaseSync,
	password: string,
	token: string,
	now = Date.now()
): boolean {
	return (
		db
			.prepare('SELECT 1 FROM session WHERE token_hash = ? AND expires_at > ?')
			.get(hash(token, password), now) !== undefined
	);
}

export function deleteSession(db: DatabaseSync, password: string, token: string): void {
	db.prepare('DELETE FROM session WHERE token_hash = ?').run(hash(token, password));
}
