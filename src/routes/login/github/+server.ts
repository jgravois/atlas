import { error, redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, OWNER_GITHUB_ID } from '$app/env/private';
import { startLogin } from '#lib/server/github.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
	if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !OWNER_GITHUB_ID) error(503, "Sign-in isn't set up yet");

	const { attempt, url } = startLogin(GITHUB_CLIENT_ID);
	cookies.set('login', JSON.stringify(attempt), { path: '/login/github', maxAge: 10 * 60 });
	redirect(303, url, { external: ['https://github.com'] });
};
