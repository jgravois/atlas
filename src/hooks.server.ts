import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = ({ event, resolve }) => {
	// There is no login yet, so everyone sees what the public sees.
	event.locals.viewer = null;
	return resolve(event);
};
