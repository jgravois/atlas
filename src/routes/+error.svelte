<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.error?.message} · {SITE_TITLE}</title></svelte:head>

<h1>{page.error?.message}</h1>
<p><a href="/">See all entries</a></p>
