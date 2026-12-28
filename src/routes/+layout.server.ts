import { getDb } from '#lib/server/db.ts';
import { listEntries } from '#lib/server/entries.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	isOwner: locals.isOwner,
	entries: listEntries(getDb(), locals.isOwner)
});
