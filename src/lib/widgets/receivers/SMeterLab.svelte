<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { dbOverS9, picowatts, sReading, uvAtDb, type MeterBand } from '#lib/radio/receivers-maths';
	import { plain } from '#lib/quiz/format';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	/** the receiver's own hiss, referred to the input: S1 on the VHF scale, below S0 on HF */
	const NOISE_UV = 5 / 2 ** 8;

	let band = $state<MeterBand>('hf');
	let gen = $state(-30); // generator level, dB relative to 50 µV
	let genOn = $state(true);
	let squelch = $state(0); // S-units; 0 = always open
	let covered = $state(false);
	/** the verdict of the last reveal, with the setting it was made at: changing the setting clears it */
	let revealed = $state<{ gen: number; band: MeterBand; genOn: boolean; sq: number; ok: boolean; text: string } | null>(null);
	const revealMsg = $derived(
		revealed && revealed.gen === gen && revealed.band === band && revealed.genOn === genOn && revealed.sq === squelch ? revealed : null
	);

	const uV = $derived(uvAtDb(gen, 'hf'));
	const sigUv = $derived(genOn ? uV : 0);
	const readingDb = $derived(dbOverS9(Math.sqrt(sigUv * sigUv + NOISE_UV * NOISE_UV), band));
	const reading = $derived(sReading(readingDb));
	const sqDb = $derived((squelch - 9) * 6);
	// half a dB of slack: the hiss (−48.2 dB, shown as S1) then opens a squelch set at S1, as the meter suggests
	const open = $derived(band === 'hf' || squelch === 0 || readingDb >= sqDb - 0.5);
	const noiseDb = $derived(dbOverS9(NOISE_UV, band));

	// two significant figures: 6 dB is really ×1.995 in voltage, but S-unit tables (and the lesson) use ×2, so S8 shows as 25 µV
	const fmtV = (v: number) => (v >= 1000 ? `${Number((v / 1000).toPrecision(2))} mV` : v >= 0.001 ? `${Number(v.toPrecision(2))} µV` : `${plain(v, 2)} µV`);
	const fmtP = (pw: number) => (pw >= 1e6 ? `${Number((pw / 1e6).toPrecision(2))} µW` : pw >= 1000 ? `${Number((pw / 1000).toPrecision(2))} nW` : `${plain(pw, 2)} pW`);

	// meter: S0 (−54 dB) … S9 (0) … +60 dB, over a 100° arc
	const CX = 160;
	const CY = 168;
	const R = 128;
	const frac = (db: number) => Math.max(0, Math.min(1, (db + 54) / 114));
	const ang = (db: number) => ((-50 + frac(db) * 100) * Math.PI) / 180;
	const pt = (db: number, r: number) => [CX + r * Math.sin(ang(db)), CY - r * Math.cos(ang(db))] as const;
	const arc = (a: number, b: number, r: number) => {
		const [x1, y1] = pt(a, r);
		const [x2, y2] = pt(b, r);
		return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
	};
	/** scale marks: every S-unit (odd ones numbered), then every 10 dB over S9 (+20, +40, +60 numbered) */
	const TICKS = [
		...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => ({ db: (s - 9) * 6, long: s % 2 === 1, label: s % 2 ? String(s) : '', over: false })),
		...[10, 20, 30, 40, 50, 60].map((p) => ({ db: p, long: p % 20 === 0, label: p % 20 ? '' : `+${p}`, over: true }))
	].map((t) => {
		const [x1, y1] = pt(t.db, R);
		const [x2, y2] = pt(t.db, R + (t.long ? 9 : 5));
		const [tx, ty] = pt(t.db, R + 19);
		return { ...t, x1, y1, x2, y2, tx, ty };
	});
	const sqMark = $derived(pt(sqDb, R - 2));
	const sqText = $derived(pt(sqDb, R - 22));
	const needle = $derived(pt(readingDb, R - 8));

	function nudge(k: number) {
		gen = Math.max(-74, Math.min(60, gen + k));
	}
	function cover() {
		covered = true;
		revealed = null;
	}
	function reveal() {
		covered = false;
		const ok = band === 'hf' && genOn && gen === 20;
		if (ok) achieved.covered = true;
		const text = ok
			? `✓ ${reading.label}. 20 dB is ×10 in voltage: 10 × 50 µV = 500 µV.`
			: band !== 'hf'
				? 'This mission is on the HF scale. Switch to HF, cover the meter and try again.'
				: !genOn
					? 'The generator output is off, so the meter only gets hiss. Switch it on, cover the meter and try again.'
					: `The meter reads ${reading.label} (${fmtV(uV)}), not S9 +20 dB. Hint: on HF, S9 is 50 µV, and +20 dB means ×10 in voltage. Cover it and try again.`;
		revealed = { gen, band, genOn, sq: squelch, ok, text };
	}

	/** the needle rounds to the nearest S unit, so it can show a mission’s reading a little off the exact voltage */
	const rounded = $derived.by(() => {
		if (!genOn || reading.over > 0 || (reading.s !== 9 && !(reading.s === 8 && band === 'hf'))) return null;
		const exact = (reading.s - 9) * 6 + (band === 'vhf' ? -20 : 0);
		return gen === exact ? null : { s: reading.s, uv: uvAtDb(exact, 'hf') };
	});

	const stationS = $derived(Math.round(9 + dbOverS9(uV, band) / 6));
	const MISSIONS = [
		{ id: 'hf-s9', text: 'HF: set the generator so the meter reads exactly S9.', test: () => band === 'hf' && genOn && gen === 0 },
		{ id: 'hf-s8', text: 'HF: now one S-unit lower, S8. How much did the voltage change?', test: () => band === 'hf' && genOn && gen === -6 },
		{ id: 'vhf-s9', text: 'Switch to VHF and set exactly S9 there.', test: () => band === 'vhf' && genOn && gen === -20 },
		{ id: 'covered', text: 'Covered meter: cover it, set HF to S9 +20 dB using only the voltage, then reveal.', test: () => false },
		{
			id: 'squelch',
			text: 'VHF: make the generator a weak S3 station, then set the squelch so the speaker stays muted on hiss alone but opens for the station.',
			test: () => band === 'vhf' && genOn && stationS >= 2 && stationS <= 4 && sqDb > noiseDb + 1 && open
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && !covered && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="sm">
	<div class="grid">
		<div class="meterbox">
			<svg viewBox="0 0 320 190" role="img" aria-label={covered ? 'The S-meter is covered' : `S-meter reading ${reading.label}`}>
				<rect x="4" y="4" width="312" height="182" rx="12" class="face" />
				{#if covered}
					<!-- the whole scale is hidden, not just painted over, so no number can peek out -->
					<rect x="14" y="12" width="292" height="166" rx="10" class="cover" />
					<text x="160" y="104" class="cover-t" text-anchor="middle">meter covered</text>
				{:else}
					<path d={arc(-54, 0, R)} class="scale" />
					<path d={arc(0, 60, R)} class="scale over" />
					{#each TICKS as t (t.db)}
						<line x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} class={['tk', t.over && 'over']} />
						{#if t.label}<text x={t.tx} y={t.ty + 4} class={['num', t.over && 'over']} text-anchor="middle">{t.label}</text>{/if}
					{/each}
					<text x="22" y="28" class="unit">S</text>
					<text x="298" y="28" class="unit over" text-anchor="end">dB over S9</text>
					{#if band === 'vhf' && squelch > 0}
						<circle cx={sqMark[0]} cy={sqMark[1]} r="4.5" class="sq" />
						<text x={sqText[0]} y={sqText[1] + 4} class="sq-t" text-anchor="middle">squelch</text>
					{/if}
					<line x1={CX} y1={CY} x2={needle[0]} y2={needle[1]} class="needle" />
				{/if}
				<circle cx={CX} cy={CY} r="7" class="pivot" />
			</svg>
			<p class="digital mono" aria-live="polite">{covered ? 'S ?' : reading.label}</p>
			{#if band === 'vhf'}
				<p class={['small', 'spk', open ? 'open' : 'muted']}>
					Speaker: {open ? (genOn ? 'open, you hear the station' : 'open, you hear hiss') : 'muted by the squelch'}
				</p>
			{/if}
		</div>

		<div class="ctl">
			<div class="seg" role="group" aria-label="Band and meter scale">
				<button class={['btn', 'small', band === 'hf' && 'primary']} onclick={() => (band = 'hf')} aria-pressed={band === 'hf'}><span><AbbrText text="HF (S9 = 50 µV)" interactive={false} /></span></button>
				<button class={['btn', 'small', band === 'vhf' && 'primary']} onclick={() => (band = 'vhf')} aria-pressed={band === 'vhf'}><span><AbbrText text="VHF (S9 = 5 µV)" interactive={false} /></span></button>
			</div>
			<label class="gen">
				<span class="small">Signal generator <b class="mono">{fmtV(uV)}</b></span>
				<input type="range" min="-74" max="60" step="1" bind:value={gen} aria-label="Signal generator level, in decibels relative to 50 microvolts" />
			</label>
			<div class="row" style="--gap: 0.3rem">
				<button class="btn small" onclick={() => nudge(-6)}>−6 dB</button>
				<button class="btn small" onclick={() => nudge(-1)}>−1</button>
				<button class="btn small" onclick={() => nudge(1)}>+1</button>
				<button class="btn small" onclick={() => nudge(6)}>+6 dB</button>
			</div>
			<p class="tiny muted">Power into the 50 Ω input: {fmtP(picowatts(uV))}</p>
			<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={genOn} /> <span class="small">Generator output on</span></label>
			{#if band === 'vhf'}
				<label class="gen">
					<span class="small">Squelch threshold <b class="mono">{squelch === 0 ? 'off (always open)' : `S${squelch}`}</b></span>
					<input type="range" min="0" max="9" step="1" bind:value={squelch} aria-label="Squelch threshold in S-units" />
				</label>
			{/if}
			<div class="row" style="--gap: 0.4rem">
				{#if covered}
					<button class="btn small primary" onclick={reveal}>Reveal the meter</button>
				{:else}
					<button class="btn small" onclick={cover}>Cover the meter</button>
				{/if}
			</div>
		</div>
	</div>

	<div class="note small" aria-live="polite">
		{#if revealMsg}
			<p class={revealMsg.ok ? 'good' : 'bad'}><AbbrText text={revealMsg.text} /></p>
		{:else if covered}
			<p>The meter is covered. Work out the voltage, set the generator to it, then press “Reveal the meter”.</p>
		{:else if rounded}
			<p>
				The needle rounds to the nearest S-unit, so it says S{rounded.s} at {fmtV(uV)} too. For exactly S{rounded.s} on
				<AbbrText text={band.toUpperCase()} /> you need {fmtV(rounded.uv)}.
			</p>
		{:else if band === 'hf' && genOn && gen === -6}
			<p>S8 needs {fmtV(uV)}: half of S9’s 50 µV. One S-unit is 6 dB, and 6 dB is a factor of 2 in voltage (4 in power).</p>
		{:else if band === 'vhf' && squelch > 0}
			<p>
				{#if genOn && !open && reading.over === 0 && reading.s === squelch}
					<!-- the meter rounds: a station a little under the threshold can read the same S number as the squelch -->
					The meter rounds to the nearest S-unit: your station reads {reading.label} but is still just below the S{squelch} threshold, so the speaker
					stays muted.
				{:else if genOn && !open}
					The squelch threshold (S{squelch}) is above your {reading.label} station, so the speaker stays muted and you never hear it.
				{:else if genOn && squelch < 2}
					The station opens the squelch, but at S{squelch} the hiss alone (about S1) would open it too.
				{:else if genOn}
					Your {reading.label} station is at or above the S{squelch} threshold, so it opens the squelch. The hiss alone (about S1) is below it.
				{:else if open}
					The threshold is too low: the hiss alone (about S1) opens the squelch.
				{:else}
					Generator off, and the squelch keeps the hiss muted.
				{/if}
			</p>
		{:else if !genOn}
			<p>Generator off: all that’s left is the receiver’s own hiss, {band === 'vhf' ? 'about S1 on this scale' : 'too weak to move the needle on the HF scale'}.</p>
		{:else if band === 'vhf' && gen === 0}
			<p><AbbrText text="50 µV is S9 on HF, but on the VHF scale it reads S9 +20 dB: the VHF standard puts S9 ten times lower, at 5 µV." /></p>
		{:else}
			<p class="muted">The generator is a test box that makes a signal of exactly known strength. Each S-unit is 6 dB; above S9 the meter counts dB.</p>
		{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 1rem;
		align-items: start;
	}
	.meterbox svg {
		width: 100%;
		max-width: 360px;
		display: block;
		margin: 0 auto;
	}
	.face {
		fill: var(--night);
	}
	.scale {
		fill: none;
		stroke: var(--night-ink);
		stroke-width: 2;
	}
	.meterbox {
		/* the meter face is a dark screen in both modes: lighten the red and keep it readable there */
		--over: color-mix(in srgb, var(--bad) 60%, var(--night-ink));
	}
	.scale.over,
	.tk.over {
		stroke: var(--over);
	}
	.tk {
		stroke: var(--night-ink);
		stroke-width: 2;
	}
	.num {
		font: 700 13px var(--font-mono);
		fill: var(--night-ink);
	}
	.num.over,
	.unit.over {
		fill: var(--over);
	}
	.unit {
		font: 700 12px var(--font-sans);
		fill: var(--night-ink);
	}
	.needle {
		stroke: var(--glow);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.pivot {
		fill: var(--night-2);
		stroke: var(--night-ink);
		stroke-width: 1.5;
	}
	.sq {
		fill: var(--series-3);
	}
	.sq-t {
		font: 700 10.5px var(--font-sans);
		fill: var(--series-3);
	}
	.cover {
		fill: var(--night-2);
		stroke: var(--night-ink);
		stroke-dasharray: 5 4;
	}
	.cover-t {
		font: 700 15px var(--font-sans);
		fill: var(--night-ink);
	}
	.digital {
		text-align: center;
		font-size: 1.4rem;
		font-weight: 800;
		margin: 0.3rem 0 0;
	}
	.spk {
		text-align: center;
		margin: 0.25rem 0 0;
		padding: 0.25rem 0.5rem;
		border-radius: var(--radius-sm);
	}
	.spk.open {
		background: var(--ok-soft);
	}
	.spk.muted {
		background: var(--surface-2);
	}
	.ctl {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
	}
	.seg {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.gen {
		display: flex;
		flex-direction: column;
	}
	.ctl p {
		margin: 0;
	}
	.note {
		margin-top: 0.7rem;
		padding: 0.45rem 0.75rem;
		background: var(--info-soft);
		border-radius: var(--radius-sm);
	}
	.note p {
		margin: 0;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
		font-weight: 600;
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
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
