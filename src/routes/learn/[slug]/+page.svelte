<script lang="ts">
	import LessonPage from './LessonPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- re-create the lesson state when moving between modules -->
{#key data.meta.slug}
	<LessonPage {data} />
{/key}
