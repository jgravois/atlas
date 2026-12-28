import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/db.ts';
import { getEntry } from '#lib/server/entries.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const entry = /^\d{1,15}$/.test(params.id)
		? getEntry(getDb(), locals.account?.id ?? null, params.user, Number(params.id))
		: null;
	// Hidden and missing entries look the same, so a link never confirms one exists.
	if (!entry) error(404, 'Entry not found');
	return { entry };
};
