import type { DatabaseSync } from 'node:sqlite';
import type { Account } from '../types.ts';

export function addAccount(
	db: DatabaseSync,
	account: { githubId: number; username: string; displayName: string }
): void {
	db.prepare('INSERT INTO account (github_id, username, display_name) VALUES (?, ?, ?)').run(
		account.githubId,
		account.username,
		account.displayName
	);
}

export function findAccountByGithubId(db: DatabaseSync, githubId: number): Account | null {
	const row = db
		.prepare('SELECT id, username, display_name AS displayName FROM account WHERE github_id = ?')
		.get(githubId) as unknown as Account | undefined;
	return row ? { ...row } : null;
}
