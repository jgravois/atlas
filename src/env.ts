import { defineEnvVars } from '@sveltejs/kit/env';

// Optional, so that atlas still runs for reading without them.
const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	GITHUB_CLIENT_ID: { schema: optional, description: 'From the GitHub OAuth app' },
	GITHUB_CLIENT_SECRET: { schema: optional, description: 'From the GitHub OAuth app' }
});
