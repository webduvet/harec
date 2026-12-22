<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { HF_CENTRES, R1_80M, ZONE_KHZ, zoneOf, mhz, type HfCentre } from '#lib/content/data/emergency';

	const w = useWidget();
	const kHz = (f: number) => Math.round(f * 1000);
	const START: Record<string, number> = { '80 m': 3700, '40 m': 7050, '20 m': 14200, '17 m': 18100, '15 m': 21200 };
	/** mission 4: stay at least this far inside the band edge, and this far from the centre (kHz) */
	const EDGE_ROOM = 3;
	const ZONE_ROOM = ZONE_KHZ + 5;

	interface Mission {
		band: string;
		text: string;
	}
	const MISSIONS: Mission[] = [
		{ band: '80 m', text: '80 m: tune to Ireland’s emergency centre of activity (within 2 kHz).' },
		{ band: '40 m', text: '40 m: the same, Ireland’s 40 m centre.' },
		{ band: '20 m', text: '20 m: and the third one to memorise.' },
		{ band: '40 m', text: 'A storm emergency is in the news. Park on 40 m for a CW chat: inside the band, and clear of the emergency zone with room to spare.' }
	];

	let band = $state('80 m');
	let tuned = $state<Record<string, number>>({ ...START });
	let mission = $state(0);
	let misses = $state(0);
	let fb = $state<{ ok: boolean; text: string } | null>(null);

	const c = $derived(HF_CENTRES.find((x) => x.band === band)!);
	const f = $derived(tuned[band]);
	const span = $derived(kHz(c.hi) - kHz(c.lo));
	const pad = $derived(Math.max(8, Math.round(span * 0.07)));
	const vlo = $derived(kHz(c.lo) - pad);
	const vhi = $derived(kHz(c.hi) + pad);
	/** zones of the three key centres appear once their mission is done; 17 m and 15 m are always shown */
	const shown = (x: HfCentre) => !x.key || MISSIONS.findIndex((m) => m.band === x.band) < mission;
	const zoneOn = $derived(shown(c));
	const r1On = $derived(band === '80 m' && mission > 0);

	// drawing: a narrower drawing on phones keeps the screen text readable
	let screenW = $state(0);
	const narrow = $derived(screenW > 0 && screenW < 520);
	const W = $derived(narrow ? 360 : 480);
	const X0 = 18;
	const X1 = $derived(W - 18);
	const X = (k: number) => X0 + ((k - vlo) / (vhi - vlo)) * (X1 - X0);
	const step = $derived(span <= 120 ? 20 : narrow && span > 250 ? 100 : 50);
	const labels = $derived.by(() => {
		const out: number[] = [];
		for (let k = Math.ceil(vlo / step) * step; k <= vhi; k += step) if (k >= kHz(c.lo) && k <= kHz(c.hi)) out.push(k);
		return out;
	});
	const minor = $derived.by(() => {
		const out: number[] = [];
		for (let k = Math.ceil(vlo / 10) * 10; k <= vhi; k += 10) out.push(k);
		return out;
	});
	const z = $derived(zoneOf(c));
	const zoneLabel = $derived(`centre ${mhz(c.f)}${c.irish ? ' (Irish)' : ''} · zone ${mhz(z.lo)}–${mhz(z.hi)}`);
	const zoneLabelX = $derived(Math.min(Math.max(X(kHz(c.f)), X0 + (narrow ? 146 : 128)), X1 - (narrow ? 146 : 128)));
	const nx = $derived(X(f));
	const needleRight = $derived(nx < W - (narrow ? 140 : 124));

	function tune(k: number) {
		tuned[band] = Math.min(vhi, Math.max(vlo, Math.round(k)));
		fb = null;
	}
	function pickBand(b: string) {
		band = b;
		fb = null;
	}
	function check() {
		if (mission >= MISSIONS.length) return;
		const m = MISSIONS[mission];
		if (band !== m.band) {
			fb = { ok: false, text: `This mission is on ${m.band}: pick the ${m.band} tab first.` };
			return;
		}
		const centre = kHz(c.f);
		const d = f - centre;
		if (mission < 3) {
			if (Math.abs(d) <= 2) {
				fb = {
					ok: true,
					text: `Spot on: ${mhz(c.f)} MHz${c.irish ? ', an Irish choice' : ''}. Emergency traffic may be anywhere from ${mhz(z.lo)} to ${mhz(z.hi)} MHz.${band === '80 m' ? ` The dotted line shows where the IARU Region 1 plan puts its own centre, ${mhz(R1_80M)} MHz. In Ireland, use ${mhz(c.f)}.` : ''}`
				};
				next();
			} else {
				misses++;
				fb = {
					ok: false,
					text:
						misses < 2
							? `Not there: you’re on ${mhz(f / 1000)} MHz. It’s one of the three centres you memorise.`
							: `Not there: you’re ${Math.abs(d)} kHz ${d > 0 ? 'above' : 'below'} it. Ireland’s ${band} centre is ${mhz(c.f)} MHz.`
				};
			}
			return;
		}
		const here = `${mhz(f / 1000)} MHz`;
		/** kHz between you and the nearer band edge (negative = outside the band) */
		const room = Math.min(f - kHz(c.lo), kHz(c.hi) - f);
		if (room < 0)
			fb = { ok: false, text: `${here} is outside the 40 m band (${mhz(c.lo)}–${mhz(c.hi)} MHz). You may not transmit there at all.` };
		else if (room < EDGE_ROOM)
			fb = {
				ok: false,
				text: `${here} is ${room === 0 ? 'right on the band edge' : `only ${room} kHz inside the band edge`}: part of your signal, or a small drift, could stray outside the band. Leave some room: at least ${EDGE_ROOM} kHz inside.`
			};
		else if (Math.abs(d) <= ZONE_KHZ)
			fb = {
				ok: false,
				text: `${here} is ${d === 0 ? 'the centre itself' : `${Math.abs(d)} kHz from ${mhz(c.f)}`}: inside the emergency zone. Even CW must keep off a centre of activity while it’s in emergency use.`
			};
		else if (Math.abs(d) < ZONE_ROOM)
			fb = {
				ok: false,
				text: `${here} is only just outside the zone, ${Math.abs(d)} kHz from the centre. An emergency station working near the edge of the zone would be right next to you. Give it more room: ${ZONE_ROOM} kHz or more from the centre.`
			};
		else {
			fb = { ok: true, text: `${here} is ${Math.abs(d)} kHz from the centre and ${room} kHz inside the band: clear of the zone with room to spare. Listen first, then call.` };
			next();
		}
	}
	function next() {
		mission++;
		misses = 0;
		if (mission === MISSIONS.length) w.complete();
	}
