<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Lays out a transmitter block diagram in HTML so it reflows: a row with side blocks above/below on wide screens,
	 * a column with side blocks to the right on phones. Each block is drawn by the `node` snippet.
	 */
	interface Side {
		id: string;
		attach: string;
		pos: 'above' | 'below';
		dir: 'in' | 'out';
	}
	let {
		main,
		sides = [],
		node,
		lit = () => false,
		antenna = true,
		label
	}: {
		main: string[];
		sides?: Side[];
		node: Snippet<[string]>;
		/** is the arrow lit? Main arrows are `from>to`, side arrows use the side block's id. */
		lit?: (arrow: string) => boolean;
		antenna?: boolean;
		label: string;
	} = $props();

	const n = $derived(main.length + (antenna ? 1 : 0));
	const cols = $derived(Array.from({ length: n }, (_, i) => (antenna && i === n - 1 ? '44px' : 'minmax(0, 1fr)')).join(' 18px '));

	type Cell = { key: string; kind: 'node' | 'arrow' | 'antenna'; id: string; d: string; m: string; style: string; arrowId?: string };
	const cells = $derived.by(() => {
		const out: Cell[] = [];
		const pos = (dc: number, dr: number, mc: number, mr: number) => `--dc:${dc};--dr:${dr};--mc:${mc};--mr:${mr}`;
		main.forEach((id, i) => {
			out.push({ key: 'n' + id, kind: 'node', id, d: '', m: '', style: pos(2 * i + 1, 3, 1, 2 * i + 1) });
			if (i < n - 1) {
				const to = main[i + 1] ?? 'antenna';
				out.push({ key: 'a' + id, kind: 'arrow', id, d: 'right', m: 'down', style: pos(2 * i + 2, 3, 1, 2 * i + 2), arrowId: `${id}>${to}` });
			}
		});
		if (antenna) out.push({ key: 'ant', kind: 'antenna', id: 'antenna', d: '', m: '', style: pos(2 * n - 1, 3, 1, 2 * n - 1) });
		for (const s of sides) {
			const i = main.indexOf(s.attach);
			const above = s.pos === 'above';
			out.push({ key: 'n' + s.id, kind: 'node', id: s.id, d: '', m: '', style: pos(2 * i + 1, above ? 1 : 5, 3, 2 * i + 1) });
			const d = above === (s.dir === 'in') ? 'down' : 'up';
			out.push({
				key: 'a' + s.id,
				kind: 'arrow',
				id: s.id,
				d,
				m: s.dir === 'in' ? 'left' : 'right',
				style: pos(2 * i + 1, above ? 2 : 4, 2, 2 * i + 1),
				arrowId: s.id
			});
		}
		return out;
	});
</script>

<div class="chain" style:--cols={cols} role="group" aria-label={label}>
	{#each cells as c (c.key)}
		{#if c.kind === 'node'}
			<div class="cell node" style={c.style}>{@render node(c.id)}</div>
		{:else if c.kind === 'arrow'}
			<div class={['cell', 'arrow', 'd-' + c.d, 'm-' + c.m, lit(c.arrowId ?? '') && 'lit']} style={c.style} aria-hidden="true">
				<svg viewBox="0 0 24 12"><line x1="1" y1="6" x2="16" y2="6" /><polygon points="23,6 15,1.5 15,10.5" /></svg>
			</div>
		{:else}
			<div class="cell ant" style={c.style}>
				<svg viewBox="0 0 30 34" aria-hidden="true"><line x1="15" y1="33" x2="15" y2="10" /><line x1="5" y1="2" x2="15" y2="12" /><line x1="25" y1="2" x2="15" y2="12" /></svg>
				<span class="tiny muted">antenna</span>
			</div>
		{/if}
	{/each}
</div>

<style>
	.chain {
		display: grid;
		grid-template-columns: var(--cols);
		grid-template-rows: auto auto auto auto auto;
		align-items: center;
		margin: 0.5rem 0;
	}
	.cell {
		grid-column: var(--dc);
		grid-row: var(--dr);
		min-width: 0;
	}
	.node {
		display: flex;
		justify-content: center;
		align-self: stretch;
	}
	.arrow {
		display: grid;
		place-items: center;
		min-height: 22px;
		color: var(--ink-2);
	}
	.arrow svg {
		width: 22px;
		height: 12px;
		overflow: visible;
		transition: transform 0.2s;
	}
	.arrow line {
		stroke: currentColor;
		stroke-width: 2;
	}
	.arrow polygon {
		fill: currentColor;
	}
	.arrow.lit {
		color: var(--accent);
	}
	.arrow.lit line {
		stroke-width: 3;
	}
	.d-right svg {
		transform: none;
	}
	.d-down svg {
		transform: rotate(90deg);
	}
	.d-up svg {
		transform: rotate(-90deg);
	}
	.ant {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
	}
	.ant svg {
		width: 26px;
		height: 30px;
	}
	.ant line {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	@media (max-width: 640px) {
		.chain {
			grid-template-columns: minmax(0, 1fr) 30px minmax(0, 0.9fr);
			grid-template-rows: none;
		}
		.cell {
			grid-column: var(--mc);
			grid-row: var(--mr);
		}
		.arrow.m-down svg {
			transform: rotate(90deg);
		}
		.arrow.m-left svg {
			transform: rotate(180deg);
		}
		.arrow.m-right svg {
			transform: none;
		}
		.ant {
			flex-direction: row;
			justify-content: center;
		}
	}
</style>
