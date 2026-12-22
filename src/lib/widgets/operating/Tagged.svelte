<script lang="ts">
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import { abbrTitle, splitAbbr } from '#lib/content/glossary';

	/**
	 * Like AbbrText, but it also explains the operating abbreviations (CQ, DE, KN…), which AbbrText leaves alone.
	 * Set `interactive` to false inside buttons and links, where a nested button is not allowed.
	 */
	let { text, interactive = true }: { text: string; interactive?: boolean } = $props();

	// 73 must not be picked out of a number such as 14.73
	const OPERATING = /((?<![A-Za-z0-9])(?:CQ|DE|DX|KN|SKED|SK|RST|RX|TX|UR|WX)(?![A-Za-z0-9])|(?<![A-Za-z0-9.+])73(?![A-Za-z0-9]))/;
	// split() with a capture group puts the matches at the odd places
	const runs = $derived(
		text.split(OPERATING).flatMap((part, i): { text: string; abbr?: string }[] => (i % 2 ? [{ text: part, abbr: part }] : splitAbbr(part)))
	);
</script>

<!-- one wrapper, so that a flex parent (a button, a chip) keeps the sentence together -->
<span>{#each runs as r, i (i)}{#if r.abbr && interactive}<Abbr t={r.abbr} />{:else if r.abbr}<abbr title={abbrTitle(r.abbr)}>{r.text}</abbr>{:else}{r.text}{/if}{/each}</span>
