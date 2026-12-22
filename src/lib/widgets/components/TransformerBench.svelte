<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { transformer } from '#lib/circuits/components-models';
	import { plain, readNumber, si, sig } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const uid = $props.id();

	type Scn = 'lamp' | 'valve' | 'match' | 'dc';
	const SCN: Record<Scn, { label: string; vp: number; ac: boolean; load: number; source: string; loadName: string; goal: string }> = {
		lamp: { label: 'Light a 12 V lamp', vp: 230, ac: true, load: 12, source: '230 V AC mains', loadName: '12 V lamp, 12 Ω', goal: 'Step the 230 V mains down to 12 V (±0.3 V) for a 12 V lamp.' },
		valve: { label: 'Valve amplifier', vp: 230, ac: true, load: 23000, source: '230 V AC mains', loadName: 'valve amplifier, 23 kΩ', goal: 'Step 230 V up to 2300 V (±50 V) for a valve amplifier.' },
		match: {
			label: 'Match an antenna',
			vp: 70.7,
			ac: true,
			load: 450,
			source: 'transmitter (wants 50 Ω)',
			loadName: 'antenna, 450 Ω',
			goal: 'Make the 450 Ω antenna look like 50 Ω (±2 Ω) to the transmitter.'
		},
		dc: { label: 'Battery (DC)', vp: 12, ac: false, load: 12, source: '12 V battery (DC)', loadName: 'lamp, 12 Ω', goal: 'Feed it from a 12 V battery, then press “Switch on again”: what comes out once the blip has passed?' }
	};
	const ORDER: Scn[] = ['lamp', 'valve', 'match', 'dc'];

	let scn = $state<Scn>('lamp');
	let np = $state(100);
	let ns = $state(100);
	let blip = $state(false);
	/** switch-ons seen with the battery: the tab press, then at least one more by hand */
	let dcSwitches = $state(0);
	let blipTimer: ReturnType<typeof setTimeout> | undefined;

	const s = $derived(SCN[scn]);
	const x = $derived(transformer(s.vp, np, ns, s.load, s.ac));
	const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number.isFinite(v) ? v : lo)));
	type Side = 'p' | 's';
	const LIMITS: Record<Side, [number, number]> = { p: [10, 1000], s: [1, 3000] };
	/** what is being typed into a turns box; null means the box shows the turns in use */
	let draft = $state<Record<Side, string | null>>({ p: null, s: null });
	/** why the turns in use are not exactly what was typed */
	let note = $state<Record<Side, string>>({ p: '', s: '' });

	/** Set from a button or slider: the box goes back to showing the turns in use. */
	function setTurns(side: Side, v: number) {
		const n = clamp(v, ...LIMITS[side]);
		if (side === 'p') np = n;
		else ns = n;
		draft[side] = null;
		note[side] = '';
	}

	/** Enter, or leaving the box: use what was typed, or say why it can't be used. */
	function commit(side: Side) {
		const text = draft[side];
		if (text === null) return;
		const read = readNumber(text, 'turns');
		const inUse = side === 'p' ? np : ns;
		if (read.value === null) {
			note[side] = read.problem ? `Still using ${inUse} turns.` : `Type a number of turns. Still using ${inUse}.`;
			return;
		}
		setTurns(side, read.value);
		const used = side === 'p' ? np : ns;
		const [min, max] = LIMITS[side];
		if (used !== read.value) note[side] = `You typed ${plain(read.value)}. This box takes whole turns from ${min} to ${max}, so it is using ${used}.`;
	}

	function pick(k: Scn) {
		scn = k;
		if (k === 'dc') switchOn();
	}
	function switchOn() {
		if (scn === 'dc') dcSwitches++;
		blip = true;
		clearTimeout(blipTimer);
		blipTimer = setTimeout(() => (blip = false), 1200);
	}
	$effect(() => () => clearTimeout(blipTimer));

	const fmt = (v: number, unit: string) => (v === 0 ? `0 ${unit}` : si(v, unit, 3));
	/** Currents past 100 A are not a real answer from the mains or a transmitter: a fuse would blow first. */
	const TOO_MUCH = 100;
	const amps = (v: number) => (v > TOO_MUCH ? 'far too much: a fuse blows' : fmt(v, 'A'));
	const tooMuch = $derived(s.ac && (x.ip > TOO_MUCH || x.is > TOO_MUCH));
	const ratioText = $derived.by(() => {
		if (np === ns) return '1 : 1';
		return np > ns ? `${sig(np / ns, 3)} : 1` : `1 : ${sig(ns / np, 3)}`;
	});

	// ── drawing ──
	const loops = (n: number) => Math.max(2, Math.min(14, Math.round(2 + 4 * Math.log10(n))));
	const coil = (n: number) => {
		const k = loops(n);
		const out: { y: number }[] = [];
		for (let i = 0; i < k; i++) out.push({ y: 62 + ((i + 0.5) * 116) / k });
		return out;
	};
	const pLoops = $derived(coil(np));
	const sLoops = $derived(coil(ns));

	const status = $derived.by(() => {
		if (scn === 'dc')
			return {
				kind: 'warn',
				text: blip
					? 'Switch-on! The current in the primary is growing, so the field is changing: a brief blip appears on the secondary…'
					: 'Nothing. Steady DC makes a steady magnetic field, and a field that doesn’t change induces nothing. Only a blip at switch-on (press it again to see). A transformer needs AC.'
			};
		const fuse = tooMuch ? ' That would need far more current than any fuse allows: it blows.' : '';
		if (scn === 'lamp') {
			if (Math.abs(x.vs - 12) <= 0.3)
				return {
					kind: 'good',
					text: `${x.vs.toFixed(1)} V: a step-down of ${ratioText}. And the current goes the other way: ${fmt(x.is, 'A')} in the lamp, but only ${fmt(x.ip, 'A')} from the mains. (A radio would need DC, so its supply adds a rectifier next: coming up.)`
				};
			return { kind: 'info', text: `The secondary gives ${fmt(x.vs, 'V')}.${fuse} For 12 V you need ${x.vs > 12 ? 'fewer secondary turns, or more primary turns' : 'more secondary turns, or fewer primary turns'}.` };
		}
		if (scn === 'valve') {
			if (Math.abs(x.vs - 2300) <= 50)
				return { kind: 'good', text: `${fmt(x.vs, 'V')}: a step-up of ${ratioText}. The price: ${fmt(x.is, 'A')} out needs ${fmt(x.ip, 'A')} in. Volts up, amps down.` };
			return { kind: 'info', text: `The secondary gives ${fmt(x.vs, 'V')}.${fuse} For 2300 V you need ${x.vs > 2300 ? 'fewer' : 'more'} secondary turns per primary turn.` };
		}
		if (Math.abs(x.zp - 50) <= 2)
			return { kind: 'good', text: `Matched! A turns ratio of ${ratioText} gives an impedance ratio of 1 : ${sig((ns / np) ** 2, 3)}, so the 450 Ω antenna looks like ${x.zp.toFixed(1)} Ω to the transmitter.` };
		if (Math.abs(ns / np - 9) < 0.3)
			return { kind: 'bad', text: `Turns ratio 9 gives ${x.zp.toFixed(1)} Ω, not 50 Ω. Impedance follows the turns ratio squared, so a 9 : 1 change in impedance needs only √9 = 3 : 1 in turns.` };
		return {
			kind: 'info',
			text: `To the transmitter, the antenna now looks like ${fmt(x.zp, 'Ω')}. It wants 50 Ω, so you need ${x.zp > 50 ? 'more' : 'fewer'} secondary turns per primary turn.${tooMuch ? ' (So low that the transmitter would have to push an impossible current.)' : ''}`
		};
	});

	const MISSIONS = [
		{ id: 'lamp', text: 'Light the 12 V lamp: make 12 V (±0.3 V) from the mains.', test: () => scn === 'lamp' && Math.abs(x.vs - 12) <= 0.3 },
		{ id: 'valve', text: 'Step 230 V up to 2300 V (±50 V) for a valve amplifier.', test: () => scn === 'valve' && Math.abs(x.vs - 2300) <= 50 },
		{ id: 'match', text: 'Make the 450 Ω antenna look like 50 Ω (±2 Ω) to the transmitter.', test: () => scn === 'match' && Math.abs(x.zp - 50) <= 2 },
		{ id: 'dc', text: 'Try a 12 V battery, and switch it on again: what comes out once the blip has passed?', test: () => scn === 'dc' && dcSwitches >= 2 && !blip }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const aria = $derived(
		`Transformer: ${np} primary turns, ${ns} secondary turns, ratio ${ratioText}, ${x.kind}. ${s.source} in; secondary gives ${s.ac ? fmt(x.vs, 'V') : blip ? 'a brief blip' : '0 V'}.`
	);
</script>

<div class="tb">
	<div class="scn" role="group" aria-label="Job for the transformer">
		{#each ORDER as k (k)}
			<button class={['btn', 'small', scn === k && 'primary']} aria-pressed={scn === k} onclick={() => pick(k)}>
				{#if achieved[k]}<span aria-hidden="true">✓ </span>{/if}<span><AbbrText text={SCN[k].label} interactive={false} /></span>
			</button>
		{/each}
	</div>
	<p class="small goal"><b>Job:</b> <AbbrText text={s.goal} /></p>

	<div class="turns">
		{#each [{ key: 'p' as const, name: 'Primary turns', v: np, min: LIMITS.p[0], max: LIMITS.p[1] }, { key: 's' as const, name: 'Secondary turns', v: ns, min: LIMITS.s[0], max: LIMITS.s[1] }] as c (c.key)}
			<div class={['turn', c.key]}>
				<label class="small" for="{uid}-{c.key}">{c.name} N<sub>{c.key}</sub></label>
				<div class="row" style="--gap: 0.3rem">
					<button class="btn small" onclick={() => setTurns(c.key, c.v - 10)} disabled={c.v <= c.min} aria-label="{c.name}: minus 10">−10</button>
					<button class="btn small" onclick={() => setTurns(c.key, c.v - 1)} disabled={c.v <= c.min} aria-label="{c.name}: minus 1">−1</button>
					<input
						id="{uid}-{c.key}"
						class="mono num"
						type="text"
						inputmode="numeric"
						autocomplete="off"
						value={draft[c.key] ?? String(c.v)}
						oninput={(e) => {
							draft[c.key] = e.currentTarget.value;
							note[c.key] = '';
						}}
						onchange={() => commit(c.key)}
						onkeydown={(e) => e.key === 'Enter' && commit(c.key)}
						aria-label="{c.name}, {c.min} to {c.max}"
					/>
					<button class="btn small" onclick={() => setTurns(c.key, c.v + 1)} disabled={c.v >= c.max} aria-label="{c.name}: plus 1">+1</button>
					<button class="btn small" onclick={() => setTurns(c.key, c.v + 10)} disabled={c.v >= c.max} aria-label="{c.name}: plus 10">+10</button>
				</div>
				<NumberNote text={draft[c.key] ?? ''} unit="turns" />
				<span class="tiny turns-note" aria-live="polite">{note[c.key]}</span>
				<input type="range" min={c.min} max={c.max} step="1" value={c.v} oninput={(e) => setTurns(c.key, Number(e.currentTarget.value))} aria-label="{c.name} slider" />
			</div>
		{/each}
	</div>

	<svg viewBox="0 0 420 250" role="img" aria-label={aria}>
		<!-- iron core -->
		<rect x="140" y="44" width="140" height="152" rx="6" class="core" />
		<rect x="140" y="44" width="140" height="152" rx="6" class={['flux', s.ac && 'moving']} />
		<text x="210" y="20" class="flux-lbl" text-anchor="middle">{s.ac ? 'changing magnetic field' : blip ? 'field growing: changing!' : 'steady field: nothing induced'}</text>
		<!-- source -->
		<path d="M40,104 V{pLoops[0].y} H122 M40,136 V{pLoops[pLoops.length - 1].y} H122" class="wire" />
		{#if s.ac}
			<circle cx="40" cy="120" r="16" class="src" />
			<path d="M30,120 q5,-9 10,0 t10,0" class="wire" />
		{:else}
			<line x1="26" y1="114" x2="54" y2="114" class="plate" />
			<line x1="32" y1="124" x2="48" y2="124" class="plate thick" />
			<path d="M40,104 V114 M40,124 V136" class="wire" />
		{/if}
		<text x="40" y="226" class="lbl" text-anchor="middle">in</text>
		<!-- primary winding -->
		{#each pLoops as l, i (i)}
			<path d="M122,{l.y + 4} L158,{l.y - 4}" class="turn-p" />
		{/each}
		<!-- secondary winding -->
		{#each sLoops as l, i (i)}
			<path d="M262,{l.y + 4} L298,{l.y - 4}" class="turn-s" />
		{/each}
		<!-- load -->
		<path d="M298,{sLoops[0].y} H380 V92 M298,{sLoops[sLoops.length - 1].y} H380 V148" class="wire" />
		<rect x="371" y="92" width="18" height="56" rx="2" class="load" />
		<text x="380" y="226" class="lbl" text-anchor="middle">load</text>
		<text x="140" y="214" class="nlbl" text-anchor="middle">N<tspan baseline-shift="sub" font-size="72%">p</tspan> = {np}</text>
		<text x="280" y="214" class="nlbl" text-anchor="middle">N<tspan baseline-shift="sub" font-size="72%">s</tspan> = {ns}</text>
		<!-- ratio chip in the window -->
		<text x="210" y="108" class="ratio-lbl" text-anchor="middle">turns ratio</text>
		<text x="210" y="126" class="ratio" text-anchor="middle">{ratioText}</text>
		<text x="210" y="144" class={['badge', x.kind]} text-anchor="middle">{x.kind}</text>
	</svg>

	<div class="cols">
		<div class="col">
			<h4 class="small">Primary (in): <AbbrText text={s.source} /></h4>
			<p class="small mono">V<sub>p</sub> = {fmt(s.vp, 'V')}<AbbrText text={s.ac ? '' : ' DC'} /></p>
			<p class={['small', 'mono', s.ac && x.ip > TOO_MUCH && 'fuse']}>I<sub>p</sub> = {s.ac ? amps(x.ip) : 'large!'}</p>
			<p class="small mono">Z<sub>p</sub> = {s.ac ? fmt(x.zp, 'Ω') : '—'} <span class="muted">(what the source sees)</span></p>
		</div>
		<div class="col">
			<h4 class="small">Secondary (out): {s.loadName}</h4>
			<p class={['small', 'mono', blip && 'blip']}>V<sub>s</sub> = {s.ac ? fmt(x.vs, 'V') : blip ? 'blip at switch-on!' : '0 V'}</p>
			<p class={['small', 'mono', x.is > TOO_MUCH && 'fuse']}>I<sub>s</sub> = {amps(x.is)}</p>
			<p class="small mono">Z<sub>s</sub> = {fmt(s.load, 'Ω')}</p>
		</div>
	</div>
	{#if s.ac}
		<p class="small mono calc">
			{#if scn === 'match'}
				Z<sub>p</sub> = {fmt(s.load, 'Ω')} × ({np} ÷ {ns})² = {fmt(x.zp, 'Ω')}
			{:else}
				V<sub>s</sub> = {s.vp} × {ns} ÷ {np} = {fmt(x.vs, 'V')}
			{/if}
		</p>
		<p class="tiny muted">An ideal transformer. A real one loses about 5 % as heat.</p>
	{:else}
		<p class="small">
			<button class="btn small" onclick={switchOn}>Switch on again</button>
			<span class="muted"><AbbrText text="With steady DC the primary is just a coil of wire: only its resistance limits the current, so a real transformer would overheat." /></span>
		</p>
	{/if}

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.scn {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.goal {
		margin: 0.5rem 0;
	}
	.turns {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem 1.5rem;
	}
	.turn {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		padding: 0.5rem 0.6rem;
		border-radius: var(--radius-sm);
		border-left: 4px solid var(--series);
		background: var(--surface-2);
	}
	.turn.s {
		border-left-color: var(--series-2);
	}
	.num {
		width: 5.5rem;
		text-align: center;
	}
	.turns-note {
		color: var(--bad);
		font-weight: 600;
	}
	.turns-note:empty {
		display: none;
	}
	svg {
		width: 100%;
		max-width: 560px;
		display: block;
		margin: 0.75rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.core {
		fill: none;
		stroke: var(--line-strong);
		stroke-width: 24;
	}
	.flux {
		fill: none;
		stroke: var(--series-3);
		stroke-width: 2;
		stroke-dasharray: 8 6;
	}
	.flux.moving {
		animation: flux 1s linear infinite;
	}
	@keyframes flux {
		to {
			stroke-dashoffset: -28;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flux.moving {
			animation: none;
		}
	}
	.flux-lbl {
		font: 700 11px var(--font-sans);
		fill: var(--series-3);
	}
	.wire {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}
	.src {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.plate {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.plate.thick {
		stroke-width: 5;
	}
	.turn-p,
	.turn-s {
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.turn-p {
		stroke: var(--series);
	}
	.turn-s {
		stroke: var(--series-2);
	}
	.load {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.lbl {
		font: 700 11px var(--font-sans);
		fill: var(--muted);
	}
	.nlbl {
		font: 700 12px var(--font-mono);
		fill: var(--ink);
	}
	.ratio-lbl {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.ratio {
		font: 800 15px var(--font-mono);
		fill: var(--ink);
	}
	.badge {
		font: 800 11px var(--font-sans);
		fill: var(--ink-2);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.badge.step-up {
		fill: var(--series-2);
	}
	.badge.step-down {
		fill: var(--series);
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin-top: 0.6rem;
	}
	.col {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border-top: 3px solid var(--series);
	}
	.col + .col {
		border-top-color: var(--series-2);
	}
	.col h4 {
		margin: 0 0 0.3rem;
	}
	.col p {
		margin: 0.15rem 0;
	}
	.blip {
		color: var(--series-2);
		font-weight: 800;
	}
	.fuse {
		color: var(--bad);
		font-weight: 700;
	}
	.calc {
		margin: 0.5rem 0 0.1rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0.4rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.warn,
	.status.info {
		background: var(--info-soft);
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
		.turns,
		.cols {
			grid-template-columns: 1fr;
		}
		/* the drawing shrinks to ~67 % on a phone: bigger text keeps it at ~10 px on screen */
		.flux-lbl,
		.lbl {
			font-size: 15px;
		}
		.lbl {
			transform: translateY(10px);
		}
		.nlbl {
			font-size: 16px;
			transform: translateY(9px);
		}
		.ratio-lbl,
		.badge {
			font-size: 14px;
		}
		.ratio {
			font-size: 19px;
		}
	}
</style>
