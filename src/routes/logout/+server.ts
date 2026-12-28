import { redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/db.ts';
import { deleteSession, SESSION_COOKIE } from '#lib/server/sessions.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE);
	if (token) deleteSession(getDb(), token);
	cookies.delete(SESSION_COOKIE, { path: '/' });
	redirect(303, '/');
};
