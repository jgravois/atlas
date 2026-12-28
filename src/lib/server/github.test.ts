import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { fetchGithubId, startLogin } from './github.ts';

const options = { clientId: 'id', clientSecret: 'secret', code: 'code', verifier: 'verifier' };

/** Answers each request with the next response. */
function fakeFetch(...responses: Response[]) {
	return (async () => responses.shift()!) as typeof fetch;
}

test('each login attempt is unique and sends only the hashed verifier', () => {
	const { attempt, url } = startLogin('id');
	const query = new URL(url).searchParams;
	assert.equal(query.get('state'), attempt.state);
	assert.equal(
		query.get('code_challenge'),
		createHash('sha256').update(attempt.verifier).digest('base64url')
	);
	assert.ok(!url.includes(attempt.verifier));
	assert.equal(query.get('scope'), null);
	assert.notEqual(startLogin('id').attempt.state, attempt.state);
});

test('a valid code gives the GitHub ID', async () => {
	const fetch = fakeFetch(Response.json({ access_token: 'token' }), Response.json({ id: 100 }));
	assert.equal(await fetchGithubId(fetch, options), 100);
});

test('refused codes and failed lookups are errors', async () => {
	const refused = fakeFetch(Response.json({ error: 'bad_verification_code' }));
	await assert.rejects(fetchGithubId(refused, options), /bad_verification_code/);

	const lookup = fakeFetch(Response.json({ access_token: 't' }), new Response('', { status: 401 }));
	await assert.rejects(fetchGithubId(lookup, options), /401/);
});
