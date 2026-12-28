import { error, redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } from '$app/env/private';
import { findAccountByGithubId } from '#lib/server/accounts.ts';
import { getDb } from '#lib/server/db.ts';
import { fetchGithubId, type LoginAttempt } from '#lib/server/github.ts';
import { createSession, SESSION_COOKIE, SESSION_SECONDS } from '#lib/server/sessions.ts';
import type { RequestHandler } from './$types';

function parseAttempt(cookie: string | undefined): Partial<LoginAttempt> {
	try {
		return JSON.parse(cookie ?? '') ?? {};
	} catch {
		return {};
	}
}

export const GET: RequestHandler = async ({ cookies, fetch, url }) => {
	if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) error(503, "Sign-in isn't set up yet");

	const { state, verifier } = parseAttempt(cookies.get('login'));
	cookies.delete('login', { path: '/login/github' });
	if (!state || !verifier || url.searchParams.get('state') !== state) {
		error(400, 'That sign-in expired. Please try again');
	}
	// GitHub sends no code when someone cancels.
	const code = url.searchParams.get('code');
	if (!code) redirect(303, '/');

	let githubId: number;
	try {
		githubId = await fetchGithubId(fetch, {
			clientId: GITHUB_CLIENT_ID,
			clientSecret: GITHUB_CLIENT_SECRET,
			code,
			verifier
		});
	} catch (cause) {
		console.error('GitHub sign-in failed:', cause);
		error(502, "GitHub couldn't sign you in. Please try again");
	}

	const db = getDb();
	const account = findAccountByGithubId(db, githubId);
	if (!account) error(403, "Your GitHub account doesn't have access to write here");

	cookies.set(SESSION_COOKIE, createSession(db, account.id), {
		path: '/',
		maxAge: SESSION_SECONDS
	});
	redirect(303, '/');
};
