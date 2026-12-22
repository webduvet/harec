<script lang="ts">
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { abbrTitle } from '#lib/content/glossary';

	/**
	 * AbbrText for this module's widgets. It also explains CQ and RST, which are operating abbreviations that AbbrText
	 * does not pick up by itself. Use `interactive={false}` inside buttons.
	 */
	let { text, interactive = true }: { text: string; interactive?: boolean } = $props();
	// with a capture group, split() puts the matches at the odd positions
	const parts = $derived(text.split(/\b(CQ|RST)\b/));
</script>

{#each parts as part, i (i)}{#if i % 2 === 0}<AbbrText text={part} {interactive} />{:else if interactive}<Abbr t={part} />{:else}<abbr title={abbrTitle(part)}>{part}</abbr>{/if}{/each}
