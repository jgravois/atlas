import { fail, redirect } from '@sveltejs/kit';
import { OWNER_PASSWORD } from '$app/env/private';
import { getDb } from '#lib/server/db.ts';
import { PasswordGate } from '#lib/server/password.ts';
import { createSession, SESSION_COOKIE, SESSION_SECONDS } from '#lib/server/sessions.ts';
import type { Actions, PageServerLoad } from './$types';

const gate = new PasswordGate();

export const load: PageServerLoad = ({ locals }) => {
	if (locals.isOwner) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ cookies, getClientAddress, request }) => {
		if (!OWNER_PASSWORD) return fail(503, { message: "Sign-in isn't set up yet." });

		const attempt = String((await request.formData()).get('password') ?? '');
		const result = gate.check(getClientAddress(), attempt, OWNER_PASSWORD);
		if (result === 'wait') {
			return fail(429, { message: 'Too many wrong passwords. Try again in 15 minutes.' });
		}
		if (result === 'wrong') return fail(400, { message: "That password isn't right." });

		cookies.set(SESSION_COOKIE, createSession(getDb(), OWNER_PASSWORD), {
			path: '/',
			maxAge: SESSION_SECONDS
		});
		redirect(303, '/');
	}
};
