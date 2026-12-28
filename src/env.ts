import { defineEnvVars } from '@sveltejs/kit/env';

// Optional, so that atlas still runs for reading without them.
const optional = (value: string | undefined) => value || undefined;

function githubId(value: string | undefined) {
	if (!value) return undefined;
	if (!/^\d+$/.test(value)) throw new Error('must be a numeric GitHub ID, not a username');
	return Number(value);
}

export const variables = defineEnvVars({
	GITHUB_CLIENT_ID: { schema: optional, description: 'From the GitHub OAuth app' },
	GITHUB_CLIENT_SECRET: { schema: optional, description: 'From the GitHub OAuth app' },
	OWNER_GITHUB_ID: { schema: githubId, description: 'The only GitHub account that can sign in' },
	SITE_TITLE: {
		public: true,
		schema: (value) => value || 'atlas',
		description: 'The name of this journal'
	}
});
