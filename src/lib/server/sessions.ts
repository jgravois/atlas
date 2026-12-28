import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 90 * 24 * 60 * 60;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Returns the token to keep in the visitor's cookie. */
export function createSession(db: DatabaseSync, githubId: number, now = Date.now()): string {
	db.prepare('DELETE FROM session WHERE expires_at <= ?').run(now);
	const token = randomBytes(32).toString('base64url');
	db.prepare('INSERT INTO session (token_hash, github_id, expires_at) VALUES (?, ?, ?)').run(
		hash(token),
		githubId,
		now + SESSION_SECONDS * 1000
	);
	return token;
}

/** Returns the GitHub ID that signed in, or null if the session is unknown or over. */
export function getSessionGithubId(
	db: DatabaseSync,
	token: string,
	now = Date.now()
): number | null {
	const row = db
		.prepare('SELECT github_id FROM session WHERE token_hash = ? AND expires_at > ?')
		.get(hash(token), now) as { github_id: number } | undefined;
	return row?.github_id ?? null;
}

export function deleteSession(db: DatabaseSync, token: string): void {
	db.prepare('DELETE FROM session WHERE token_hash = ?').run(hash(token));
}
