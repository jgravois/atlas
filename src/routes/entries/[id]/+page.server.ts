import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/db.ts';
import { getEntry } from '#lib/server/entries.ts';
import { parseId } from '#lib/server/owner.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const entry = getEntry(getDb(), locals.isOwner, parseId(params.id));
	// Hidden and missing entries look the same, so a link never confirms one exists.
	if (!entry) error(404, 'Entry not found');
	return { entry };
};
