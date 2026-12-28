<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>Sign in · {SITE_TITLE}</title></svelte:head>

<nav><a href="/">All entries</a></nav>

<h1>Sign in</h1>

<form method="POST" {@attach enhance()}>
	<!-- Password managers use this to label what they save. -->
	<input type="text" name="username" value="owner" autocomplete="username" hidden />
	<label for="password">Password</label>
	<input
		id="password"
		name="password"
		type="password"
		autocomplete="current-password"
		required
		aria-describedby={form?.message ? 'problem' : undefined}
	/>
	{#if form?.message}<p id="problem" role="alert">{form.message}</p>{/if}
	<button>Sign in</button>
</form>

<style>
	nav,
	h1 {
		margin-bottom: 1.5rem;
	}

	label {
		display: block;
		margin-bottom: 0.3rem;
	}

	input[type='password'] {
		width: 100%;
		padding: 0.6rem 0.7rem;
		border: 1px solid var(--muted);
		border-radius: 4px;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	p {
		margin: 0.6rem 0 0;
	}

	button {
		margin-top: 1rem;
		padding: 0.55rem 1.1rem;
		border: 0;
		border-radius: 4px;
		background: var(--accent);
		color: var(--paper);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
