import { defineEnvVars } from '@sveltejs/kit/env';

// Optional, so that atlas still runs for reading without it.
function ownerPassword(value: string | undefined) {
	if (!value) return undefined;
	if (value.length < 12) throw new Error('must have at least 12 characters');
	return value;
}

export const variables = defineEnvVars({
	OWNER_PASSWORD: { schema: ownerPassword, description: 'Signs in the owner of this journal' },
	SITE_TITLE: {
		public: true,
		schema: (value) => value || 'atlas',
		description: 'The name of this journal'
	}
});
