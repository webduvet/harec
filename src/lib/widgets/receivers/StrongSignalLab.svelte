<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { sReading, strongModel, W_DB } from '#lib/radio/receivers-maths';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const FW = 7150; // kHz: weak wanted station W
	const FA = 7170;
	const FB = 7190;
	const PH = [
		{ id: 'lo', f: 7150, sum: '2 × 7.170 − 7.190 = 7.150 MHz' },
		{ id: 'hi', f: 7210, sum: '2 × 7.190 − 7.170 = 7.210 MHz' }
	];

	let level = $state(20);
	let bOn = $state(false);
	let att = $state(0);
	let named = $state<Record<string, boolean>>({});

	const m = $derived(strongModel({ level, att, bOn }));
	const drop = $derived(W_DB - att - m.wanted);
	const wRead = $derived(sReading(m.wanted));
	/** whole decibels, with the typographic minus the lesson uses */
	// String() of a rounded −0 is '0' (toFixed would print '-0')
	const db = (v: number) => String(Math.round(v)).replace('-', '−');
	/** an S-meter tuned to W also counts the phantom that sits on top of it */
	const meterRead = $derived(sReading(m.meter));

	// the drawing is as wide as its box (1 unit = 1 px), so its text stays readable on a phone
	let cw = $state(640);
	const VW = $derived(Math.max(280, Math.min(640, Math.round(cw))));
	const narrow = $derived(VW < 520);
	const X0 = $derived(narrow ? 44 : 64);
	const X1 = $derived(VW - (narrow ? 14 : 20));
	const YT = 24;
	const YB = 236;
	const X = $derived((k: number) => X0 + ((k - 7130) / 90) * (X1 - X0));
	const Y = (db: number) => YT + ((60 - Math.max(-80, Math.min(60, db))) / 140) * (YB - YT);
	const TICKS: [number, string][] = [
		[-48, 'S1'],
		[-36, 'S3'],
		[-24, 'S5'],
		[-12, 'S7'],
		[0, 'S9'],
		[20, '+20'],
		[40, '+40'],
		[60, '+60']
	];

	function identify(id: string) {
		if (m.phantom) named[id] = true;
	}

	const MISSIONS = [
		{ id: 'block', text: 'Station B off: turn A up until your weak station W drops by at least one S-unit.', test: () => !bOn && drop >= 6 },
		{ id: 'imd', text: 'Switch B on and turn the level up until phantoms appear. Click one to see where it comes from.', test: () => named.lo || named.hi },
		{
			id: 'cure',
			text: 'Set A and B to S9 +50 dB with both on. Find the attenuator setting that kills the phantom and still leaves W readable (SNR 10 dB or more).',
			test: () => level === 50 && bOn && !m.phantom && m.snr >= 10
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const mi of MISSIONS) if (!achieved[mi.id] && mi.test()) achieved[mi.id] = true;
		if (MISSIONS.every((mi) => achieved[mi.id])) w.complete();
	});

	const verdict = $derived.by(() => {
		if (m.phantomOverWanted)
			return { kind: 'bad', text: `Intermodulation: A and B mix inside the overloaded receiver and make phantom signals. One lands right on W and drowns it.` };
		if (m.phantom && !m.overload)
			return {
				kind: 'bad',
				text: 'Phantom signals have appeared where nobody is transmitting: intermodulation from A and B mixing inside the receiver. Notice the OVERLOAD lamp is still dark: a stage is never perfectly linear, and its phantoms poke out of the noise before it is driven hard enough to trip the warning.'
			};
		if (m.phantom) return { kind: 'bad', text: 'Phantom signals have appeared where nobody is transmitting: intermodulation from A and B mixing inside the receiver.' };
		if (drop >= 1 && m.overload)
			return { kind: 'bad', text: `Blocking: A is so strong that it overdrives the first amplifier, and W has dropped ${drop.toFixed(0)} dB, although A is 20 kHz outside your filter.` };
		if (m.snr < 10) return { kind: 'warn', text: `No phantoms, but W is down in the noise (SNR ${db(m.snr)} dB). The attenuator cut your station along with everything else.` };
		return { kind: 'good', text: `W is readable: SNR ${db(m.snr)} dB.${att ? ` The ${att} dB attenuator cost W ${att} dB, but the band noise dropped with it.` : ''}` };
	});
	const label = $derived(
		`Strong stations at S9 plus ${level} decibels${bOn ? ', both on' : ', only A on'}, attenuator ${att} decibels. Wanted station on its own ${wRead.label}, signal-to-noise ratio ${m.snr.toFixed(0)} decibels.${m.overload ? ' Overload.' : ''}${m.phantom ? ` Phantom signals at 7.150 and 7.210 megahertz; the S-meter on 7.150 reads ${meterRead.label}.` : ''}`
	);
