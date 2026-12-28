// Lets someone sign in: npm run add-account -- <github-username>
import { addAccount, findAccountByGithubId } from '../src/lib/server/accounts.ts';
import { openDb } from '../src/lib/server/db.ts';

const login = process.argv[2];
if (!login) {
	console.error('Usage: npm run add-account -- <github-username>');
	process.exit(1);
}

const response = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
	headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'atlas' }
});
if (!response.ok) {
	console.error(
		response.status === 404
			? `GitHub has no user called ${login}.`
			: `GitHub answered with status ${response.status}. Try again later.`
	);
	process.exit(1);
}
const user = (await response.json()) as { id: number; login: string; name: string | null };

const db = openDb(process.env.DATABASE_PATH ?? 'data/atlas.db');
if (findAccountByGithubId(db, user.id)) {
	console.log(`${user.login} already has an account.`);
} else {
	addAccount(db, { githubId: user.id, username: user.login, displayName: user.name ?? user.login });
	console.log(`${user.login} can now sign in.`);
}
