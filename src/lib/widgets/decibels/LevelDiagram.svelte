<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { dbText, dbwOf, levelText, wattsText } from '#lib/content/data/decibels';
	import { levelLayout, type Stage } from '#lib/content/data/decibels-figures';

	let { eirp = false }: { eirp?: boolean } = $props();
	const w = useWidget();

	interface Part extends Stage {
		id: string;
		button: string;
	}
	const BIN: Part[] = [
		{ id: 'amp10', name: 'Amplifier', change: 10, button: 'Amplifier' },
		{ id: 'amp6', name: 'Amplifier', change: 6, button: 'Amplifier' },
		{ id: 'cable3', name: 'Cable', change: -3, button: 'Long cable' },
		{ id: 'cable1', name: 'Cable', change: -1, button: 'Short cable' },
		{ id: 'att10', name: 'Attenuator', change: -10, button: 'Attenuator' }
	];
	const ANTENNAS = [
		{ id: 'vertical', name: 'Vertical', change: 3 },
		{ id: 'yagi', name: 'Yagi', change: 9 },
		{ id: 'big', name: 'Big Yagi', change: 13 }
	];
	const POWERS = [5, 10, 25, 50, 100];
	const MAX_PARTS = 3;

	// fixed starting state (server and browser must agree)
	// the mode never changes while mounted (Reset remounts the widget)
	// svelte-ignore state_referenced_locally
	let tx = $state(eirp ? 25 : 10);
	let parts = $state<Part[]>([]);
	let antenna = $state(ANTENNAS[0]);
	let note = $state('');

	const startDbw = $derived(dbwOf(tx) ?? 0);
	const stages = $derived<Stage[]>([...parts, ...(eirp ? [{ name: antenna.name, change: antenna.change, unit: 'dBi' }] : [])]);
	const L = $derived(levelLayout(startDbw, 'Radio', stages));
	const end = $derived(L.levels[L.levels.length - 1]);
	const total = $derived(end - startDbw);
	const sum = $derived(
		stages.length === 0
			? `${levelText(startDbw)} = ${wattsText(tx)} (add a part to change it)`
			: `${levelText(startDbw)} ${stages.map((s) => `${s.change < 0 ? '−' : '+'} ${Math.abs(s.change)} ${s.unit ?? 'dB'}`).join(' ')} = ${levelText(end)} → ${wattsText(L.cols[L.cols.length - 1].watts)}${eirp ? ' EIRP' : ''}`
	);

	type Mission = { id: string; text: string; test: () => boolean; done: (sum: string) => string };
	const hasAmp = () => parts.some((p) => p.change > 0);
	const hasCable = () => parts.some((p) => p.name === 'Cable');
	// svelte-ignore state_referenced_locally
	const MISSIONS: Mission[] = eirp
		? [
				{
					id: 'read',
					text: 'Build this station: the 25 W radio, one long cable (−3 dB) and the Yagi (9 dBi). Read off its EIRP.',
					test: () => tx === 25 && parts.length === 1 && parts[0].id === 'cable3' && antenna.id === 'yagi',
					done: () => '14 dBW − 3 dB + 9 dBi = 20 dBW = 100 W EIRP. Your 25 W looks like 100 W to stations in front of the beam.'
				},
				{
					id: 'limit',
					text: 'Get exactly 12 dBW (15 W) EIRP: the limit on Ireland’s main 60 m range.',
					test: () => end === 12,
					done: (s) => `${s}: right on a 15 W EIRP limit. Cable and antenna count, not just the radio.`
				},
				{
					id: 'kw',
					text: 'Reach 1 kW (30 dBW) EIRP from the 100 W radio, with at least one cable in the line.',
					test: () => tx === 100 && hasCable() && end === 30,
					done: (s) => `${s}. In its best direction your signal is as strong as 1 kW from an antenna with no gain.`
				}
			]
		: [
				{
					id: 'fifty',
					text: 'Start with the 10 W radio and deliver exactly 50 W at the end.',
					test: () => tx === 10 && parts.length > 0 && end === 17,
					done: (s) => `${s}. Check in watts: 10 W × 10 ÷ 2 = 50 W.`
				},
				{
					id: 'four',
					text: 'Make 400 W from the 25 W radio.',
					test: () => tx === 25 && end === 26,
					done: (s) => `${s}. Two ×4 steps make ×16: 25 W × 16 = 400 W.`
				},
				{
					id: 'one',
					text: 'Turn 100 W into exactly 1 W for a test meter.',
					test: () => tx === 100 && end === 0,
					done: (s) => `${s}. −20 dB is a hundredth: 100 W ÷ 100 = 1 W.`
				},
				{
					id: 'zero',
					text: 'Build a chain with an amplifier in it whose total gain is 0 dB.',
					test: () => hasAmp() && parts.length >= 2 && total === 0,
					done: (s) => `${s}. The gains and losses cancel: 0 dB means ×1, nothing changed.`
				}
			];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS)
			if (!achieved[m.id] && m.test()) {
				achieved[m.id] = true;
				note = `✓ ${m.done(sum)}`;
			}
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	function add(p: Part) {
		if (parts.length >= MAX_PARTS) return;
		parts = [...parts, p];
		note = `Added ${p.name.toLowerCase()} (${dbText(p.change)}): the line ${p.change > 0 ? 'climbs' : 'drops'} ${Math.abs(p.change)} dB.`;
	}
	function remove(i: number) {
		parts = parts.filter((_, j) => j !== i);
		note = '';
	}
	function setTx(p: number) {
		tx = p;
		note = `The radio makes ${wattsText(p)}, which is ${levelText(dbwOf(p) ?? 0)}.`;
	}
	const kind = (c: number) => (c > 0 ? 'gain' : c < 0 ? 'loss' : 'flat');
