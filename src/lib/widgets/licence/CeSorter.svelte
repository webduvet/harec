<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Terms from './Terms.svelte';

	const w = useWidget();

	type Kind = 'rig' | 'handheld' | 'kit' | 'homebrew' | 'amp';
	type Item = { id: string; kind: Kind; name: string; ce: boolean; who: 'maker' | 'me'; why: string };
	// fixed order: the same on the server and in the browser
	const ITEMS: Item[] = [
		{ id: 'dealer', kind: 'rig', name: 'A new transceiver from a radio shop that sells to the public', ce: true, who: 'maker', why: 'Sold to the public: the maker tested it and put the CE mark on the case.' },
		{ id: 'qrp', kind: 'homebrew', name: 'A low-power transmitter you designed and built yourself', ce: false, who: 'me', why: 'Built by a licensed amateur: no CE mark needed. Its safety and clean signal are on you.' },
		{ id: 'hh', kind: 'handheld', name: 'A big-brand 2 m handheld from an EU online shop', ce: true, who: 'maker', why: 'Sold to the public in the EU, so it must carry the CE mark.' },
		{ id: 'kit', kind: 'kit', name: 'A self-assembly kit you soldered together', ce: false, who: 'me', why: 'Self-assembly kits are excluded. You built it, so you vouch for it.' },
		{ id: 'mod', kind: 'rig', name: 'Your shop-bought rig, after you modified its output stage', ce: true, who: 'me', why: 'Modified by a licensed amateur: the maker’s tests no longer cover it. You do.' },
		{ id: 'amp', kind: 'amp', name: 'A 2 m amplifier you built from a magazine design', ce: false, who: 'me', why: 'Home-built by a licensed amateur: allowed without CE, your responsibility.' },
		{ id: 'rally', kind: 'rig', name: 'A second-hand, unmodified rig with a CE mark, bought at a radio rally', ce: true, who: 'maker', why: 'Second-hand doesn’t change anything: unmodified, the maker’s CE testing still covers it.' }
	];
	type Claim = { text: string; right: boolean };
	// fixed order, laid out in two columns (one on a phone): the right ones are spread over both columns and all three rows
	const PROMISES: Claim[] = [
		{ text: 'It is safe for people, pets and property', right: true },
		{ text: 'It works on every amateur band, from 160 m to 70 cm', right: false },
		{ text: 'Anyone may use it, with or without an amateur licence', right: false },
		{ text: 'It has adequate EMC: it doesn’t spread interference, nor is it easily upset by other signals', right: true },
		{ text: 'It is completely immune to interference from other equipment', right: false },
		{ text: 'It uses the radio spectrum efficiently, without harmful interference', right: true }
	];

	let sorted = $state<Record<string, 'maker' | 'me' | undefined>>({});
	let checked1 = $state(false);
	let chosen = $state<string[]>([]);
	let checked2 = $state(false);
	/** a fourth box was tapped while three are already ticked */
	let full = $state(false);

	const allSorted = $derived(ITEMS.every((i) => sorted[i.id]));
	const phase1 = $derived(checked1 && ITEMS.every((i) => sorted[i.id] === i.who));
	const phase2 = $derived(checked2 && chosen.length === 3 && PROMISES.every((p) => chosen.includes(p.text) === p.right));
	$effect(() => {
		if (phase1 && phase2) w.complete();
	});

	function sortTo(i: Item, who: 'maker' | 'me') {
		sorted[i.id] = who;
		checked1 = false;
	}
	function togglePromise(p: Claim) {
		full = !chosen.includes(p.text) && chosen.length === 3;
		if (full) return;
		chosen = chosen.includes(p.text) ? chosen.filter((t) => t !== p.text) : [...chosen, p.text];
		checked2 = false;
	}
</script>

