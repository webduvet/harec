<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { BAND_STATUS } from '#lib/content/data/regulations';

	const w = useWidget();
	const uid = $props.id();

	// ── mission 1: which bands are secondary? ───────────────────────────
	let marked = $state<Record<string, boolean>>({});
	let checked = $state(false);
	const spotted = $derived(checked && BAND_STATUS.every((b) => !!marked[b.mhz] === b.secondary));
	// after a wrong check, say only how many marks are off, never which: the statuses stay hidden until it is all right
	const falseMarks = $derived(BAND_STATUS.filter((b) => marked[b.mhz] && !b.secondary).length);
	const missed = $derived(BAND_STATUS.filter((b) => !marked[b.mhz] && b.secondary).length);
	const notYet = $derived.by(() => {
		const parts: string[] = [];
		if (falseMarks) parts.push(`${falseMarks} of your marked bands ${falseMarks > 1 ? 'are' : 'is'} primary`);
		if (missed) parts.push(`${missed} secondary band${missed > 1 ? 's are' : ' is'} still unmarked`);
		return `Not yet: ${parts.join(', and ')}. Change your marks and check again.`;
	});
	function toggle(mhz: string) {
		if (spotted) return;
		marked[mhz] = !marked[mhz];
		checked = false;
	}

	// ── mission 2: who gives way? ───────────────────────────────────────
	type Kind = 'primary' | 'other2' | 'you';
	interface Blk {
		from: number;
		to: number;
		label: string;
		kind: Kind;
		/** secondary status: drawn dashed, like the secondary bands above */
		sec?: boolean;
	}
	interface Scene {
		text: string;
		lo: number;
		hi: number;
		/** tick spacing in MHz, or 0 for an unlabelled axis */
		step: number;
		axis: string;
		/** a label for the band itself, one string per line */
		band?: string[];
		before: Blk[];
		after: Blk[];
		options: { text: string; ok: boolean; why: string }[];
	}
	const LINK = (to = 10.124): Blk => ({ from: 10.106, to, label: 'Fixed-service link (primary)', kind: 'primary' });
	const YOU = (f: number, label = 'You (amateur, secondary)'): Blk => ({ from: f, to: f + 0.003, label, kind: 'you', sec: true });
	const SCENES: Scene[] = [
		{
			text: 'You are in a contact on 10.121 MHz. Amateurs are secondary here; the fixed-service link beside you is primary. The link’s operator reports that your signal is spoiling it.',
			lo: 10.1,
			hi: 10.15,
			step: 0.01,
			axis: 'frequency (MHz)',
			before: [LINK(), YOU(10.12)],
			after: [LINK(), YOU(10.138)],
			options: [
				{ text: 'Ask them to move their link', ok: false, why: 'A secondary user can’t ask a primary user to move: it is the other way round.' },
				{ text: 'Turn up your power', ok: false, why: 'More power would make the interference worse. You must not interfere with a primary user at all.' },
				{ text: 'Stop, or move clear at once', ok: true, why: 'Right: a secondary user must not cause harmful interference to a primary one. You moved clear to 10.138 MHz.' },
				{ text: 'Carry on: you were there first', ok: false, why: 'Being first doesn’t count. Primary always has right of way.' }
			]
		},
		{
			text: 'Now you are on 10.138 MHz. The primary link widens its signal and starts spoiling your contact.',
			lo: 10.1,
			hi: 10.15,
			step: 0.01,
			axis: 'frequency (MHz)',
			before: [LINK(10.14), YOU(10.138)],
			after: [LINK(10.14), YOU(10.144)],
			options: [
				{ text: 'Report it to the regulator as harmful interference', ok: false, why: 'A secondary user can’t claim protection from a primary one.' },
				{ text: 'Transmit over it with more power', ok: false, why: 'That would interfere with the primary user, which you must never do.' },
				{ text: 'Ask your national society to have it stopped', ok: false, why: 'Your society can’t change the rules: the link is primary.' },
				{ text: 'Accept it and move: you can’t claim protection', ok: true, why: 'Right: secondary users must accept interference from primary ones. You moved to 10.144 MHz.' }
			]
		},
		{
			text: 'Imagine a band where amateurs are primary. A station of a secondary service starts transmitting on top of your contact and spoils it.',
			lo: 0,
			hi: 1,
			step: 0,
			axis: 'frequency (an imaginary band)',
			before: [
				{ from: 0.48, to: 0.56, label: 'Other service (secondary)', kind: 'other2', sec: true },
				{ from: 0.52, to: 0.58, label: 'You (amateur, primary)', kind: 'you' }
			],
			after: [
				{ from: 0.1, to: 0.18, label: 'Other service (secondary)', kind: 'other2', sec: true },
				{ from: 0.52, to: 0.58, label: 'You (amateur, primary)', kind: 'you' }
			],
			options: [
				{ text: 'Accept it: there is nothing you can do', ok: false, why: 'Here you are primary, so you are protected.' },
				{ text: 'Report it to your regulator: you can claim protection', ok: true, why: 'Right: a primary user can claim protection from harmful interference by secondary users. The secondary station had to move.' },
				{ text: 'Jam it until it goes away', ok: false, why: 'Deliberate interference is never allowed, whatever your status.' },
				{ text: 'Move away: primary users always give way', ok: false, why: 'It is the secondary user who gives way, and here that is the other station.' }
			]
		},
		{
			text: 'A friend says: “You’re not really allowed on 70 MHz, because amateurs are only secondary there.” Is your friend right?',
			lo: 69.9,
			hi: 70.5,
			step: 0.1,
			axis: 'frequency (MHz)',
			band: ['The 4 m band (70 MHz):', 'amateurs secondary'],
			before: [],
			after: [{ from: 70.35, to: 70.375, label: 'You, on the air', kind: 'you', sec: true }],
			options: [
				{ text: 'Yes: keep off secondary bands', ok: false, why: 'Secondary bands are part of your licence. You may use them.' },
				{ text: 'Only at night', ok: false, why: 'Secondary status has nothing to do with the time of day.' },
				{ text: 'Only after asking the primary users’ permission', ok: false, why: 'Nobody needs to give you permission: the band is in your licence. Secondary only decides who gives way.' },
				{ text: 'No: use it, but give way to primary users', ok: true, why: 'Right: secondary means “give way”, not “keep out”.' }
			]
		}
	];
	let scene = $state(0);
	let solved = $state<boolean[]>([false, false, false, false]);
	let tried = $state<number | null>(null);
	const sc = $derived(SCENES[scene]);
	const blocks = $derived(solved[scene] ? sc.after : sc.before);

	$effect(() => {
		if (spotted && solved.every(Boolean)) w.complete();
	});

	function act(i: number) {
		tried = i;
		if (sc.options[i].ok) solved[scene] = true;
	}
	function go(i: number) {
		scene = i;
		tried = null;
	}

	// strip geometry
	// a narrower drawing on phones keeps the labels readable
	const narrow = new MediaQuery('max-width: 560px', false);
	const W = $derived(narrow.current ? 340 : 600);
	const X0 = 30;
	// room on the right for half of the last frequency label
	const X1 = $derived(W - 24);
	const AXIS = 148;
	const X = $derived((f: number) => X0 + ((f - sc.lo) / (sc.hi - sc.lo)) * (X1 - X0));
	const ticks = $derived(sc.step ? Array.from({ length: Math.round((sc.hi - sc.lo) / sc.step) + 1 }, (_, i) => sc.lo + i * sc.step) : []);
	const clash = $derived.by(() => {
		const you = blocks.find((b) => b.kind === 'you');
		const other = blocks.find((b) => b.kind !== 'you');
		if (!you || !other) return null;
		const from = Math.max(you.from, other.from);
		const to = Math.min(you.to, other.to);
		return to > from ? { from, to } : null;
	});
	const fmt = (f: number) => f.toFixed(sc.step < 0.1 ? 3 : 1);
	const topOf = (b: Blk) => (b.kind === 'you' ? 86 : 70);
	const widthOf = (b: Blk) => Math.max(8, X(b.to) - X(b.from));
	const midOf = (b: Blk) => X(b.from) + widthOf(b) / 2;
	// the stretch covered by all the blocks together
	const span = $derived({ from: Math.min(...blocks.map((b) => b.from)), to: Math.max(...blocks.map((b) => b.to)) });
	// where "harmful interference" fits without being cut off (it is about 140 units wide)
	const clashLabel = $derived.by(() => {
		if (!clash) return null;
		if (X(span.to) + 150 < W) return { x: X(span.to) + 6, anchor: 'start', text: '← harmful interference' };
		// no room on the right: left of everything, or else just left of the clash, on the other station's block
		const x = X(span.from) > 150 ? X(span.from) - 6 : X(clash.from) - 8;
		return { x, anchor: 'end', text: 'harmful interference →' };
	});