</script>

<div class="ld">
	<div class="ctrl">
		<div class="grp">
			<span class="k">Radio</span>
			<div class="row chips" style="--gap: 0.3rem" role="group" aria-label="Radio output power">
				{#each POWERS as p (p)}
					<button class={['pill', tx === p && 'on']} aria-pressed={tx === p} onclick={() => setTx(p)}>{p} W</button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="k">Add a part <span class="muted">({parts.length}/{MAX_PARTS})</span></span>
			<div class="row chips" style="--gap: 0.3rem" role="group" aria-label="Parts to add">
				{#each BIN as p (p.id)}
					<button class={['pill', 'add', kind(p.change)]} disabled={parts.length >= MAX_PARTS} onclick={() => add(p)}>
						{p.button} <b class="mono">{dbText(p.change)}</b>
					</button>
				{/each}
			</div>
		</div>
		{#if eirp}
			<div class="grp">
				<span class="k">Antenna</span>
				<div class="row chips" style="--gap: 0.3rem" role="group" aria-label="Antenna">
					{#each ANTENNAS as a (a.id)}
						<button class={['pill', antenna.id === a.id && 'on']} aria-pressed={antenna.id === a.id} onclick={() => (antenna = a)}>
							{a.name} <b class="mono">{a.change} <AbbrText text="dBi" interactive={false} /></b>
						</button>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	<div class="chain" aria-label="Your chain">
		<span class="link radio">Radio {tx} W</span>
		{#each parts as p, i (i)}
			<span class="arrow" aria-hidden="true">→</span>
			<span class={['link', kind(p.change)]}>
				{p.name}
				<b class="mono">{dbText(p.change)}</b>
				<button class="x" aria-label="Remove {p.name.toLowerCase()} {dbText(p.change)}" onclick={() => remove(i)}>×</button>
			</span>
		{/each}
		{#if eirp}
			<span class="arrow" aria-hidden="true">→</span>
			<span class="link gain">{antenna.name} <b class="mono">+{antenna.change} dBi</b></span>
		{/if}
	</div>

	<svg viewBox="0 0 {L.W} {L.H}" role="img" aria-label="Level diagram. {sum}">
		{#each L.grid as g (g.dbw)}
			<line x1={L.left} y1={g.y} x2={L.right} y2={g.y} class="grid" />
			<text x={L.left - 6} y={g.y + 5} class="axl" text-anchor="end">{levelText(g.dbw)}</text>
		{/each}
		<line x1={L.left} y1={L.top - 8} x2={L.left} y2={L.bottom} class="axis" />
		{#each L.risers as r, i (i)}
			<line x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} class={['riser', r.kind]} />
		{/each}
		{#each L.cols as c, i (i)}
			<line x1={c.x0} y1={c.y} x2={c.x1} y2={c.y} class={['seg', i === L.cols.length - 1 && 'end']} />
			<text x={c.xc} y={c.y - 9} class={['lvl', i === L.cols.length - 1 && 'end']} text-anchor="middle">{levelText(c.level)}</text>
			<text x={c.xc} y={c.y + 20} class="w" text-anchor="middle">{wattsText(c.watts)}</text>
			{#if i === L.cols.length - 1 && i > 0}
				<text x={c.xc} y={c.y - 30} class="tagl" text-anchor="middle">{eirp ? 'EIRP' : 'END'}</text>
			{/if}
			<text x={c.xc} y={L.bottom + 38} class="name" text-anchor="middle">{c.name}</text>
			<text x={c.xc} y={L.bottom + 58} class={['sub', c.kind]} text-anchor="middle">{c.sub}</text>
		{/each}
	</svg>

	<p class="mono small sum"><AbbrText text={sum} interactive={false} /></p>
	{#if note}<p class="small status" aria-live="polite"><AbbrText text={note} /></p>{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.ctrl {
		display: grid;
		gap: 0.5rem;
	}
	.grp {
		display: grid;
		grid-template-columns: 7.5rem 1fr;
		align-items: center;
		gap: 0.5rem;
	}
	.k {
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--ink-2);
	}
	.chips {
		flex-wrap: wrap;
	}
	.pill {
		font: 600 0.85rem var(--font-sans);
		padding: 0.3rem 0.65rem;
		border-radius: 999px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.pill.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.pill.add.gain {
		border-color: var(--series);
	}
	.pill.add.loss {
		border-color: var(--series-2);
		border-style: dashed;
	}
	.pill:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	.chain {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
		margin: 0.8rem 0 0.5rem;
		padding: 0.5rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.link {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.2rem 0.55rem;
		border-radius: 6px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		font-size: 0.85rem;
		font-weight: 600;
	}
	.link.gain {
		border-color: var(--series);
	}
	.link.loss {
		border-color: var(--series-2);
		border-style: dashed;
	}
	.arrow {
		color: var(--muted);
	}
	.x {
		border: 0;
		background: var(--surface-3);
		color: var(--ink);
		border-radius: 50%;
		width: 1.3rem;
		height: 1.3rem;
		line-height: 1;
		cursor: pointer;
		font-weight: 800;
	}
	svg {
		width: 100%;
		max-width: 560px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.grid {
		stroke: var(--line);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.riser {
		stroke-width: 3;
		stroke-linecap: round;
	}
	.riser.gain {
		stroke: var(--series);
	}
	.riser.loss {
		stroke: var(--series-2);
		stroke-dasharray: 6 4;
	}
	.riser.flat {
		stroke: var(--muted);
	}
	.seg {
		stroke: var(--ink);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.seg.end {
		stroke-width: 4.5;
	}
	.lvl {
		font: 700 16px var(--font-sans);
		fill: var(--ink);
	}
	.lvl.end {
		font-weight: 800;
	}
	.w {
		font: 600 14px var(--font-sans);
		fill: var(--muted);
	}
	.axl {
		font: 500 13px var(--font-sans);
		fill: var(--muted);
	}
	.tagl {
		font: 800 11px var(--font-sans);
		letter-spacing: 0.1em;
		fill: var(--accent-ink);
	}
	.name {
		font: 600 14px var(--font-sans);
		fill: var(--ink);
	}
	.sub {
		font: 700 14px var(--font-mono);
		fill: var(--muted);
	}
	.sub.gain {
		fill: var(--series);
	}
	.sub.loss {
		fill: var(--series-2);
	}
	.sum {
		text-align: center;
		margin: 0.5rem 0;
		overflow-wrap: anywhere;
	}
	.status {
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
		margin: 0.4rem 0;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.grp {
			grid-template-columns: 1fr;
			gap: 0.25rem;
		}
		/* the diagram shrinks to about half size on a phone: grow its labels to match */
		.lvl {
			font-size: 21px;
		}
		.w {
			font-size: 18px;
		}
		.axl {
			font-size: 15px;
		}
		.tagl {
			font-size: 13px;
		}
		.name,
		.sub {
			font-size: 17px;
		}
	}
</style>
