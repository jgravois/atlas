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
	<button class="button">Sign in</button>
</form>

<style>
	nav,
	h1 {
		margin-bottom: 1.5rem;
	}

	p {
		margin: 0.6rem 0 0;
	}

	.button {
		margin-top: 1rem;
	}
</style>
