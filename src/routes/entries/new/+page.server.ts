import { fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/db.ts';
import { saveEntry } from '#lib/server/entries.ts';
import { parseEntryForm } from '#lib/server/entry-form.ts';
import { requireOwner, requireOwnerPage } from '#lib/server/owner.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => requireOwnerPage(locals);

export const actions: Actions = {
	default: async ({ locals, request }) => {
		requireOwner(locals);
		const { values, problem } = parseEntryForm(await request.formData());
		if (!values) return fail(400, { problem });
		redirect(303, `/entries/${saveEntry(getDb(), values)}`);
	}
};
