<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.error?.message} · atlas</title></svelte:head>

<h1>{page.error?.message}</h1>
<p><a href="/">See all entries</a></p>