</script>

<div class="ct">
	<div class="tabs" role="group" aria-label="Band">
		{#each HF_CENTRES as b (b.band)}
			<button class={['tab', band === b.band && 'on']} aria-pressed={band === b.band} onclick={() => pickBand(b.band)}>{b.band}</button>
		{/each}
		<span class="chip">Irish band plan</span>
	</div>

	<div class="screen" bind:clientWidth={screenW}>
		<svg class={[narrow && 'narrow']} viewBox="0 0 {W} {narrow ? 158 : 150}" role="img" aria-label="{band} band, {mhz(c.lo)} to {mhz(c.hi)} MHz. You are tuned to {mhz(f / 1000)} MHz. {zoneOn ? `Emergency zone ${mhz(z.lo)} to ${mhz(z.hi)} MHz around ${mhz(c.f)} MHz.` : 'Emergency zone hidden until you find it.'}">
			<defs>
				<pattern id="coa-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<line x1="0" y1="0" x2="0" y2="6" class="hatchline" />
				</pattern>
				<pattern id="coa-out" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
					<line x1="0" y1="0" x2="0" y2="5" class="outline" />
				</pattern>
			</defs>
			<!-- band strip, with the outside hatched grey -->
			<rect x={X0} y="28" width={X1 - X0} height="40" class="strip" />
			<rect x={X0} y="28" width={X(kHz(c.lo)) - X0} height="40" fill="url(#coa-out)" />
			<rect x={X(kHz(c.hi))} y="28" width={X1 - X(kHz(c.hi))} height="40" fill="url(#coa-out)" />
			<line x1={X(kHz(c.lo))} y1="24" x2={X(kHz(c.lo))} y2="72" class="edge" />
			<line x1={X(kHz(c.hi))} y1="24" x2={X(kHz(c.hi))} y2="72" class="edge" />
			{#if zoneOn}
				<rect x={X(kHz(z.lo))} y="28" width={X(kHz(z.hi)) - X(kHz(z.lo))} height="40" class="zone" />
				<rect x={X(kHz(z.lo))} y="28" width={X(kHz(z.hi)) - X(kHz(z.lo))} height="40" fill="url(#coa-hatch)" />
				<line x1={X(kHz(c.f))} y1="22" x2={X(kHz(c.f))} y2="74" class="centre" />
				<text x={zoneLabelX} y="16" text-anchor="middle" class="zl">{zoneLabel}</text>
			{/if}
			{#if r1On}
				<!-- the Region 1 centre: a dotted line, labelled inside the strip on its left, clear of the Irish zone -->
				<line x1={X(kHz(R1_80M))} y1="24" x2={X(kHz(R1_80M))} y2="72" class="r1" />
				<text x={X(kHz(R1_80M)) - 5} y="45" text-anchor="end" class="r1t">{narrow ? 'IARU R1' : 'IARU R1 plan'}</text>
				<text x={X(kHz(R1_80M)) - 5} y="60" text-anchor="end" class="r1t">{mhz(R1_80M)}</text>
			{/if}
			<!-- axis -->
			<line x1={X0} y1="86" x2={X1} y2="86" class="axis" />
			{#each minor as k (k)}<line x1={X(k)} y1="86" x2={X(k)} y2={k % step === 0 ? 92 : 89} class="axis" />{/each}
			{#each labels as k (k)}<text x={X(k)} y="104" text-anchor="middle" class="tick">{mhz(k / 1000)}</text>{/each}
			<!-- needle -->
			<line x1={nx} y1="20" x2={nx} y2="86" class="needle" />
			<path d="M{nx} 110 l-6 10 h12 z" class="needle-head" />
			<text x={needleRight ? nx + 10 : nx - 10} y="134" text-anchor={needleRight ? 'start' : 'end'} class="you">you: {mhz(f / 1000)} MHz</text>
			<text x={X1} y={narrow ? 155 : 148} text-anchor="end" class="unit">Frequency (MHz)</text>
		</svg>
		<p class="legend">
			<span><i class="sw zone-sw"></i> emergency zone, ±{ZONE_KHZ} kHz</span>
			<span><i class="sw centre-sw"></i> centre of activity</span>
			<span><i class="sw out-sw"></i> outside the band</span>
		</p>
	</div>

	<div class="controls">
		<div class="readout" aria-live="polite">
			<span><span class="big mono">{mhz(f / 1000)}</span> <span class="u">MHz</span></span>
			<span class="tiny muted mono">= {f} kHz</span>
		</div>
		<input type="range" min={vlo} max={vhi} step="1" value={f} oninput={(e) => tune(+e.currentTarget.value)} aria-label="Tuned frequency in kHz" />
		<div class="row nudges" style="--gap: 0.3rem">
			{#each [-5, -1, 1, 5] as d (d)}
				<button class="btn small" onclick={() => tune(f + d)} aria-label="{d > 0 ? 'Up' : 'Down'} {Math.abs(d)} kHz">{d > 0 ? '+' : '−'}{Math.abs(d)} kHz</button>
			{/each}
			<button class="btn small primary" onclick={check} disabled={mission >= MISSIONS.length}>Check</button>
		</div>
	</div>

	<ol class="missions">
		{#each MISSIONS as m, i (i)}
			<li class={[i < mission && 'done', i === mission && 'now']}>
				<span class="mk" aria-hidden="true">{i < mission ? '✓' : '○'}</span><span><AbbrText text={m.text} /></span><span class="sr-only">{i < mission ? ' (done)' : ''}</span>
			</li>
		{/each}
	</ol>
	<div aria-live="polite">
		{#if fb}<p class={['fb', fb.ok ? 'good' : 'bad']}><b>{fb.ok ? '✓' : '✗'}</b> <AbbrText text={fb.text} /></p>{/if}
		{#if mission >= MISSIONS.length}<p class="tiny muted">All missions done. Explore 17 m and 15 m too: those centres are in the band plan, but you needn’t memorise them.</p>{/if}
	</div>
</div>

<style>
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		margin-bottom: 0.5rem;
	}
	.tab {
		font: 600 0.88rem var(--font-sans);
		padding: 0.3rem 0.75rem;
		border-radius: 999px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.tab.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.tabs .chip {
		margin-left: auto;
	}
	.screen {
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.6rem 0.4rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.strip {
		fill: #ffffff12;
		stroke: #ffffff30;
	}
	.hatchline {
		stroke: var(--series-2);
		stroke-width: 2;
	}
	.outline {
		stroke: #ffffff30;
		stroke-width: 1.5;
	}
	.edge {
		stroke: var(--night-ink);
		stroke-width: 2;
	}
	.zone {
		fill: color-mix(in srgb, var(--series-2) 30%, transparent);
	}
	.centre {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 5 3;
	}
	.zl {
		font: 700 12px var(--font-sans);
		fill: #ffb08a;
	}
	.r1 {
		stroke: #9aa3b5;
		stroke-width: 1.5;
		stroke-dasharray: 2 3;
	}
	.r1t {
		font: 600 10.5px var(--font-sans);
		fill: #b8c0cf;
	}
	.axis {
		stroke: #9aa3b5;
		stroke-width: 1;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: #b8c0cf;
	}
	.unit {
		font: 600 10.5px var(--font-sans);
		fill: #9aa3b5;
	}
	.needle {
		stroke: var(--series-3);
		stroke-width: 2.5;
	}
	.needle-head {
		fill: var(--series-3);
	}
	.you {
		font: 700 13px var(--font-mono);
		fill: #7ff0d6;
	}
	/* the phone drawing is shown smaller, so its text is drawn larger */
	.narrow .zl {
		font-size: 13.5px;
	}
	.narrow .tick {
		font-size: 14px;
	}
	.narrow .r1t,
	.narrow .unit {
		font-size: 13px;
	}
	.narrow .you {
		font-size: 15px;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1rem;
		margin: 0.25rem 0 0;
		font-size: 0.74rem;
		color: #b8c0cf;
	}
	.sw {
		display: inline-block;
		width: 1.2rem;
		height: 0.7rem;
		vertical-align: -0.05rem;
		margin-right: 0.2rem;
		border-radius: 2px;
	}
	.zone-sw {
		background: repeating-linear-gradient(45deg, var(--series-2) 0 2px, color-mix(in srgb, var(--series-2) 30%, transparent) 2px 6px);
	}
	.centre-sw {
		height: 0;
		border-top: 2px dashed var(--series-2);
		vertical-align: 0.2rem;
	}
	.out-sw {
		background: repeating-linear-gradient(-45deg, #ffffff40 0 1.5px, transparent 1.5px 5px);
		border: 1px solid #ffffff30;
	}
	.controls {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.4rem 1rem;
		align-items: center;
		margin: 0.7rem 0 0.4rem;
	}
	.readout {
		grid-row: span 2;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		line-height: 1.1;
	}
	.big {
		font-size: 1.7rem;
		font-weight: 800;
		color: var(--ink);
	}
	.u {
		font-weight: 700;
		color: var(--ink-2);
		font-size: 0.85rem;
	}
	.missions {
		list-style: none;
		margin: 0.5rem 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
		font-size: 0.9rem;
	}
	.missions li {
		display: flex;
		gap: 0.45rem;
		color: var(--ink-2);
		padding: 0.15rem 0.4rem;
		border-radius: 6px;
	}
	.missions li.now {
		background: var(--accent-soft);
		color: var(--ink);
		font-weight: 600;
	}
	.missions li.done {
		color: var(--ok);
	}
	.mk {
		flex: none;
		width: 1rem;
		font-weight: 800;
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0.3rem 0;
		font-size: 0.92rem;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
		.readout {
			grid-row: auto;
			flex-direction: row;
			align-items: baseline;
			gap: 0.4rem;
		}
		.tabs .chip {
			margin-left: 0;
		}
	}
</style>
