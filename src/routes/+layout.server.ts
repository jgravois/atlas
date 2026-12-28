import { getDb } from '#lib/server/db.ts';
import { listEntries } from '#lib/server/entries.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	account: locals.account,
	entries: listEntries(getDb(), locals.account?.id ?? null)
});
