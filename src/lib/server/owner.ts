import { error, redirect } from '@sveltejs/kit';

/** For pages: sends anyone else to sign in. */
export function requireOwnerPage(locals: App.Locals): void {
	if (!locals.isOwner) redirect(303, '/login');
}

/** For writes: refuses anyone else. */
export function requireOwner(locals: App.Locals): void {
	if (!locals.isOwner) error(403, 'Sign in to make changes');
}

export function parseId(id: string): number {
	if (!/^\d{1,15}$/.test(id)) error(404, 'Entry not found');
	return Number(id);
}
