import { createHash, randomBytes } from 'node:crypto';

export interface LoginAttempt {
	/** Proves the callback belongs to the browser that started signing in. */
	state: string;
	/** Proves to GitHub that whoever redeems the code also requested it (PKCE). */
	verifier: string;
}

export function startLogin(clientId: string): { attempt: LoginAttempt; url: string } {
	const attempt = {
		state: randomBytes(32).toString('base64url'),
		verifier: randomBytes(32).toString('base64url')
	};
	// Asking for no scopes means atlas only learns who someone is.
	const query = new URLSearchParams({
		client_id: clientId,
		state: attempt.state,
		code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
		code_challenge_method: 'S256',
		allow_signup: 'false'
	});
	return { attempt, url: `https://github.com/login/oauth/authorize?${query}` };
}

/** Redeems the code from the callback and returns the person's GitHub ID. */
export async function fetchGithubId(
	fetch: typeof globalThis.fetch,
	options: { clientId: string; clientSecret: string; code: string; verifier: string }
): Promise<number> {
	const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
		method: 'POST',
		headers: { Accept: 'application/json' },
		body: new URLSearchParams({
			client_id: options.clientId,
			client_secret: options.clientSecret,
			code: options.code,
			code_verifier: options.verifier
		}),
		signal: AbortSignal.timeout(10_000)
	});
	// GitHub reports most failures here in the body, with a 200 status.
	const token = tokenResponse.ok ? await tokenResponse.json() : {};
	if (typeof token.access_token !== 'string') {
		throw new Error(`GitHub refused the code: ${token.error ?? tokenResponse.status}`);
	}

	const userResponse = await fetch('https://api.github.com/user', {
		headers: {
			Accept: 'application/vnd.github+json',
			Authorization: `Bearer ${token.access_token}`,
			'User-Agent': 'atlas'
		},
		signal: AbortSignal.timeout(10_000)
	});
	const user = userResponse.ok ? await userResponse.json() : {};
	if (!Number.isSafeInteger(user.id)) {
		throw new Error(`GitHub didn't say who signed in: ${userResponse.status}`);
	}
	return user.id;
}