</script>

<div class="rw">
	<section class="m">
		<h4><span aria-hidden="true">{spotted ? '✓' : '○'}</span> Mission 1: spot the secondary bands</h4>
		<p class="small muted">Bands in the Irish licence. Tap every band where amateurs are <b>secondary</b>, then check.</p>
		<div class="bands">
			{#each BAND_STATUS as b (b.mhz)}
				<button class={['band', marked[b.mhz] && 'on']} aria-pressed={!!marked[b.mhz]} onclick={() => toggle(b.mhz)}>
					<span class="mono f">{b.mhz} MHz</span>
					<span class="muted tiny">{b.name}</span>
					{#if spotted}
						<span class={['st', b.secondary ? 'sec' : 'pri']}>{b.secondary ? 'secondary' : 'primary'}</span>
					{:else if marked[b.mhz]}
						<span class="st mine">marked</span>
					{/if}
				</button>
			{/each}
		</div>
		<div class="row" style="--gap: 0.5rem; align-items: center">
			{#if !spotted}<button class="btn small primary" onclick={() => (checked = true)}>Check</button>{/if}
			<span class={['small', spotted ? 'good' : checked ? 'bad' : '']} aria-live="polite">
				{#if spotted}✓ Exactly right: 5, 10, 50 and 70 MHz are secondary; the rest are primary.{:else if checked}{notYet}{/if}
			</span>
		</div>
	</section>

	<section class="m">
		<h4><span aria-hidden="true">{solved.every(Boolean) ? '✓' : '○'}</span> Mission 2: who gives way?</h4>
		<div class="tabs" role="group" aria-label="Scenarios">
			{#each SCENES as _, i (i)}
				<button class={['tab', i === scene && 'cur', solved[i] && 'ok']} onclick={() => go(i)} aria-pressed={i === scene}>
					{solved[i] ? '✓' : '○'} Scenario {i + 1}
				</button>
			{/each}
		</div>
		<p class="scene">{sc.text}</p>
		<svg
			viewBox="0 0 {W} 180"
			class={[narrow.current && 'narrow']}
			role="img"
			aria-label="Band strip: {blocks.map((b) => b.label).join(', ') || 'empty band'}{clash ? '. The two signals overlap: harmful interference.' : '.'}"
		>
			<defs>
				<pattern id="{uid}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<rect width="6" height="6" fill="var(--bad)" fill-opacity="0.18" /><line x1="0" y1="0" x2="0" y2="6" stroke="var(--bad)" stroke-width="2" />
				</pattern>
			</defs>
			{#if sc.band}
				<rect x={X0} y="40" width={X1 - X0} height={AXIS - 40} class="bandbg" />
				<text x={X0 + 8} y="58" class="lbl muted-t on-band">{#each sc.band as line, i (i)}<tspan x={X0 + 8} dy={i ? 15 : 0}>{line}</tspan>{/each}</text>
			{/if}
			<!-- drawn in layers: blocks, interference hatching, leader line, then every label on top (its halo masks any line behind it) -->
			{#each blocks as b (b.kind)}
				<rect x={X(b.from)} y={topOf(b)} width={widthOf(b)} height={AXIS - topOf(b)} class={['blk', b.kind, b.sec && 'sec']} />
			{/each}
			{#if clash}
				<rect x={X(clash.from)} y="86" width={Math.max(6, X(clash.to) - X(clash.from))} height={AXIS - 86} fill="url(#{uid}-hatch)" class="hatch" />
				<!-- your outline again, on top of the hatching, so its orange edge stays visible -->
				{#each blocks.filter((b) => b.kind === 'you') as b (b.kind)}
					<rect x={X(b.from)} y="86" width={widthOf(b)} height={AXIS - 86} class={['blk', 'you', 'edge', b.sec && 'sec']} />
				{/each}
			{/if}
			{#each blocks.filter((b) => b.kind === 'you') as b (b.kind)}
				<line x1={midOf(b)} y1="30" x2={midOf(b)} y2={topOf(b)} class="leader" />
			{/each}
			{#each blocks as b (b.kind)}
				{#if b.kind === 'you'}
					<!-- your label sits up top, joined to your block by the leader line -->
					<text x={midOf(b)} y="24" text-anchor={midOf(b) > W - 130 ? 'end' : midOf(b) < 130 ? 'start' : 'middle'} class="lbl you-t">{b.label}</text>
				{:else}
					<text x={X(b.from) + 4} y={topOf(b) - 10} class="lbl knock">{b.label}</text>
				{/if}
			{/each}
			{#if clashLabel}
				<text x={clashLabel.x} y="104" text-anchor={clashLabel.anchor} class="lbl bad-t">{clashLabel.text}</text>
			{/if}
			<line x1={X0} y1={AXIS} x2={X1} y2={AXIS} class="axis" />
			{#each ticks as t (t)}
				<line x1={X(t)} y1={AXIS} x2={X(t)} y2={AXIS + 5} class="axis" />
				<text x={X(t)} y={AXIS + 18} text-anchor="middle" class="tick">{fmt(t)}</text>
			{/each}
			<text x={X1} y="178" text-anchor="end" class="tick">{sc.axis} →</text>
		</svg>
		<p class="tiny muted strip-key">Orange: you. Solid outline: primary. Dashed outline: secondary. Red hatching: harmful interference.</p>
		<div class="opts" role="group" aria-label="What do you do?">
			{#each sc.options as o, i (i)}
				<button
					class={['btn', 'small', 'opt', tried === i && (o.ok ? 'ok' : 'no'), solved[scene] && o.ok && 'ok']}
					disabled={solved[scene]}
					onclick={() => act(i)}>{o.text}</button
				>
			{/each}
		</div>
		<p class={['small', 'fb', tried !== null && (sc.options[tried].ok ? 'good' : 'bad')]} aria-live="polite">
			{#if tried !== null}{sc.options[tried].ok ? '✓' : '✗'} {sc.options[tried].why}{:else if solved[scene]}✓ Solved.{:else}Pick what you would do.{/if}
		</p>
		{#if solved[scene] && scene < SCENES.length - 1}
			<button class="btn small primary" onclick={() => go(scene + 1)}>Next scenario →</button>
		{/if}
	</section>
</div>

<style>
	.m + .m {
		margin-top: 1.1rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
	}
	h4 {
		margin: 0 0 0.3rem;
		font-size: 1rem;
	}
	.bands {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: 0.35rem;
		margin: 0.5rem 0;
	}
	.band {
		display: grid;
		grid-template-columns: auto 1fr;
		align-content: center;
		align-items: center;
		gap: 0.2rem 0.4rem;
		/* tall enough for the "marked" or status chip, so every row is the same height */
		min-height: 3.75rem;
		padding: 0.35rem 0.55rem;
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--ink);
		font: inherit;
		cursor: pointer;
		text-align: left;
	}
	.band.on {
		border-color: var(--series-2);
		border-style: dashed;
		background: var(--surface-2);
	}
	.f {
		font-weight: 700;
		font-size: 0.88rem;
	}
	.st {
		grid-row: 2;
		grid-column: 1;
		justify-self: start;
		font-size: 0.62rem;
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		border-radius: 999px;
		padding: 0.05rem 0.4rem;
	}
	.st.pri {
		background: var(--accent-soft);
		color: var(--accent-ink);
	}
	.st.sec {
		border: 1.5px dashed var(--series-2);
		color: var(--ink);
	}
	.st.mine {
		color: var(--muted);
	}
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.4rem 0;
	}
	.tab {
		font: 600 0.8rem var(--font-sans);
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		cursor: pointer;
	}
	.tab.cur {
		border-color: var(--accent);
		color: var(--ink);
		background: var(--accent-soft);
	}
	.tab.ok {
		color: var(--ok);
	}
	.scene {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.55rem 0.8rem;
		margin: 0.3rem 0 0.5rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.strip-key {
		margin: 0.25rem 0 0.5rem;
	}
	.bandbg {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-dasharray: 5 4;
	}
	.blk {
		transition:
			x 0.6s ease,
			width 0.6s ease;
	}
	.blk.primary {
		fill: var(--series-soft);
		stroke: var(--series);
		stroke-width: 2;
	}
	.blk.other2 {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.blk.you {
		fill: color-mix(in srgb, var(--series-2) 30%, transparent);
		stroke: var(--series-2);
		stroke-width: 2;
	}
	.blk.sec {
		stroke-dasharray: 5 3;
	}
	.blk.edge {
		fill: none;
		stroke-width: 2.5;
	}
	.hatch {
		opacity: 0.65;
	}
	.lbl {
		font: 600 12px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	/* a wide halo: the leader line passes behind this label without showing between its words */
	.knock {
		stroke-width: 9px;
		stroke-linejoin: round;
	}
	.leader {
		stroke: var(--series-2);
		stroke-width: 1.5;
	}
	.you-t {
		font-weight: 700;
	}
	.muted-t {
		fill: var(--muted);
	}
	.on-band {
		/* the band is drawn in --surface, so the halo matches it */
		stroke: var(--surface);
	}
	.bad-t {
		fill: var(--bad);
		font-weight: 700;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	/* the narrow drawing is scaled down a little on a phone: bigger type keeps it readable */
	.narrow .tick {
		font-size: 12px;
	}
	.opts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
		margin-top: 0.3rem;
	}
	.opt {
		text-align: left;
		justify-content: flex-start;
		white-space: normal;
	}
	.opt.ok {
		--b: var(--ok-soft);
		--bd: var(--ok);
		--c: var(--ink);
	}
	.opt.no {
		--b: var(--bad-soft);
		--bd: var(--bad);
	}
	.fb {
		margin: 0.5rem 0;
	}
	.good {
		color: var(--ok);
	}
	.bad {
		color: var(--bad);
	}
	@media (max-width: 640px) {
		.opts {
			grid-template-columns: 1fr;
		}
	}
</style>
