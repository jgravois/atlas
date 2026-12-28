import { error, fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/db.ts';
import { deleteEntry, getEntryValues, saveEntry } from '#lib/server/entries.ts';
import { parseEntryForm } from '#lib/server/entry-form.ts';
import { parseId, requireOwner, requireOwnerPage } from '#lib/server/owner.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	requireOwnerPage(locals);
	const id = parseId(params.id);
	const values = getEntryValues(getDb(), id);
	if (!values) error(404, 'Entry not found');
	return { id, values };
};

export const actions: Actions = {
	save: async ({ locals, params, request }) => {
		requireOwner(locals);
		const id = parseId(params.id);
		if (!getEntryValues(getDb(), id)) error(404, 'Entry not found');
		const { values, problem } = parseEntryForm(await request.formData());
		if (!values) return fail(400, { problem });
		saveEntry(getDb(), values, id);
		redirect(303, `/entries/${id}`);
	},
	delete: ({ locals, params }) => {
		requireOwner(locals);
		deleteEntry(getDb(), parseId(params.id));
		redirect(303, '/');
	}
};
