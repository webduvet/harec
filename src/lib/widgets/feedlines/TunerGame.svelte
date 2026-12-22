<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import {
		autoTune,
		gammaOfSwr,
		keptFraction,
		knobPf,
		knobUh,
		lineInput,
		lineLossDb,
		swrAtInput,
		swrZ,
		tNetworkInput,
		tNetworkSwr,
		totalLossDb,
		TUNER_BANDS,
		TUNER_COAX_M,
		type Knobs
	} from '#lib/waves/feedlines-line';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	const GOOD = 1.5;

	let bandId = $state('14');
	let loc = $state<'shack' | 'antenna'>('shack');
	let knobs = $state<Knobs>({ c1: 50, l: 50, c2: 50 });
	let remote = $state<Knobs>({ c1: 50, l: 50, c2: 50 });
	let tuning = $state(false);
	let clicks = $state(0);

	const band = $derived(TUNER_BANDS.find((b) => b.id === bandId)!);
	const matchedDb = $derived(lineLossDb(band.lossPer100, TUNER_COAX_M));
	const view = $derived.by(() => {
		if (loc === 'shack') {
			const zAtu = lineInput(band.z, TUNER_COAX_M, band.f, 0.66);
			return { tx: tNetworkSwr(zAtu, band.f, knobs), coax: swrZ(band.z) };
		}
		// the transmitter is at the far end of the coax from the ATU, so it sees what a meter in the shack would read
		const coax = swrZ(tNetworkInput(band.z, band.f, remote));
		return { tx: swrAtInput(lineLossDb(band.lossPer100, TUNER_COAX_M), coax), coax };
	});
	const happy = $derived(view.tx <= GOOD);
	/** the coax loss hides part of the reflection, so the shack end of the coax reads a lower SWR than the antenna end */
	const coaxShackEnd = $derived(swrAtInput(matchedDb, view.coax));
	const antennaW = $derived(100 * keptFraction(totalLossDb(matchedDb, view.coax)));
	const fmtSwr = (s: number) => (!Number.isFinite(s) || s > 50 ? 'over 50' : s.toFixed(1));

	// what each location delivers when tuned, for the comparison at the end
	const shackW = $derived(100 * keptFraction(totalLossDb(matchedDb, swrZ(band.z))));
	const atAntW = $derived(100 * keptFraction(matchedDb));

	// ── the remote tuner: sweeps each part in turn, relays clicking ──
	let timer: ReturnType<typeof setInterval> | undefined;
	function tune() {
		if (tuning) return;
		const { steps } = autoTune(band.z, band.f, remote);
		tuning = true;
		let i = 0;
		timer = setInterval(() => {
			remote = steps[i];
			clicks++;
			i++;
			if (i >= steps.length) {
				clearInterval(timer);
				tuning = false;
			}
		}, 110);
	}
	onDestroy(() => clearInterval(timer));

	// ── missions ──
	const ANSWERS = [
		{ id: 'same', text: 'Nothing: its SWR is the same as before, because the antenna is still mismatched', ok: true },
		{ id: 'one', text: 'It brought the SWR on the coax down to 1:1 as well', ok: false },
		{ id: 'loss', text: 'It made the coax lossless', ok: false }
	];
	let answer = $state<string | null>(null);
	/** after a wrong answer the buttons wait until the student has looked again (moved a knob, or changed the band) */
	let locked = $state(false);
	function pickAnswer(id: string) {
		// once answered correctly, every button keeps answering
		if (locked && !achieved.why) return;
		answer = id;
		locked = !achieved.why && !ANSWERS.find((a) => a.id === id)?.ok;
	}
	$effect(() => {
		void [knobs.c1, knobs.l, knobs.c2, bandId];
		untrack(() => (locked = false));
	});
	const MISSIONS = [
		{ id: 'tune14', text: 'With the ATU in the shack, tune 14.2 MHz until the transmitter sees an SWR of 1.5 or better.' },
		{ id: 'why', text: 'Answer the question that appears: what did the ATU in the shack do to the coax up to the antenna?' },
		{ id: 'remote', text: 'Move the ATU up to the antenna and press Tune. Watch the coax and the power that arrives.' },
		{ id: 'tune28', text: 'Back in the shack, tune 28.5 MHz too. (Different band, different settings.)' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (happy && !tuning) {
			if (loc === 'shack' && bandId === '14') achieved.tune14 = true;
			if (loc === 'shack' && bandId === '28') achieved.tune28 = true;
			if (loc === 'antenna' && bandId === '14') achieved.remote = true;
		}
		if (answer && ANSWERS.find((a) => a.id === answer)?.ok) achieved.why = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	// ── drawing ──
	const meterAngle = $derived(-60 + 120 * Math.min(1, gammaOfSwr(Math.min(view.tx, 1e6))));
	const MARKS = [1, 1.5, 2, 3, 5].map((s) => ({ s, a: -60 + 120 * gammaOfSwr(s) }));
	const pol = (a: number, r: number, cx = 140, cy = 104) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
	const atuX = $derived(loc === 'shack' ? 214 : 446);
	const coax = $derived(loc === 'shack' ? { x0: 314, x1: 520 } : { x0: 214, x1: 446 });
	const ripple = $derived.by(() => {
		const amp = Math.min(6, (view.coax - 1) * 2);
		if (amp < 0.6) return '';
		let d = '';
		for (let x = coax.x0; x <= coax.x1; x += 2) d += `${d ? 'L' : 'M'}${x} ${(134 + amp * Math.sin((x - coax.x0) / 9)).toFixed(1)}`;
		return d;
	});
	const PARTS: { key: keyof Knobs; label: string; unit: string; value: (k: number) => number }[] = [
		{ key: 'c1', label: 'C1, transmitter side', unit: 'pF', value: knobPf },
		{ key: 'l', label: 'L, coil', unit: 'µH', value: knobUh },
		{ key: 'c2', label: 'C2, antenna side', unit: 'pF', value: knobPf }
	];
	const fmtPart = (v: number) => (v >= 100 ? Math.round(v).toString() : v >= 10 ? v.toFixed(0) : v.toFixed(1));
	const bump = (key: keyof Knobs, d: number) => (knobs = { ...knobs, [key]: Math.max(0, Math.min(100, knobs[key] + d)) });
	const shown = $derived(loc === 'shack' ? knobs : remote);
</script>

<div class="tg">
	<div class="row top" style="--gap: 0.8rem">
		<div class="grp">
			<span class="tiny muted">Band</span>
			<div class="seg" role="group" aria-label="Band">
				{#each TUNER_BANDS as b (b.id)}
					<button class={{ on: bandId === b.id }} disabled={tuning} onclick={() => (bandId = b.id)}>{b.f} MHz</button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="tiny muted">Where is the <Abbr t="ATU" />?</span>
			<div class="seg" role="group" aria-label="Where the ATU is">
				<button class={{ on: loc === 'shack' }} disabled={tuning} onclick={() => (loc = 'shack')}>In the shack</button>
				<button class={{ on: loc === 'antenna' }} disabled={tuning} onclick={() => (loc = 'antenna')}>At the antenna</button>
			</div>
		</div>
	</div>

	{#snippet scene()}
		<g>
			<!-- transmitter -->
			<rect x="6" y="70" width="64" height="40" rx="6" class="box" />
			<text x="38" y="94" text-anchor="middle" class="boxt">Transmitter</text>
			<line x1="70" y1="90" x2="86" y2="90" class="wire" />
			<!-- SWR meter -->
			<rect x="86" y="36" width="108" height="84" rx="8" class="meterbox" />
			<path d="M{pol(-60, 52).join(' ')} A52 52 0 0 1 {pol(60, 52).join(' ')}" class="arc" />
			<path d="M{pol(gammaOfSwr(1.5) * 120 - 60, 52).join(' ')} A52 52 0 0 1 {pol(60, 52).join(' ')}" class="arc hot" />
			{#each MARKS as m (m.s)}
				<line x1={pol(m.a, 47)[0]} y1={pol(m.a, 47)[1]} x2={pol(m.a, 55)[0]} y2={pol(m.a, 55)[1]} class="mk" />
				<text x={pol(m.a, 63)[0]} y={pol(m.a, 63)[1] + 3} text-anchor="middle" class="mkt">{m.s}</text>
			{/each}
			<text x={pol(60, 63)[0]} y={pol(60, 63)[1] + 3} text-anchor="middle" class="mkt">∞</text>
			<line x1="140" y1="104" x2={pol(meterAngle, 50)[0]} y2={pol(meterAngle, 50)[1]} class="needle" />
			<circle cx="140" cy="104" r="3.5" class="hub" />
			<text x="140" y="116" text-anchor="middle" class="mkt">SWR</text>
			<line x1="194" y1="90" x2="214" y2="90" class="wire" />
			<!-- coax -->
			<rect x={coax.x0} y="128" width={coax.x1 - coax.x0} height="12" rx="6" class={['coax', view.coax > GOOD && 'sw']} />
			{#if ripple}<path d={ripple} class="ripple" />{/if}
			<text x={(coax.x0 + coax.x1) / 2} y="160" text-anchor="middle" class={['lbl', view.coax > GOOD && 'warm']}>SWR on the coax: {fmtSwr(view.coax)}</text>
			<text x={(coax.x0 + coax.x1) / 2} y="176" text-anchor="middle" class="tiny-t">(at the antenna end) · {TUNER_COAX_M} m of RG-58</text>
			{#if loc === 'shack'}
				<line x1="314" y1="90" x2="314" y2="128" class="wire" />
				<line x1="520" y1="134" x2="560" y2="134" class="wire" />
			{:else}
				<line x1="214" y1="90" x2="214" y2="128" class="wire" />
				<line x1="446" y1="128" x2="446" y2="90" class="wire" />
				<line x1="546" y1="90" x2="560" y2="90" class="wire" />
			{/if}
			<!-- ATU: a high-pass T, adjustable parts drawn with an arrow through them -->
			<g transform="translate({atuX} 52)">
				<rect x="0" y="0" width="100" height="74" rx="8" class={['atu', tuning && 'busy']} />
				<text x="50" y="13" text-anchor="middle" class="boxt">{loc === 'antenna' ? (narrow.on ? 'Auto ATU' : 'ATU (automatic)') : 'ATU'}</text>
				<line x1="0" y1="38" x2="24" y2="38" class="sch" />
				<line x1="24" y1="30" x2="24" y2="46" class="sch" /><line x1="30" y1="30" x2="30" y2="46" class="sch" />
				<line x1="30" y1="38" x2="70" y2="38" class="sch" />
				<line x1="70" y1="30" x2="70" y2="46" class="sch" /><line x1="76" y1="30" x2="76" y2="46" class="sch" />
				<line x1="76" y1="38" x2="100" y2="38" class="sch" />
				<line x1="50" y1="38" x2="50" y2="44" class="sch" />
				<path d="M50 44 a3.5 3.5 0 0 1 0 7 a3.5 3.5 0 0 1 0 7 a3.5 3.5 0 0 1 0 7" class="sch" />
				<line x1="50" y1="65" x2="50" y2="68" class="sch" /><line x1="43" y1="68" x2="57" y2="68" class="sch" />
				<path d="M18 50 L36 26 M32 27 L36 26 L36 30" class="adj" />
				<path d="M64 50 L82 26 M78 27 L82 26 L82 30" class="adj" />
				<path d="M42 66 L60 44 M56 45 L60 44 L60 48" class="adj" />
				<text x="27" y="58" text-anchor="middle" class="tiny-t">C1</text>
				<text x="73" y="58" text-anchor="middle" class="tiny-t">C2</text>
				<text x="58" y="69" class="tiny-t">L</text>
			</g>
			<!-- antenna -->
			<line x1="560" y1="150" x2="560" y2="22" class="mast" />
			<line x1="516" y1="20" x2="594" y2="20" class="ant" />
			<text x="594" y="12" text-anchor="end" class="tiny-t">multiband wire antenna</text>
		</g>
	{/snippet}
	{#if narrow.on}
		<!-- phones: the meter and the station as two drawings, each big enough to read -->
		<svg viewBox="2 28 208 96" class="meter-only" role="img" aria-label="SWR meter at the transmitter: SWR {fmtSwr(view.tx)}.">
			{@render scene()}
		</svg>
		<svg viewBox="198 0 402 190" class="station" role="img" aria-label="ATU {loc === 'shack' ? 'in the shack' : 'at the antenna'}. The transmitter sees SWR {fmtSwr(view.tx)}. SWR on the coax {fmtSwr(view.coax)} at the antenna end.">
			{@render scene()}
		</svg>
	{:else}
		<svg viewBox="0 0 600 190" role="img" aria-label="ATU {loc === 'shack' ? 'in the shack' : 'at the antenna'}. The transmitter sees SWR {fmtSwr(view.tx)}. SWR on the coax {fmtSwr(view.coax)} at the antenna end.">
			{@render scene()}
		</svg>
	{/if}
	<p class="small readout" aria-live="polite">
		<span><Abbr t="SWR" /> the transmitter sees: <b class={['mono', happy ? 'ok' : 'bad']}>{fmtSwr(view.tx)}</b></span>
		<span>
			SWR on the coax: <b class="mono">{fmtSwr(view.coax)}</b> at the antenna end{#if view.coax > 1.05}, <b class="mono">{fmtSwr(coaxShackEnd)}</b>
				at the shack end (the coax loss hides some of it){/if}
		</span>
		<span>
			{#if happy}Reaches the antenna: <b class="mono">{Math.round(antennaW)} W</b> of 100 W{:else}The transmitter turns its power down: it wants 1.5 or better{/if}
		</span>
	</p>

	{#if loc === 'shack'}
		<div class="knobs">
			{#each PARTS as p (p.key)}
				<div class="knob">
					<span class="small">{p.label}: <b class="mono">{fmtPart(p.value(knobs[p.key]))} {p.unit}</b></span>
					<div class="row" style="--gap: 0.3rem">
						<button class="btn small ghost" onclick={() => bump(p.key, -1)} disabled={knobs[p.key] <= 0} aria-label="{p.label}: a little less">−</button>
						<input type="range" min="0" max="100" step="1" bind:value={knobs[p.key]} aria-label={p.label} />
						<button class="btn small ghost" onclick={() => bump(p.key, 1)} disabled={knobs[p.key] >= 100} aria-label="{p.label}: a little more">+</button>
					</div>
				</div>
			{/each}
		</div>
		<p class="tiny muted">Tip: move one knob slowly and stop where the needle dips lowest, then the next one. Go round two or three times.</p>
	{:else}
		<div class="row remote" style="--gap: 0.6rem">
			<button class="btn primary small" onclick={tune} disabled={tuning}>{tuning ? 'Tuning…' : 'Tune'}</button>
			<span class="small muted">
				Up the mast you can’t reach the knobs, so a remote ATU tunes itself: relays click through the coils and capacitors.
				{#if clicks}<span class="mono">click ×{clicks}</span>{/if}
			</span>
		</div>
		<p class="tiny muted mono">
			C1 {fmtPart(knobPf(shown.c1))} pF · L {fmtPart(knobUh(shown.l))} µH · C2 {fmtPart(knobPf(shown.c2))} pF
		</p>
	{/if}

	{#if achieved.tune14 && loc === 'shack'}
		<div class="q">
			<p class="small"><b>Question:</b> when you tuned the <Abbr t="ATU" /> in the shack, what did it do to the coax that runs up to the antenna?</p>
			<div class="answers">
				{#each ANSWERS as a (a.id)}
					<button
						class={['btn', 'small', answer === a.id ? (a.ok ? 'ok' : 'primary') : 'ghost']}
						disabled={!achieved.why && locked && answer !== a.id}
						onclick={() => pickAnswer(a.id)}><span><AbbrText text={a.text} interactive={false} /></span></button
					>
				{/each}
			</div>
			{#if answer}
				<p class={['tiny', ANSWERS.find((a) => a.id === answer)?.ok ? 'ok-t' : 'bad-t']} aria-live="polite">
					{#if ANSWERS.find((a) => a.id === answer)?.ok}
						Right. The <Abbr t="ATU" /> sits between the transmitter and the coax. It changes what the transmitter sees, but the coax still ends in the same
						mismatched antenna, so its standing waves and their extra loss are still there.
					{:else}
						Not that one. Move one of the knobs and watch the label under the coax while the needle swings, then answer again.
					{/if}
				</p>
			{/if}
		</div>
	{:else if achieved.tune14 && !achieved.why}
		<p class="tiny muted">A question about the ATU in the shack is waiting: move the ATU back to the shack to answer it.</p>
	{/if}
	{#if achieved.tune14 && achieved.remote}
		<p class="small aha">
			On {band.f} MHz, with the ATU in the shack about <b>{Math.round(shackW)} W</b> reaches the antenna. With the ATU at the antenna the coax is
			matched, and about <b>{Math.round(atAntW)} W</b> arrives.
		</p>
	{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
	<p class="tiny muted">
		Simplified model: the <Abbr t="ATU" />’s own parts have no loss, the ATU in the shack is worked out as if the coax had no loss, and the transmitter
		makes 100 W once it sees 1.5 or better.
	</p>
</div>

<style>
	.top {
		align-items: flex-end;
	}
	.grp {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-weight: 700;
		font-size: 0.88rem;
		padding: 0.3rem 0.75rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		margin: 0.7rem 0 0.3rem;
	}
	.box,
	.meterbox {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.boxt {
		font: 600 10px var(--font-sans);
		fill: var(--ink-2);
	}
	.wire {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.arc {
		fill: none;
		stroke: var(--ok);
		stroke-width: 5;
	}
	.arc.hot {
		stroke: var(--bad);
	}
	.mk {
		stroke: var(--ink-2);
		stroke-width: 1.2;
	}
	.mkt {
		font: 600 8.5px var(--font-mono);
		fill: var(--muted);
	}
	.needle {
		stroke: var(--ink);
		stroke-width: 2.2;
		transition:
			x2 0.25s,
			y2 0.25s;
	}
	.hub {
		fill: var(--ink);
	}
	.coax {
		fill: var(--ink-2);
	}
	.coax.sw {
		fill: var(--series-2);
	}
	.ripple {
		fill: none;
		stroke: var(--surface);
		stroke-width: 1.5;
		stroke-opacity: 0.8;
	}
	.lbl {
		font: 700 11px var(--font-sans);
		fill: var(--ink);
	}
	.lbl.warm {
		fill: var(--series-2);
	}
	.tiny-t {
		font: 600 9px var(--font-sans);
		fill: var(--muted);
	}
	.atu {
		fill: var(--surface);
		stroke: var(--accent);
		stroke-width: 2;
	}
	.atu.busy {
		stroke-dasharray: 5 3;
	}
	.sch {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.6;
	}
	.adj {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.3;
	}
	.mast {
		stroke: var(--muted);
		stroke-width: 3;
	}
	.ant {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.readout {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1.4rem;
		background: var(--surface-2);
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.readout .ok {
		color: var(--ok);
	}
	.readout .bad {
		color: var(--bad);
	}
	.knobs {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem 1rem;
		margin-top: 0.4rem;
	}
	.knob {
		display: flex;
		flex-direction: column;
	}
	.knob input {
		flex: 1;
		width: auto;
	}
	.knob .row {
		flex-wrap: nowrap;
	}
	.remote {
		margin-top: 0.4rem;
		flex-wrap: nowrap;
	}
	.q {
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
		margin-top: 0.7rem;
	}
	.q p {
		margin: 0 0 0.4rem;
	}
	.answers {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.3rem;
	}
	.answers .btn {
		white-space: normal;
		text-align: left;
	}
	.ok-t {
		color: var(--ok);
		margin-top: 0.4rem !important;
	}
	.bad-t {
		color: var(--bad);
		margin-top: 0.4rem !important;
	}
	.aha {
		background: var(--ok-soft);
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0;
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
	/* phones: the station drawing is shown at about 0.7 of its size, so its text is bigger */
	svg.station .lbl {
		font-size: 17px;
	}
	svg.station .tiny-t {
		font-size: 14px;
	}
	svg.station .boxt {
		font-size: 14.5px;
	}
	svg.meter-only {
		margin-bottom: 0;
	}
	@media (max-width: 640px) {
		.knobs {
			grid-template-columns: 1fr;
		}
		.remote {
			flex-wrap: wrap;
		}
	}
</style>
