<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { dbOf, dbText, sReading } from '#lib/content/data/decibels';

	const w = useWidget();
	const POWERS = [5, 25, 50, 100, 400];
	const START_S = 7; // 100 W, thin cable, dipole: S7 at your friend's receiver

	let tx = $state(100);
	let lowLoss = $state(false);
	let beam = $state(false);
	let guess = $state<string | null>(null);
	let note = $state('');

	const pDb = $derived(dbOf(tx / 100) ?? 0);
	const cDb = $derived(lowLoss ? 3 : 0);
	const aDb = $derived(beam ? 6 : 0);
	const gain = $derived(pDb + cDb + aDb);
	const overS9 = $derived(gain - (9 - START_S) * 6);
	const reading = $derived(sReading(overS9));
	const sUnits = $derived(gain / 6);

	// meter geometry: S0 (−54 dB) at −62°, +30 dB over S9 at +62°
	const CX = 180;
	const CY = 206;
	const ang = (d: number) => -62 + ((d + 54) * 124) / 84;
	const pt = (deg: number, r: number) => {
		const t = (deg * Math.PI) / 180;
		return [CX + r * Math.sin(t), CY - r * Math.cos(t)];
	};
	const arc = (d0: number, d1: number, r: number) => {
		const [x0, y0] = pt(ang(d0), r);
		const [x1, y1] = pt(ang(d1), r);
		return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
	};
	// ticks for S1…S9 (6 dB apart, odd ones labelled), then +10, +20, +30 dB over S9
	const TICKS = [
		...Array.from({ length: 9 }, (_, i) => ({ d: -48 + i * 6, label: i % 2 === 0 ? `S${i + 1}` : '', inner: i % 2 === 0 ? 136 : 141, over: false })),
		...[10, 20, 30].map((d) => ({ d, label: `+${d}`, inner: 136, over: true }))
	].map((t) => {
		const [x0, y0] = pt(ang(t.d), 150);
		const [x1, y1] = pt(ang(t.d), t.inner);
		const [lx, ly] = pt(ang(t.d), t.over ? 172 : 170);
		return { ...t, x0, y0, x1, y1, lx, ly };
	});
	const needle = $derived(ang(Math.max(-54, Math.min(32, overS9))));

	const MISSIONS = [
		{ id: 'amp', text: 'Raise your signal by exactly one S-unit using only the power buttons (no upgrades).' },
		{ id: 'beam', text: 'Now get that same S8 at 100 W, without the big amplifier.' },
		{ id: 'half', text: 'Predict how far the needle drops if you halve your power (below).' },
		{ id: 's9', text: 'Reach S9 or better on your friend’s meter.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (!achieved.amp && tx === 400 && !lowLoss && !beam) {
			achieved.amp = true;
			note = '✓ 400 W is four times 100 W: +6 dB, exactly one S-unit. S7 → S8. A big, expensive step for one S-unit!';
		}
		if (!achieved.beam && tx === 100 && beam && !lowLoss) {
			achieved.beam = true;
			note = '✓ The beam’s +6 dB is worth exactly as much as quadrupling the power. And it helps when you listen, too.';
		}
		if (!achieved.s9 && overS9 >= 0) {
			achieved.s9 = true;
			note = `✓ ${reading.text}. S9 needs 12 dB more than the start: that is two S-units, sixteen times the power.`;
		}
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const OPTIONS = ['Half an S-unit', 'One S-unit', 'Two S-units'];
	function predict(o: string) {
		guess = o;
		if (o === OPTIONS[0]) {
			achieved.half = true;
			tx = 50;
			lowLoss = false;
			beam = false;
			note = '✓ Half the power is −3 dB, and an S-unit is 6 dB, so the needle drops half an S-unit: S7 → S6.5. Your friend would hardly notice.';
		} else {
			note =
				o === OPTIONS[1]
					? 'One S-unit is 6 dB: a quarter of the power. Halving is only 3 dB.'
					: 'Two S-units is 12 dB: a sixteenth of the power. Halving is only 3 dB.';
		}
	}
	function setTx(p: number) {
		tx = p;
		const r = sReading((dbOf(p / 100) ?? 0) + cDb + aDb - 12);
		note =
			p === 5
				? `5 W is twenty times less than 100 W (−13 dB), yet the needle only falls to ${r.text}. Low power goes further than you think!`
				: '';
	}
	const fmt = (v: number) => String(Math.round(v * 10) / 10).replace('-', '−');
</script>

<div class="sm">
	<div class="station">
		<p class="eyebrow">Your station</p>
		<div class="grp">
			<span class="small">Transmitter power</span>
			<div class="row" style="--gap: 0.3rem; flex-wrap: wrap" role="group" aria-label="Transmitter power">
				{#each POWERS as p (p)}
					<button class={['pill', tx === p && 'on']} aria-pressed={tx === p} onclick={() => setTx(p)}>{p} W</button>
				{/each}
			</div>
		</div>
		<label class="row tog" style="--gap: 0.45rem"><input
				type="checkbox"
				checked={lowLoss}
				onchange={(e) => {
					lowLoss = e.currentTarget.checked;
					note = '';
				}}
			/> <span class="small">Low-loss cable: loses 1 dB instead of 4 dB</span></label>
		<label class="row tog" style="--gap: 0.45rem"><input
				type="checkbox"
				checked={beam}
				onchange={(e) => {
					beam = e.currentTarget.checked;
					note = '';
				}}
			/> <span class="small">Beam antenna instead of the dipole: +6 dB towards your friend</span></label>
		<table class="brk small">
			<tbody>
				<tr><td>Power ({tx}&nbsp;W vs 100&nbsp;W)</td><td class="mono">{dbText(pDb)}</td></tr>
				<tr><td>Cable</td><td class="mono">{dbText(cDb)}</td></tr>
				<tr><td>Antenna</td><td class="mono">{dbText(aDb)}</td></tr>
				<tr class="tot"><td>Total, vs the start</td><td class="mono">{dbText(gain)} = {fmt(sUnits)} S-unit{Math.abs(sUnits) === 1 ? '' : 's'}</td></tr>
			</tbody>
		</table>
	</div>

	<figure class="meter">
		<svg viewBox="0 0 360 226" role="img" aria-label="S-meter at your friend's receiver reading {reading.text}">
			<path d={arc(-54, 0, 150)} class="scale" />
			<path d={arc(0, 30, 150)} class="scale over" />
			{#each TICKS as t (t.label + t.x0)}
				<line x1={t.x0} y1={t.y0} x2={t.x1} y2={t.y1} class={['tk', t.over && 'over']} />
				{#if t.label}<text x={t.lx} y={t.ly + 6} class={['lab', t.over && 'over']} text-anchor="middle">{t.label}</text>{/if}
			{/each}
			<text x="10" y="168" class="cap">S-units (6 dB each)</text>
			<text x="350" y="168" class="cap over" text-anchor="end">dB over S9</text>
			<g class="needle" style="transform: rotate({needle}deg)">
				<line x1={CX} y1={CY} x2={CX} y2={CY - 146} />
			</g>
			<circle cx={CX} cy={CY} r="9" class="hub" />
		</svg>
		<figcaption>
			<span class="big mono" aria-live="polite">{reading.text}</span>
			<span class="small muted">on your friend’s S-meter · 1 S-unit = 6 dB = ×4 power</span>
		</figcaption>
	</figure>

	<div class="predict">
		<p class="small"><b>Predict:</b> back at 100 W with no upgrades, you halve your power to 50 W. How far does the needle drop?</p>
		<div class="row" style="--gap: 0.4rem; flex-wrap: wrap">
			{#each OPTIONS as o (o)}
				<button class={['btn', 'small', guess === o && (o === OPTIONS[0] ? 'ok' : 'wrong')]} disabled={achieved.half} onclick={() => predict(o)}>{o}</button>
			{/each}
		</div>
	</div>
	{#if note}<p class="small status" aria-live="polite"><AbbrText text={note} /></p>{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.sm {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem 1rem;
	}
	.predict,
	.status,
	.missions {
		grid-column: 1 / -1;
	}
	.eyebrow {
		margin: 0 0 0.4rem;
	}
	.grp {
		display: grid;
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}
	.tog {
		align-items: flex-start;
		flex-wrap: nowrap;
		margin: 0.35rem 0;
	}
	.tog input {
		margin-top: 0.2rem;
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
	.brk {
		width: 100%;
		border-collapse: collapse;
		margin-top: 0.5rem;
	}
	.brk td {
		padding: 0.2rem 0.3rem;
		border-bottom: 1px solid var(--line);
	}
	.brk td:last-child {
		text-align: right;
		white-space: nowrap;
	}
	.brk .tot td {
		font-weight: 700;
		border-bottom: 0;
	}
	.meter {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
		text-align: center;
	}
	svg {
		width: 100%;
		max-width: 380px;
		display: block;
		margin: 0 auto;
	}
	.scale {
		fill: none;
		stroke: var(--ink);
		stroke-width: 3;
	}
	.scale.over {
		stroke: var(--bad);
		stroke-width: 5;
	}
	.tk {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.tk.over {
		stroke: var(--bad);
	}
	.lab {
		font: 700 16px var(--font-sans);
		fill: var(--ink);
	}
	.lab.over {
		fill: var(--bad);
	}
	.cap {
		font: 600 13px var(--font-sans);
		fill: var(--muted);
	}
	.cap.over {
		fill: var(--bad);
	}
	.needle {
		transform-origin: 180px 206px;
		transition: transform 0.6s cubic-bezier(0.3, 1.4, 0.5, 1);
	}
	.needle line {
		stroke: var(--accent);
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.hub {
		fill: var(--ink);
	}
	figcaption {
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.big {
		font-size: 1.5rem;
		font-weight: 800;
	}
	.predict {
		padding: 0.55rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--accent-soft);
	}
	.predict p {
		margin: 0 0 0.4rem;
	}
	.wrong {
		border-color: var(--bad);
		color: var(--bad);
	}
	.status {
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
		margin: 0;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.25rem 0;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.sm {
			grid-template-columns: 1fr;
		}
		.lab {
			font-size: 19px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.needle {
			transition: none;
		}
	}
</style>