{#snippet ceMark(x: number, y: number)}
	<!-- our own drawing of the CE letters: two open circles, the E with a short middle bar -->
	<g class="ce" transform="translate({x},{y})">
		<path d="M14 2 A10 10 0 1 0 14 22" />
		<path d="M32 2 A10 10 0 1 0 32 22" />
		<line x1="23" y1="12" x2="31" y2="12" />
	</g>
{/snippet}

{#snippet drawing(item: Item)}
	<svg viewBox="0 0 160 80" role="img" aria-label="{item.name}: {item.ce ? 'CE mark on the case' : 'no CE mark'}">
		<rect x="0" y="0" width="160" height="80" class="bg" />
		{#if item.kind === 'rig'}
			<rect x="14" y="18" width="132" height="48" rx="5" class="box" />
			<rect x="24" y="26" width="58" height="20" rx="2" class="disp" />
			<text x="53" y="40" class="dtext" text-anchor="middle">14.200</text>
			<circle cx="116" cy="40" r="13" class="knob" />
			{#if item.id === 'mod'}<path d="M96 60 l10 -10 l4 4 l-10 10 z" class="tool" /><text x="98" y="77" class="note">modified</text>{/if}
			{#if item.ce}{@render ceMark(26, 48)}{/if}
		{:else if item.kind === 'handheld'}
			<rect x="62" y="22" width="36" height="52" rx="5" class="box" />
			<line x1="86" y1="22" x2="86" y2="2" class="ant" />
			<rect x="68" y="28" width="24" height="12" rx="1" class="disp" />
			{#each [0, 1, 2] as r (r)}{#each [0, 1, 2] as c (c)}<circle cx={71 + c * 9} cy={48 + r * 7} r="2" class="key" />{/each}{/each}
			{#if item.ce}{@render ceMark(104, 50)}{/if}
		{:else if item.kind === 'kit'}
			<path d="M18 30 h124 v40 h-124 z" class="bag" />
			<rect x="34" y="14" width="92" height="40" rx="2" class="pcb" />
			{#each [46, 62, 78, 94, 110] as x (x)}<rect x={x} y="24" width="8" height="5" class="part" /><circle cx={x + 4} cy="40" r="3" class="part" />{/each}
			<text x="80" y="66" class="note" text-anchor="middle">kit: you solder it</text>
		{:else if item.kind === 'homebrew'}
			<rect x="20" y="22" width="120" height="44" rx="3" class="box raw" />
			{#each [44, 80, 116] as x (x)}<circle cx={x} cy="44" r="8" class="knob" />{/each}
			<text x="80" y="76" class="note" text-anchor="middle">home-built</text>
		{:else}
			<rect x="20" y="26" width="120" height="40" rx="3" class="box raw" />
			{#each [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130] as x (x)}<line x1={x} y1="16" x2={x} y2="26" class="fin" />{/each}
			<rect x="34" y="36" width="34" height="18" rx="2" class="disp" />
			<text x="51" y="49" class="dtext" text-anchor="middle">2 m</text>
			<text x="104" y="76" class="note" text-anchor="middle">home-built amplifier</text>
		{/if}
		{#if !item.ce}<text x="156" y="12" class="noce" text-anchor="end">no CE mark</text>{/if}
	</svg>
{/snippet}

<div class="cs">
	<div class="top">
		<span class="chip ie"><span><Terms text="EU" /> rules</span></span>
		<span class="small muted">Part 1: {phase1 ? '✓' : '○'} sort the gear · Part 2: {phase2 ? '✓' : '○'} the three promises</span>
	</div>

	<p class="small">Who vouches that each item is safe and clean? <b>🏭 The maker</b>, with a <Terms text="CE" /> mark, or <b>🧑‍🔧 you</b>, the licensed amateur?</p>
	<div class="cards">
		{#each ITEMS as it (it.id)}
			{const v = $derived(checked1 && sorted[it.id] ? sorted[it.id] === it.who : null)}
			<div class={['card', 'item', v === true && 'good', v === false && 'bad']}>
				{@render drawing(it)}
				<p class="name"><Terms text={it.name} /></p>
				<div class="row" style="--gap: 0.3rem">
					<button type="button" class={['opt', sorted[it.id] === 'maker' && 'on']} aria-pressed={sorted[it.id] === 'maker'} onclick={() => sortTo(it, 'maker')}
						>🏭 Maker vouches (<Terms text="CE" interactive={false} />)</button
					>
					<button type="button" class={['opt', sorted[it.id] === 'me' && 'on']} aria-pressed={sorted[it.id] === 'me'} onclick={() => sortTo(it, 'me')}>🧑‍🔧 I vouch</button>
				</div>
				{#if v !== null}<p class="why tiny">{v ? '✓' : '✗ Not quite.'} <Terms text={v ? it.why : 'Think: who built it or changed it last?'} /></p>{/if}
			</div>
		{/each}
	</div>
	<div class="row" style="--gap: 0.5rem; align-items: center">
		<button type="button" class="btn small primary" disabled={!allSorted} onclick={() => (checked1 = true)}>Check the sorting</button>
		<span class="small" aria-live="polite">
			{#if !allSorted}<span class="muted">{ITEMS.filter((i) => sorted[i.id]).length}/{ITEMS.length} sorted</span>
			{:else if phase1}<span class="good">✓ All sorted.</span>
			{:else if checked1}<span class="bad">{ITEMS.filter((i) => sorted[i.id] !== i.who).length} to fix.</span>{/if}
		</span>
	</div>

	<h4>Part 2 · What does the <Terms text="CE" /> mark promise? Pick three.</h4>
	<div class="promises">
		{#each PROMISES as p (p.text)}
			{const on = $derived(chosen.includes(p.text))}
			{const v = $derived(checked2 && on ? p.right : null)}
			<button type="button" class={['prom', on && 'on', v === true && 'good', v === false && 'bad']} aria-pressed={on} onclick={() => togglePromise(p)}>
				<span class="box2" aria-hidden="true">{on ? '☑' : '☐'}</span>
				<span><Terms text={p.text} interactive={false} /></span>
			</button>
		{/each}
	</div>
	<div class="row" style="--gap: 0.5rem; align-items: center">
		<button type="button" class="btn small primary" disabled={chosen.length !== 3}
			onclick={() => {
				checked2 = true;
				full = false;
			}}>Check the promises</button
		>
		<span class="small" aria-live="polite">
			{#if full}<span class="bad">Three are already picked: untick one before you pick another.</span>
			{:else if chosen.length !== 3}<span class="muted">{chosen.length}/3 picked</span>
			{:else if phase2}<span class="good">✓ Safety, <Terms text="EMC" />, and clean use of the spectrum.</span>
			{:else if checked2}<span class="bad">Not quite: the <Terms text="CE" /> mark makes no promise about bands, licences or perfect immunity.</span>{/if}
		</span>
	</div>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		margin-bottom: 0.4rem;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.6rem;
		margin: 0.5rem 0 0.7rem;
	}
	.item {
		padding: 0.5rem;
		box-shadow: none;
		border: 1px solid var(--line);
	}
	.item.good {
		background: var(--ok-soft);
	}
	.item.bad {
		background: var(--bad-soft);
	}
	.name {
		font-size: 0.88rem;
		font-weight: 600;
		margin: 0.35rem 0;
	}
	.why {
		margin: 0.35rem 0 0;
	}
	svg {
		width: 100%;
		display: block;
		border-radius: 6px;
	}
	.bg {
		fill: var(--surface-2);
	}
	.box {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.box.raw {
		fill: var(--surface);
		stroke-dasharray: 4 2;
	}
	.disp {
		fill: var(--night);
	}
	.dtext {
		font: 700 10px var(--font-mono);
		fill: var(--glow);
	}
	.knob,
	.key {
		fill: var(--ink-2);
	}
	.ant,
	.fin {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.bag {
		fill: var(--series-soft);
		stroke: var(--series);
	}
	.pcb {
		fill: var(--series-3);
		opacity: 0.85;
	}
	.part {
		fill: var(--ink);
	}
	.tool {
		fill: var(--series-2);
	}
	.note {
		font: 600 9px var(--font-sans);
		fill: var(--ink-2);
	}
	.noce {
		font: 700 9px var(--font-sans);
		fill: var(--bad);
	}
	.ce path,
	.ce line {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2.6;
	}
	.opt {
		font: 600 0.78rem var(--font-sans);
		padding: 0.25rem 0.5rem;
		border-radius: 6px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.opt.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	h4 {
		margin: 1.1rem 0 0.5rem;
		font-size: 0.95rem;
	}
	.promises {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
		margin-bottom: 0.6rem;
	}
	.prom {
		display: flex;
		gap: 0.5rem;
		align-items: flex-start;
		text-align: left;
		font: inherit;
		font-size: 0.9rem;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.6rem;
		cursor: pointer;
	}
	.prom.on {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.prom.good {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.prom.bad {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.box2 {
		font-size: 1rem;
		line-height: 1.2;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
		font-weight: 600;
	}
	.prom.good,
	.prom.bad,
	.item.good,
	.item.bad {
		color: var(--ink);
		font-weight: inherit;
	}
	@media (max-width: 640px) {
		.promises {
			grid-template-columns: 1fr;
		}
	}
</style>