</script>

<div class="ss">
	<p class="small story">
		You’re copying a weak <AbbrText text="SSB" /> station <b>W</b> on 7.150 MHz (S3). Two strong local stations, <b>A</b> on 7.170 and
		<b>B</b> on 7.190 MHz, are well outside your 2.4 kHz filter.
	</p>
	<div class="opts">
		<label class="lev">
			<span class="small">A and B: <b class="mono">S9 +{level} dB</b></span>
			<input type="range" min="0" max="60" step="10" bind:value={level} aria-label="Level of the strong stations, decibels over S9" />
		</label>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={bOn} /> <span class="small">B transmitting too</span></label>
		<div class="seg" role="group" aria-label="Attenuator">
			<span class="small">Attenuator</span>
			{#each [0, 10, 20, 30] as a (a)}
				<button class={['btn', 'small', att === a && 'primary']} onclick={() => (att = a)} aria-pressed={att === a}>{a} dB</button>
			{/each}
		</div>
	</div>

	<div class="lampline">
		<span class={['lamp', m.overload && 'on']} aria-hidden="true"></span>
		<span class={['small', 'mono', m.overload && 'lit']}>OVERLOAD</span>
		<span class="small muted heard">
			W on its own: <b class="mono">{wRead.label}</b>{#if m.phantom}{' '}· S-meter on 7.150: <b class="mono">{meterRead.label}</b>, the phantom included{/if}{' '}·
			<AbbrText text="SNR" />{m.phantom ? ' (phantom counted as noise)' : ''}: <b class="mono">{db(m.snr)} dB</b>
		</span>
	</div>

	<div bind:clientWidth={cw}>
	<svg viewBox="0 0 {VW} 280" role="img" aria-label={label}>
		{#each TICKS as [db, t] (db)}
			<line x1={X0} y1={Y(db)} x2={X1} y2={Y(db)} class="grid" />
			<text x={X0 - 6} y={Y(db) + 4} class="tick" text-anchor="end">{t}</text>
		{/each}
		<text x={X0 - 6} y={YB} class="tick" text-anchor="end">below</text>
		<text x="8" y="14" class="tick">level at the receiver input</text>
		<rect x={X(FW) - 7} y={YT} width="14" height={YB - YT} class="win" />
		<text x={X(FW) + (narrow ? -11 : 11)} y={YT + (narrow ? 18 : 13)} class="win-t" text-anchor={narrow ? 'end' : 'start'}>your filter</text>
		<rect x={X0} y={Y(m.noise)} width={X1 - X0} height={YB - Y(m.noise)} class="noise" />
		<text x={narrow ? X0 + 4 : X1 - 4} y={Y(m.noise) + 13} class="noise-t" text-anchor={narrow ? 'start' : 'end'}>noise</text>

		<rect x={X(FW) - 3} y={Y(m.wanted)} width="6" height={YB - Y(m.wanted)} rx="1.5" class="w" />
		<text x={X(FW) - 10} y={Y(m.wanted) + 4} class="w-t" text-anchor="end">W</text>
		<rect x={X(FA) - 3} y={Y(level - att)} width="6" height={YB - Y(level - att)} rx="1.5" class="strong" />
		<text x={X(FA)} y={Y(level - att) - 6} class="strong-t" text-anchor="middle">A</text>
		<rect x={X(FB) - 3} y={Y(bOn ? level - att : -80)} width="6" height={bOn ? YB - Y(level - att) : 0} rx="1.5" class="strong" />
		<text x={X(FB)} y={bOn ? Y(level - att) - 6 : YB - 6} class={['strong-t', !bOn && 'off']} text-anchor="middle">B{bOn ? '' : ' (off)'}</text>

		{#if m.phantom}
			{#each PH as p (p.id)}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<g class="ph" onclick={() => identify(p.id)}>
					<rect x={X(p.f) - 8} y={Y(m.imd) - 22} width="16" height={YB - Y(m.imd) + 22} fill="transparent" />
					<rect x={X(p.f) - 5} y={Y(m.imd)} width="10" height={YB - Y(m.imd)} rx="1.5" class="phantom" />
					<text x={X(p.f) + (p.id === 'lo' ? 9 : 0)} y={Y(m.imd) - 6} class="ph-t" text-anchor={p.id === 'lo' ? 'start' : 'middle'}>{named[p.id] ? 'IMD' : '?'}</text>
				</g>
			{/each}
		{/if}

		<line x1={X0} y1={YB} x2={X1} y2={YB} class="axis" />
		{#each [7130, 7150, 7170, 7190, 7210] as f (f)}
			<text x={X(f)} y={YB + 15} class="tick" text-anchor="middle">{(f / 1000).toFixed(3)}</text>
		{/each}
		<text x={X1} y={YB + 30} class="tick" text-anchor="end">MHz</text>
	</svg>
	</div>
	<p class="tiny muted legend">
		<span><span class="sw w-sw"></span> W, your station</span>
		<span><span class="sw s-sw"></span> strong locals</span>
		<span><span class="sw p-sw"></span> phantoms</span>
		<span><span class="sw n-sw"></span> noise</span>
	</p>

	{#if m.phantom}
		<div class="row" style="--gap: 0.4rem">
			<span class="small">Where does it come from?</span>
			{#each PH as p (p.id)}
				<button class="btn small" onclick={() => identify(p.id)}>Phantom at {(p.f / 1000).toFixed(3)} MHz</button>
			{/each}
		</div>
	{/if}
	{#if named.lo || named.hi}
		<p class="small sums">
			{#each PH.filter((p) => named[p.id]) as p (p.id)}<span class="mono">{p.sum}</span>{/each}
			<span>Twice one strong frequency minus the other: a third-order intermodulation product (<AbbrText text="IMD" />), made inside your own receiver.</span>
		</p>
	{/if}

	<p class={['small', 'verdict', verdict.kind]} aria-live="polite"><AbbrText text={verdict.text} /></p>

	<ul class="missions">
		{#each MISSIONS as mi (mi.id)}
			<li class={{ done: achieved[mi.id] }}><span aria-hidden="true">{achieved[mi.id] ? '✓' : '○'}</span> <AbbrText text={mi.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.story {
		margin: 0 0 0.6rem;
		padding: 0.5rem 0.7rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.opts {
		display: grid;
		grid-template-columns: 1.2fr auto auto;
		gap: 0.6rem 1rem;
		align-items: end;
	}
	.lev {
		display: flex;
		flex-direction: column;
	}
	.seg {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}
	.heard {
		margin-left: 0.5rem;
		padding-left: 0.6rem;
		border-left: 1px solid var(--line-strong);
	}
	@media (max-width: 639px) {
		.heard {
			flex-basis: 100%;
			margin-left: 0;
			padding-left: 0;
			border-left: none;
		}
	}
	.lampline {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
		margin-top: 0.6rem;
	}
	.lamp {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--surface-3);
		border: 1px solid var(--line-strong);
	}
	.lamp.on {
		background: var(--bad);
		box-shadow: 0 0 10px var(--bad);
	}
	.lit {
		color: var(--bad);
		font-weight: 800;
	}
	svg {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.5rem auto 0;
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
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.win {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-width: 1;
	}
	.win-t {
		font: 700 11px var(--font-sans);
		fill: var(--accent-ink);
	}
	.noise {
		fill: var(--muted);
		opacity: 0.22;
	}
	.noise-t {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.w {
		fill: var(--series);
	}
	.w-t {
		font: 800 13px var(--font-sans);
		fill: var(--series);
	}
	.strong {
		fill: var(--series-2);
	}
	.strong-t {
		font: 800 13px var(--font-sans);
		fill: var(--series-2);
	}
	.strong-t.off {
		fill: var(--muted);
		font-weight: 600;
	}
	.ph {
		cursor: pointer;
	}
	.phantom {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.ph-t {
		font: 800 13px var(--font-sans);
		fill: var(--bad);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3rem 0.9rem;
		margin: 0.35rem 0;
	}
	.sw {
		display: inline-block;
		width: 14px;
		height: 10px;
		vertical-align: middle;
		margin-right: 0.2rem;
		border-radius: 2px;
	}
	.w-sw {
		background: var(--series);
	}
	.s-sw {
		background: var(--series-2);
	}
	.p-sw {
		border: 2px dashed var(--bad);
	}
	.n-sw {
		background: var(--muted);
		opacity: 0.35;
	}
	.sums {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.4rem 0.7rem;
		background: var(--info-soft);
		border-radius: var(--radius-sm);
	}
	.verdict {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.verdict.good {
		background: var(--ok-soft);
	}
	.verdict.bad {
		background: var(--bad-soft);
	}
	.verdict.warn {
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
		.opts {
			grid-template-columns: 1fr;
		}
	}
</style>
