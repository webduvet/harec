<script lang="ts">
	import { abbrTitle, splitAbbr } from '#lib/content/glossary';
	import Abbr from './Abbr.svelte';

	/**
	 * Plain text with known abbreviations explained.
	 * `interactive` (default) uses the rich tooltip; set it to false inside buttons and links,
	 * where a nested button is not allowed, to fall back to the browser's own tooltip.
	 */
	let { text, interactive = true }: { text: string; interactive?: boolean } = $props();
	const runs = $derived(splitAbbr(text));
</script>

{#each runs as r, i (i)}{#if r.abbr && interactive}<Abbr t={r.abbr} text={r.text} />{:else if r.abbr}<abbr title={abbrTitle(r.abbr)}>{r.text}</abbr>{:else}{r.text}{/if}{/each}
