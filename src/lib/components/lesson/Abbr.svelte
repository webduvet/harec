<script lang="ts">
	import { lookupAbbr } from '#lib/content/glossary';
	import { placeTip } from '../tooltip';

	/** `<Abbr t="SWR" />` shows SWR with a hover/tap tooltip saying what it stands for. */
	let { t, text }: { t: string; text?: string } = $props();

	const entry = $derived(lookupAbbr(t));
	const uid = $props.id();
	let open = $state(false);
	let anchor = $state<HTMLElement>();
	let tip = $state<HTMLElement>();

	$effect(() => {
		if (open && anchor && tip) placeTip(anchor, tip);
	});
</script>

<svelte:window onscroll={() => (open = false)} />

{#if entry}<span class="abbr-wrap"
		><button
			type="button"
			class="abbr"
			bind:this={anchor}
			aria-describedby="{uid}-tip"
			onmouseenter={() => (open = true)}
			onmouseleave={() => (open = false)}
			onfocus={() => (open = true)}
			onblur={() => (open = false)}
			onclick={() => (open = true)}
			onkeydown={(e) => e.key === 'Escape' && (open = false)}>{text ?? t}</button
		><span class="qtip" role="tooltip" id="{uid}-tip" bind:this={tip} hidden={!open}
			><span class="full"
				>{#if entry.parts}{#each entry.parts as p, i (i)}{#if p.hl}<b class="hl">{p.text}</b>{:else}{p.text}{/if}{/each}{:else}{entry.full}{/if}</span
			>{#if entry.note}<span class="note">{entry.note}</span>{/if}</span
		></span
	>{:else}{text ?? t}{/if}

<style>
	.abbr {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		margin: 0;
		cursor: help;
		text-decoration: underline dotted color-mix(in srgb, var(--accent) 70%, transparent);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 3px;
	}
	.abbr:hover,
	.abbr:focus-visible {
		background: var(--accent-soft);
		border-radius: 3px;
		outline: none;
	}
	.full {
		display: block;
		font-weight: 600;
	}
</style>
