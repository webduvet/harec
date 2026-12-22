<script lang="ts">
	import katex from 'katex';
	import { annotateTex, type SymbolInfo } from '#lib/content/symbols';
	import { placeTip } from '../tooltip';
	import AbbrText from './AbbrText.svelte';

	let {
		tex,
		block = false,
		label,
		symbols = {}
	}: {
		tex: string;
		block?: boolean;
		label?: string;
		/** Override or add symbol meanings for this formula, e.g. `{ E: { sym: 'E', name: 'Energy', unit: 'joules (J)' } }`. */
		symbols?: Record<string, SymbolInfo>;
	} = $props();

	const annotated = $derived(annotateTex(tex, symbols));
	const html = $derived(
		katex.renderToString(annotated.tex, {
			displayMode: block,
			throwOnError: false,
			output: 'htmlAndMathml',
			strict: false,
			trust: (ctx) => ctx.command === '\\htmlData'
		})
	);
	const described = $derived(annotated.symbols.map((s) => `${s.sym}: ${s.name}${s.unit ? `, in ${s.unit}` : ''}`).join('; '));

	let active = $state<SymbolInfo | null>(null);
	let anchor: Element | null = null;
	let tip = $state<HTMLElement>();

	function over(e: Event) {
		const el = (e.target as Element).closest?.('[data-sym]');
		if (el === anchor) return;
		anchor?.classList.remove('sym-on');
		anchor = el;
		if (!el) return void (active = null);
		el.classList.add('sym-on');
		active = annotated.symbols[Number(el.getAttribute('data-sym'))] ?? null;
	}
	function leave() {
		anchor?.classList.remove('sym-on');
		anchor = null;
		active = null;
	}
	$effect(() => {
		if (active && anchor && tip) placeTip(anchor, tip);
	});
</script>

<svelte:window onscroll={leave} />

{#snippet tooltip()}
	{#if active}
		<span class="qtip" role="tooltip" bind:this={tip}>
			<span class="sym">{active.sym}</span>
			<span class="name">{active.name}</span>
			{#if active.unit}<span class="note">{active.unit}</span>{/if}
		</span>
	{/if}
	{#if described}<span class="sr-only">Symbols: {described}.</span>{/if}
{/snippet}

{#if block}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="formula" class:interactive={annotated.symbols.length > 0} onpointerover={over} onpointerleave={leave}>
		{@html html}
		{#if label}<div class="label"><AbbrText text={label} /></div>{/if}
		{@render tooltip()}
	</div>
{:else}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<span class="inline" class:interactive={annotated.symbols.length > 0} onpointerover={over} onpointerleave={leave}>
		{@html html}{@render tooltip()}
	</span>
{/if}

<style>
	.formula {
		background: var(--surface-2);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.25rem 1rem 0.5rem;
		margin: 0.75rem 0 1rem;
		overflow-x: auto;
	}
	.label {
		text-align: center;
		font-size: 0.82rem;
		color: var(--muted);
		margin-top: -0.4rem;
	}
	.interactive :global(.katex .pstrut) {
		pointer-events: none;
	}
	.interactive :global([data-sym]) {
		position: relative;
		z-index: 1;
		cursor: help;
		border-bottom: 1.5px dotted color-mix(in srgb, var(--accent) 65%, transparent);
		border-radius: 2px;
		transition: background 0.12s;
	}
	.interactive :global([data-sym].sym-on) {
		background: var(--accent-soft);
		border-bottom-style: solid;
	}
	.sym {
		font-family: var(--font-serif);
		font-style: italic;
		font-weight: 700;
		color: var(--glow);
		margin-right: 0.35rem;
	}
	.name {
		font-weight: 600;
	}
</style>
