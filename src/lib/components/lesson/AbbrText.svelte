<script lang="ts">
	import { lookupAbbr, splitAbbr } from '#lib/content/glossary';
	import Abbr from './Abbr.svelte';

	/**
	 * Plain text with known abbreviations explained.
	 * `interactive` (default) uses the rich tooltip; set it to false inside buttons and links,
	 * where a nested button is not allowed, to fall back to the browser's own tooltip.
	 */
	let { text, interactive = true }: { text: string; interactive?: boolean } = $props();
	const runs = $derived(splitAbbr(text));
	const title = (t: string) => {
		const e = lookupAbbr(t);
		return e ? `${e.full}${e.note ? `: ${e.note}` : ''}` : undefined;
	};
</script>

{#each runs as r, i (i)}{#if r.abbr && interactive}<Abbr t={r.abbr} />{:else if r.abbr}<abbr title={title(r.abbr)}>{r.text}</abbr>{:else}{r.text}{/if}{/each}
