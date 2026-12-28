import type { Handle } from '@sveltejs/kit/hooks';
import { getDb } from '#lib/server/db.ts';
import { getSessionAccount, SESSION_COOKIE } from '#lib/server/sessions.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.account = token ? getSessionAccount(getDb(), token) : null;

	const response = await resolve(event);
	// Signed-in pages can include hidden entries, so nothing may keep a copy.
	if (event.locals.account) response.headers.set('cache-control', 'private, no-store');
	return response;
};
