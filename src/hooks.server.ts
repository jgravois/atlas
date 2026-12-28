import type { Handle } from '@sveltejs/kit/hooks';
import { OWNER_GITHUB_ID } from '$app/env/private';
import { getDb } from '#lib/server/db.ts';
import { getSessionGithubId, SESSION_COOKIE } from '#lib/server/sessions.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.isOwner =
		token !== undefined &&
		OWNER_GITHUB_ID !== undefined &&
		getSessionGithubId(getDb(), token) === OWNER_GITHUB_ID;

	const response = await resolve(event);
	// The owner's pages can include hidden entries, so nothing may keep a copy.
	if (event.locals.isOwner) response.headers.set('cache-control', 'private, no-store');
	return response;
};
