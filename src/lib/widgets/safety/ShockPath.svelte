<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import { SOURCES, SKINS, BODY_OHMS, HEART_MA, ZONES, shock, zoneOf, fmtMA, type Source, type Skin } from '#lib/content/data/safety-shock';

	const w = useWidget();
	let source = $state<Source>(12);
	let skin = $state<Skin>('dry');
	let handOnMetal = $state(false);
	let feetOnFloor = $state(false);
	/** a path through the body existed at 230 V or more: the one-hand mission needs one to take away */
	let hadPathAtHV = $state(false);
	function set(change: () => void) {
		change();
		if (source >= 230 && (handOnMetal || feetOnFloor)) hadPathAtHV = true;
	}

	const s = $derived(shock(source, skin, handOnMetal, feetOnFloor));
	const ohms = $derived(BODY_OHMS[skin][source]);
	const danger = $derived(s.mA >= HEART_MA);
	const zone = $derived(zoneOf(s.mA));
	const vText = (v: number) => (v >= 1000 ? v.toLocaleString('en-GB').replace(/,/g, ' ') : String(v));
	/** short form for the small LIVE terminal */
	const vShort = (v: number) => (v >= 1000 ? `${v / 1000} kV` : `${v} V`);
	const ohmText = (r: number) => r.toLocaleString('en-GB').replace(/,/g, ' ');
	const ampText = (mA: number) => (mA >= 1000 ? `${(mA / 1000).toFixed(1)} A` : `${fmtMA(mA)} mA`);

	// vertical log meter: 0.1 mA at the bottom (y 270) to 10 A at the top (y 30), 48 px per decade
	const MY = (mA: number) => 270 - (Math.log10(Math.max(mA, 0.1)) + 1) * 48;
	/** the meter stops at 10 A: anything above pins the pointer at the top */
	const METER_MAX = 10000;
	const TICKS = [
		[0.1, '0.1 mA'],
		[1, '1 mA'],
		[10, '10 mA'],
		[50, '50 mA'],
		[100, '100 mA'],
		[1000, '1 A'],
		[10000, '10 A']
	] as const;
	const ZONE_LINES: Record<string, string[]> = {
		'not felt': ['not', 'felt'],
		'tingle to pain': ['tingle', 'to pain'],
		'can’t let go': ['can’t', 'let go'],
		'heart danger': ['heart', 'may', 'stop']
	};
	const ZONE_CLASS = ['z0', 'z1', 'z2', 'z3'];

	const MISSIONS = [
		{ id: 'low', text: 'Show that as little as 30 V can push a deadly current.', test: () => source === 30 && danger },
		{ id: 'mains', text: 'Touch 230 V mains with dry hands. Is dry skin enough to save you?', test: () => source === 230 && skin === 'dry' && s.paths.length > 0 },
		{
			id: 'onehand',
			text: 'On 230 V or more, let the current find a way through you. Then take it away with the one-hand rule: other hand behind your back, feet on the rubber mat.',
			test: () => hadPathAtHV && source >= 230 && !handOnMetal && !feetOnFloor
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const label = $derived(
		s.paths.length === 0
			? `No path back to the supply: no current flows through the body.`
			: `${ampText(s.mA)} flows through the body, ${s.paths.map((p) => p.name).join(' and ')}. ${zone ? `Effect: ${zone.label}.` : ''}`
	);
</script>

<div class="sp">
	<div class="controls">
		<fieldset>
			<legend class="small">Your left hand touches</legend>
			<div class="opts">
				{#each SOURCES as o (o.v)}
					<button class={['btn', 'small', source === o.v && 'primary']} aria-pressed={source === o.v} onclick={() => set(() => (source = o.v))}>{o.label}</button>
				{/each}
			</div>
		</fieldset>
		<fieldset>
			<legend class="small">Your skin</legend>
			<div class="opts">
				{#each SKINS as o (o.id)}
					<button class={['btn', 'small', skin === o.id && 'primary']} aria-pressed={skin === o.id} onclick={() => set(() => (skin = o.id))}>{o.label}</button>
				{/each}
			</div>
		</fieldset>
		<fieldset>
			<legend class="small">Your other hand</legend>
			<div class="opts">
				<button class={['btn', 'small', !handOnMetal && 'primary']} aria-pressed={!handOnMetal} onclick={() => set(() => (handOnMetal = false))}>Behind your back</button>
				<button class={['btn', 'small', handOnMetal && 'primary']} aria-pressed={handOnMetal} onclick={() => set(() => (handOnMetal = true))}>On an earthed metal case</button>
			</div>
		</fieldset>
		<fieldset>
			<legend class="small">Your feet</legend>
			<div class="opts">
				<button class={['btn', 'small', !feetOnFloor && 'primary']} aria-pressed={!feetOnFloor} onclick={() => set(() => (feetOnFloor = false))}>On a dry rubber mat</button>
				<button class={['btn', 'small', feetOnFloor && 'primary']} aria-pressed={feetOnFloor} onclick={() => set(() => (feetOnFloor = true))}>On a damp concrete floor</button>
			</div>
		</fieldset>
	</div>

	<div class="view">
		<svg viewBox="0 0 412 300" role="img" aria-label={label}>
			<!-- live terminal -->
			<rect x="3" y="88" width="47" height="46" rx="5" class="live" />
			<text x="26.5" y="106" class="lt" text-anchor="middle">LIVE</text>
			<text x="26.5" y="124" class="lt" text-anchor="middle">{vShort(source)}</text>

			<!-- earthed metal case -->
			{#if handOnMetal}
				<rect x="196" y="92" width="38" height="58" rx="4" class="case" />
				<text x="215" y="115" class="ct" text-anchor="middle">metal</text>
				<text x="215" y="128" class="ct" text-anchor="middle">case</text>
				<line x1="215" y1="150" x2="215" y2="166" class="earth" />
				<line x1="203" y1="166" x2="227" y2="166" class="earth" />
				<line x1="207" y1="171" x2="223" y2="171" class="earth" />
				<line x1="211" y1="176" x2="219" y2="176" class="earth" />
				<text x="215" y="190" class="ct" text-anchor="middle">earthed</text>
			{/if}

			<!-- body -->
			<circle cx="125" cy="46" r="17" class="body" />
			<rect x="100" y="70" width="50" height="100" rx="14" class="body" />
			<line x1="102" y1="80" x2="48" y2="111" class="limb" />
			{#if handOnMetal}
				<line x1="148" y1="80" x2="198" y2="111" class="limb" />
			{:else}
				<line x1="148" y1="80" x2="160" y2="128" class="limb back" />
				<text x="166" y="134" class="note">hand behind</text>
				<text x="166" y="146" class="note">your back</text>
			{/if}
			<line x1="113" y1="168" x2="108" y2="256" class="limb" />
			<line x1="137" y1="168" x2="142" y2="256" class="limb" />
			<path d="M132 108 l-7 -7 a4.2 4.2 0 0 1 7 -4.6 a4.2 4.2 0 0 1 7 4.6 z" class={['heart', danger && 'beat']} />

			<!-- floor -->
			{#if feetOnFloor}
				<rect x="60" y="258" width="140" height="12" class="floor wet" />
				<text x="130" y="286" class="note" text-anchor="middle">damp concrete: conducts to earth</text>
			{:else}
				<rect x="78" y="258" width="104" height="12" rx="3" class="floor mat" />
				<text x="130" y="286" class="note" text-anchor="middle">dry rubber mat: insulates</text>
			{/if}

			<!-- current paths -->
			{#if handOnMetal}
				<polyline points="48,111 102,82 132,101 148,82 198,111" class={['path', danger && 'hot']} />
				<text x="178" y="76" class="pl" text-anchor="middle">hand to hand</text>
			{/if}
			{#if feetOnFloor}
				<polyline points="48,111 102,82 132,101 125,168 108,256" class={['path', danger && 'hot']} />
				<polyline points="125,168 142,256" class={['path', danger && 'hot']} />
				<text x="150" y="222" class="pl">hand to feet</text>
			{/if}
			{#if danger}
				<text x="125" y="150" class="danger" text-anchor="middle">DANGER</text>
			{/if}
			{#if s.paths.length === 0}
				<text x="125" y="15" class="nopath" text-anchor="middle">no way back to the supply: no current</text>
			{/if}

			<!-- current meter -->
			{#each ZONES as z, i (z.short)}
				<rect x="290" y={MY(z.to)} width="56" height={MY(z.from) - MY(z.to)} class={['zone', ZONE_CLASS[i]]} />
				{#each ZONE_LINES[z.short] as line, j (j)}
					<text x="318" y={(MY(z.from) + MY(z.to)) / 2 - (ZONE_LINES[z.short].length - 1) * 6 + j * 12 + 4} class="zt" text-anchor="middle">{line}</text>
				{/each}
			{/each}
			<rect x="290" y={MY(10000)} width="56" height={MY(0.1) - MY(10000)} class="frame" />
			{#each TICKS as [v, t] (t)}
				<line x1="284" y1={MY(v)} x2="290" y2={MY(v)} class="tick" />
				<text x="281" y={MY(v) + 3.5} class="tk" text-anchor="end">{t}</text>
			{/each}
			<text x="318" y="20" class="tk" text-anchor="middle">current through you</text>
			<text x="318" y="290" class="tk" text-anchor="middle">(each step ×10)</text>
			{#if s.mA > 0}
				<g transform="translate(0 {MY(Math.min(s.mA, METER_MAX))})">
					<path d="M347 0 l10 -7 v14 z" class={['ptr', danger && 'hot']} />
					<text x="359" y="4" class={['pv', danger && 'hot']}>{s.mA > METER_MAX ? '>10 A' : ampText(s.mA)}</text>
				</g>
			{/if}
		</svg>
	</div>

	<div class={['readout', danger ? 'bad' : s.mA >= 10 ? 'warn' : 'good']} aria-live="polite">
		{#if s.paths.length === 0}
			<p class="small"><b>0 mA.</b> No path leads back to the supply, so no current can flow through you, whatever the voltage. That is the whole idea of the one-hand rule.</p>
		{:else}
			<p class="mono small calc">I = V ÷ R = {vText(source)} V ÷ {ohmText(ohms)} Ω = {ampText(s.paths[0].mA)} per path{#if s.paths.length === 2}; two paths: {ampText(s.mA)} in all{/if}</p>
			<p class="small"><b>{ampText(s.mA)}:</b> {zone?.label ?? 'too small to notice'}.{#if danger}{' '}<b>DANGER:</b> the current crosses your chest.{/if}</p>
		{/if}
		<p class="tiny muted">Rough, typical values: real bodies vary a lot. Thresholds are for mains <Abbr t="AC" />; <Abbr t="DC" /> needs somewhat more for the same effect. Don’t count on it.</p>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.sp {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
		gap: 0.5rem 1.25rem;
		grid-template-areas: 'controls view' 'readout readout' 'missions missions';
	}
	.controls {
		grid-area: controls;
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}
	.view {
		grid-area: view;
	}
	.readout {
		grid-area: readout;
	}
	.missions {
		grid-area: missions;
	}
	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
	}
	legend {
		font-weight: 700;
		margin-bottom: 0.2rem;
		padding: 0;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	svg {
		width: 100%;
		max-width: 480px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.live {
		fill: var(--bad-soft);
		stroke: var(--bad);
		stroke-width: 2;
	}
	.lt {
		font: 800 10.5px var(--font-mono);
		fill: var(--bad);
	}
	.case {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.ct,
	.note {
		font: 600 10px var(--font-sans);
		fill: var(--ink-2);
	}
	.earth {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.body {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.limb {
		stroke: var(--ink-2);
		stroke-width: 9;
		stroke-linecap: round;
		opacity: 0.55;
	}
	.limb.back {
		stroke-dasharray: 2 5;
		opacity: 0.4;
	}
	.heart {
		fill: var(--surface-3);
		stroke: var(--bad);
		stroke-width: 1.5;
	}
	.heart.beat {
		fill: var(--bad);
		transform-origin: 132px 103px;
		animation: beat 0.45s ease-in-out infinite alternate;
	}
	@keyframes beat {
		to {
			transform: scale(1.35);
		}
	}
	.floor.mat {
		fill: var(--ink-2);
		opacity: 0.8;
	}
	.floor.wet {
		fill: var(--info-soft);
		stroke: var(--info);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.path {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 4;
		stroke-linejoin: round;
		stroke-linecap: round;
		stroke-dasharray: 9 6;
		animation: flow 0.8s linear infinite;
	}
	.path.hot {
		stroke: var(--bad);
		stroke-width: 5;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -15;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.path,
		.heart.beat {
			animation: none;
		}
	}
	.pl {
		font: 700 10.5px var(--font-sans);
		fill: var(--series-2);
	}
	.danger {
		font: 800 10px var(--font-sans);
		fill: var(--bad);
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.nopath {
		font: 600 11px var(--font-sans);
		fill: var(--ok);
	}
	.zone.z0 {
		fill: var(--surface);
	}
	.zone.z1 {
		fill: var(--info-soft);
	}
	.zone.z2 {
		fill: var(--accent-soft);
	}
	.zone.z3 {
		fill: var(--bad-soft);
	}
	.frame {
		fill: none;
		stroke: var(--line-strong);
	}
	.zt {
		font: 600 10px var(--font-sans);
		fill: var(--ink-2);
	}
	.tick {
		stroke: var(--muted);
	}
	.tk {
		font: 500 9.5px var(--font-mono);
		fill: var(--muted);
	}
	.ptr {
		fill: var(--ink);
	}
	.ptr.hot {
		fill: var(--bad);
	}
	.pv {
		font: 800 11px var(--font-mono);
		fill: var(--ink);
	}
	.pv.hot {
		fill: var(--bad);
	}
	.readout {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin-top: 0.5rem;
	}
	.readout p {
		margin: 0 0 0.25rem;
	}
	.readout.good {
		background: var(--ok-soft);
	}
	.readout.warn {
		background: var(--accent-soft);
	}
	.readout.bad {
		background: var(--bad-soft);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.sp {
			grid-template-columns: 1fr;
			grid-template-areas: 'controls' 'view' 'readout' 'missions';
		}
	}
</style>
