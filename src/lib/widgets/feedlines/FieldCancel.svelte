<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	const IA = 1;
	/** current in wire B, amperes; negative = flowing the other way from A */
	let ib = $state(-0.4);

	const b = $derived(Math.round(ib * 10) / 10);
	const sum = $derived(Math.round((IA + b) * 10) / 10);
	const far = $derived(Math.abs(sum));
	const pct = $derived(Math.round(far * 100));

	const status = $derived.by(() => {
		if (b === 0) return { kind: 'bad', text: 'One wire on its own: it radiates like an antenna.' };
		if (b === -IA) return { kind: 'good', text: 'Equal and opposite: the two fields cancel. The feeder is quiet.' };
		if (b > 0) return { kind: 'bad', text: 'Both currents flow the same way (common mode): their fields add up.' };
		return { kind: 'info', text: 'Opposite but not equal: the fields only partly cancel.' };
	});

	// ── feeder drawing (side view) ──
	const WY = { a: 58, b: 112 };
	const arrow = (y: number, amps: number) => {
		const len = Math.min(1.5, Math.abs(amps)) * 70;
		const dir = Math.sign(amps);
		const cx = 215;
		const x0 = cx - (dir * len) / 2;
		const x1 = cx + (dir * len) / 2;
		return { x0, x1, y, dir, head: `M${x1} ${y} L${x1 - dir * 11} ${y - 7} L${x1 - dir * 11} ${y + 7} Z` };
	};
	const arrA = $derived(arrow(WY.a, IA));
	const arrB = $derived(arrow(WY.b, b));

	// ── far-away field: three little waves and a meter ──
	const WX0 = 62;
	const WX1 = 204;
	const X = (u: number) => WX0 + (WX1 - WX0) * u;
	const ROWS = [26, 68, 132];
	const AMP = 12;
	const wave = (row: number, a: number) => plotPath((u) => a * Math.sin(2 * Math.PI * 2 * u), 0, 1, X, (v) => row - v * AMP, 160);
	const pathA = $derived(wave(ROWS[0], IA));
	const pathB = $derived(wave(ROWS[1], b));
	const pathT = $derived(wave(ROWS[2], sum));
	const MY0 = 160;
	const MY1 = 20;
	const MAX = 2.5; // the meter's top: 250 %, as much as the slider can give
	const meterY = (f: number) => MY0 - (Math.min(MAX, f) / MAX) * (MY0 - MY1);

	const MISSIONS = [
		{ id: 'single', text: 'Show that one wire on its own radiates: switch wire B off (0 A).', test: () => b === 0 },
		{ id: 'quiet', text: 'Make the feeder quiet: no field at all far away.', test: () => far <= 0.05 },
		{ id: 'loud', text: 'Make the field far away exactly twice as strong as one wire alone.', test: () => Math.abs(far - 2) <= 0.05 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
	const fmt = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
</script>

<div class="fc">
	<label class="ctl">
		<span class="small">Current in wire B: <b class="mono">{fmt(b)} A</b> {b < 0 ? '(the opposite way to A)' : b > 0 ? '(the same way as A)' : '(off)'}</span>
		<input type="range" min="-1.5" max="1.5" step="0.1" bind:value={ib} aria-label="Current in wire B, in amperes. Negative means the opposite way to wire A" />
		<span class="ends tiny muted"><span>−1.5 A ← opposite way</span><span>0</span><span>same way → +1.5 A</span></span>
	</label>

	<div class="views">
		<figure>
			<figcaption class="cap">The feeder, seen from the side</figcaption>
			<svg viewBox="0 0 360 170" class="side" role="img" aria-label="Wire A carries 1 ampere to the right. Wire B carries {Math.abs(b).toFixed(1)} amperes {b < 0 ? 'to the left' : b > 0 ? 'to the right' : ''}.">
				<rect x="8" y="40" width="62" height="90" rx="8" class="box" />
				<text x="39" y="82" text-anchor="middle" class="boxt">Trans-</text>
				<text x="39" y="96" text-anchor="middle" class="boxt">mitter</text>
				<line x1="70" y1={WY.a} x2="350" y2={WY.a} class="wire" />
				<line x1="70" y1={WY.b} x2="350" y2={WY.b} class="wire" />
				<text x="342" y={WY.a - 10} text-anchor="end" class="lbl">wire A</text>
				<text x="342" y={WY.b + 22} text-anchor="end" class="lbl">wire B</text>
				<text x="300" y={(WY.a + WY.b) / 2 + 4} text-anchor="middle" class="tiny-t">to the antenna →</text>
				<g class="cur a">
					<line x1={arrA.x0} y1={arrA.y} x2={arrA.x1 - arrA.dir * 8} y2={arrA.y} />
					<path d={arrA.head} />
				</g>
				<text x="215" y={WY.a - 12} text-anchor="middle" class="val a">1.0 A</text>
				{#if b !== 0}
					<g class="cur b">
						<line x1={arrB.x0} y1={arrB.y} x2={arrB.x1 - arrB.dir * 8} y2={arrB.y} />
						<path d={arrB.head} />
					</g>
				{/if}
				<text x="215" y={WY.b + 24} text-anchor="middle" class="val b">{Math.abs(b).toFixed(1)} A{b === 0 ? ' (off)' : ''}</text>
			</svg>
		</figure>
		<figure>
			<figcaption class="cap">What a receiver far away picks up</figcaption>
			<svg viewBox="0 0 300 170" class="far" role="img" aria-label="Far away the field is {pct} percent of what one wire alone would make.">
				<text x="56" y={ROWS[0] + 4} text-anchor="end" class="lbl a">from A</text>
				<text x="56" y={ROWS[1] + 4} text-anchor="end" class="lbl b">from B</text>
				<text x="56" y={ROWS[2] + 4} text-anchor="end" class="lbl">total</text>
				{#each ROWS as r (r)}<line x1={WX0} y1={r} x2={WX1} y2={r} class="zero" />{/each}
				<path d={pathA} class="wv a" />
				<path d={pathB} class="wv b" />
				<path d={pathT} class="wv t" />
				<!-- written like a sum: A plus B, a line, then the total -->
				<line x1="6" y1={ROWS[1]} x2="14" y2={ROWS[1]} class="plus" /><line x1="10" y1={ROWS[1] - 4} x2="10" y2={ROWS[1] + 4} class="plus" />
				<line x1="4" y1="94" x2={WX1} y2="94" class="sumline" />
				<!-- meter -->
				<rect x="256" y={MY1} width="26" height={MY0 - MY1} rx="4" class="meter" />
				<rect x="256" y={meterY(far)} width="26" height={MY0 - meterY(far)} rx="4" class={['fill', far <= 0.05 && 'ok', far >= 1.95 && 'hot']} />
				<line x1="250" y1={meterY(1)} x2="288" y2={meterY(1)} class="tick" />
				<text x="248" y={meterY(1) - 4} text-anchor="end" class="tiny-t">one wire</text>
				<text x="248" y={meterY(1) + 8} text-anchor="end" class="tiny-t">alone</text>
				<line x1="250" y1={meterY(2)} x2="288" y2={meterY(2)} class="tick" />
				<text x="248" y={meterY(2) + 3} text-anchor="end" class="tiny-t">twice</text>
				<text x="269" y="12" text-anchor="middle" class="tiny-t">250 %</text>
				<text x="269" y="168" text-anchor="middle" class="tiny-t">0</text>
			</svg>
		</figure>
	</div>

	<p class="small mono sum">
		A + B = {fmt(IA)} A {b < 0 ? '−' : '+'} {Math.abs(b).toFixed(1)} A = {sum.toFixed(1)} A → field far away: <b>{pct} %</b> of one wire alone
	</p>
	<p class={['small', 'status', status.kind]} aria-live="polite">{status.text}</p>
	<p class="tiny muted">
		Simplified: the two wires are much closer together than a wavelength, so from far away their fields simply add, and a current flowing
		the opposite way counts as negative.
	</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.ctl {
		display: flex;
		flex-direction: column;
		max-width: 520px;
	}
	.ends {
		display: flex;
		justify-content: space-between;
	}
	.views {
		display: grid;
		grid-template-columns: 6fr 5fr;
		gap: 0.75rem;
		margin: 0.75rem 0 0.4rem;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	svg {
		width: 100%;
		display: block;
	}
	.box {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.boxt {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.wire {
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.lbl {
		font: 700 11px var(--font-sans);
		fill: var(--ink);
	}
	.lbl.a,
	.val.a {
		fill: var(--series);
	}
	.lbl.b,
	.val.b {
		fill: var(--series-2);
	}
	.val {
		font: 700 12px var(--font-mono);
	}
	.tiny-t {
		font: 600 9.5px var(--font-sans);
		fill: var(--muted);
	}
	.cur line {
		stroke-width: 4;
	}
	.cur.a line {
		stroke: var(--series);
	}
	.cur.a path {
		fill: var(--series);
	}
	.cur.b line {
		stroke: var(--series-2);
		stroke-dasharray: 7 4;
	}
	.cur.b path {
		fill: var(--series-2);
	}
	.zero {
		stroke: var(--line-strong);
	}
	.wv {
		fill: none;
		stroke-width: 2;
	}
	.wv.a {
		stroke: var(--series);
	}
	.wv.b {
		stroke: var(--series-2);
		stroke-dasharray: 6 4;
	}
	.wv.t {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.plus {
		stroke: var(--muted);
		stroke-width: 1.5;
	}
	.sumline {
		stroke: var(--muted);
		stroke-width: 1.2;
	}
	.meter {
		fill: var(--surface);
		stroke: var(--line-strong);
	}
	.fill {
		fill: var(--series-2);
		transition: y 0.15s;
	}
	.fill.ok {
		fill: var(--ok);
	}
	.fill.hot {
		fill: var(--bad);
	}
	.tick {
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-dasharray: 3 2;
	}
	.sum {
		margin: 0.2rem 0;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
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
		.views {
			grid-template-columns: 1fr;
		}
		/* stacked, each drawing is shown at about 0.75 (side) and 0.9 (far) of its size: bigger text */
		.side .boxt,
		.side .lbl {
			font-size: 14px;
		}
		.side .val {
			font-size: 15px;
		}
		.side .tiny-t {
			font-size: 12.5px;
		}
		.far .lbl {
			font-size: 12px;
		}
		.far .tiny-t {
			font-size: 10.5px;
		}
	}
</style>
