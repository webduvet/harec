<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { resistorShape } from '#lib/circuits/network';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { vCell, vResistor } from '#lib/circuits/measurements-figs';
	import { advice, MISSIONS, POINTS, reading, solve, START, type BenchState, type Mode, type Pt } from '#lib/circuits/measurements-bench';

	const w = useWidget();

	let s = $state<BenchState>({ ...START });
	let smoke = $state(0);
	let justBlew = $state(false);
	let achieved = $state<Record<string, boolean>>({});

	const r = $derived(reading(s));
	const sol = $derived(solve(s));

	/** After every change: a current big enough to blow the fuse does so at once; then tick off any mission just met. */
	function settle() {
		if (reading(s).blowsFuse) {
			s.fuse = false;
			justBlew = true;
			smoke++;
		}
		const now = reading(s);
		for (const m of MISSIONS) if (!achieved[m.id] && m.test(s, now)) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	}

	const DIAL: { mode: Mode; sym: string; name: string }[] = [
		{ mode: 'off', sym: 'OFF', name: '' },
		{ mode: 'vdc', sym: 'V⎓', name: 'DC volts' },
		{ mode: 'vac', sym: 'V~', name: 'AC volts' },
		{ mode: 'ma', sym: 'mA⎓', name: 'DC current' },
		{ mode: 'ohm', sym: 'Ω', name: 'resistance' }
	];
	const MODE_TEXT: Record<Mode, string> = { off: '', vdc: 'DC VOLTS', vac: 'AC VOLTS', ma: 'DC mA', ohm: 'OHMS' };

	function set<K extends keyof BenchState>(k: K, v: BenchState[K]) {
		s[k] = v;
		justBlew = false;
		settle();
	}
	/** you unplug the leads to open the meter, so the probes come off the circuit too */
	function replaceFuse() {
		s.red = null;
		s.black = null;
		s.fuse = true;
		justBlew = false;
	}

	const good: Record<string, string> = {
		volts: 'Spot on: 6.00 V across R1. Probes either side of the part, nothing disconnected.',
		amps: 'Spot on: 2.00 mA through R2. You broke the circuit and made the current flow through the meter.',
		ohms: 'Spot on: 3.00 kΩ. Power off and R2 on its own, so nothing else spoils the reading.'
	};
	const status = $derived.by(() => {
		if (justBlew) return { kind: 'bad', text: 'Bang! An ammeter is nearly a short circuit: across the battery, about 12 A tried to flow through it, so its fuse blew. Replace the fuse.' };
		const hit = MISSIONS.find((m) => m.test(s, r));
		if (hit) return { kind: 'good', text: good[hit.id] };
		return advice(s, r) ?? { kind: 'info', text: 'That is a real reading, but not one of the missions.' };
	});

	// ── drawing ────────────────────────────────────────────────────────────
	const P: Record<Pt, { x: number; y: number }> = { A: { x: 150, y: 40 }, B: { x: 270, y: 40 }, C: { x: 180, y: 250 }, D: { x: 270, y: 112 } };
	const LABEL: Record<Pt, { x: number; y: number; anchor: string }> = {
		A: { x: 150, y: 24, anchor: 'middle' },
		B: { x: 270, y: 24, anchor: 'middle' },
		C: { x: 180, y: 276, anchor: 'middle' },
		D: { x: 254, y: 117, anchor: 'end' }
	};
	const SOCKET = { red: { x: 272, y: 372 }, black: { x: 188, y: 372 } };
	const PARK = { red: { x: 400, y: 330 }, black: { x: 60, y: 330 } };

	const staticParts =
		vCell(40, 150) +
		resistorShape(165, 40, 80, 'iec') +
		vResistor(270, 132, 212) +
		vResistor(390, 95, 175);

	/** where each lead bends on its way to a point: routed to keep clear of the part labels (R2's above all) */
	const BEND: Record<'red' | 'black', Record<Pt, { x: number; y: number }>> = {
		red: { A: { x: 170, y: 130 }, B: { x: 326, y: 100 }, C: { x: 236, y: 310 }, D: { x: 326, y: 172 } },
		black: { A: { x: 94, y: 100 }, B: { x: 190, y: 110 }, C: { x: 124, y: 310 }, D: { x: 180, y: 132 } }
	};
	function lead(which: 'red' | 'black', at: Pt | null) {
		const so = SOCKET[which];
		const t = at ? P[at] : PARK[which];
		const c2 = at ? BEND[which][at] : { x: t.x + (which === 'red' ? 56 : -56), y: t.y + 60 };
		return { d: `M${so.x},${so.y} C${so.x},${so.y - 70} ${c2.x},${c2.y} ${t.x},${t.y}`, tip: t };
	}
	const redLead = $derived(lead('red', s.red));
	const blackLead = $derived(lead('black', s.black));

	/** dashes that crawl along a wire, faster for more current; none when (almost) nothing flows */
	function flow(i: number) {
		const ma = Math.abs(i) * 1000;
		if (ma < 0.05) return null;
		const dur = Math.min(8, Math.max(0.25, (1.6 * 6) / ma));
		return `animation-duration:${dur.toFixed(2)}s;animation-direction:${i < 0 ? 'reverse' : 'normal'}`;
	}
	const flows = $derived([
		{ d: 'M40,128 V40 H150', i: sol.iBatt },
		{ d: 'M150,40 H270', i: sol.iR1 },
		{ d: 'M270,40 H390 V250', i: sol.iR3 },
		{ d: 'M270,40 V112', i: sol.iLink },
		{ d: 'M270,112 V250', i: sol.iR2 },
		{ d: 'M390,250 H270', i: sol.iR3 },
		{ d: 'M270,250 H180', i: sol.iR2 + sol.iR3 },
		{ d: 'M180,250 H40 V172', i: sol.iBatt }
	].flatMap((f) => {
		const st = flow(f.i);
		return st ? [{ d: f.d, st }] : [];
	}));
	const meterFlow = $derived(s.mode === 'ma' && s.fuse && s.red && s.black ? flow(sol.iMeter) : null);

	const display = $derived(r.kind === 'off' ? '' : r.digits);
	const ariaLabel = $derived(
		`Circuit with a 12 volt battery, switch ${s.power ? 'on' : 'off'}, R1 1 kilohm, R2 3 kilohm behind a link that is ${s.link ? 'fitted' : 'lifted'}, and R3 1.5 kilohm. ` +
			`Red probe on ${s.red ?? 'nothing'}, black probe on ${s.black ?? 'nothing'}. Meter ${s.mode === 'off' ? 'off' : `on ${MODE_TEXT[s.mode].toLowerCase()}, reading ${display} ${r.unit}`}.`
	);
</script>

<div class="mb">
	<div class="layout">
		<svg viewBox="0 0 440 392" role="img" aria-label={ariaLabel}>
			<!-- current flow (drawn first: the parts sit on top) -->
			{#each flows as f (f.d)}
				<path d={f.d} class="flow" style={f.st} />
			{/each}
			<!-- wires -->
			<path d="M40,128 V40 H75 M110,40 H165 M245,40 H390 V95 M390,175 V250 H40 V172" class="wire" />
			<path d="M270,40 V64 M270,90 V132 M270,212 V250" class="wire" />
			{@html staticParts}
			<!-- power switch -->
			<circle cx="75" cy="40" r="3.5" class="node" />
			<circle cx="110" cy="40" r="3.5" class="node" />
			{#if s.power}
				<line x1="75" y1="40" x2="110" y2="40" class="lever" />
			{:else}
				<line x1="75" y1="40" x2="104" y2="18" class="lever" />
			{/if}
			<text x="92" y={s.power ? 26 : 14} class={['tag', s.power ? 'on' : 'off']} text-anchor="middle">{s.power ? 'power ON' : 'power OFF'}</text>
			<!-- the link -->
			<rect x="265" y="60" width="10" height="6" class="post" />
			<rect x="265" y="88" width="10" height="6" class="post" />
			{#if s.link}
				<rect x="264" y="62" width="12" height="30" rx="3" class="jumper" />
			{:else}
				<rect x="279" y="52" width="12" height="30" rx="3" class="jumper lifted" transform="rotate(18 285 67)" />
			{/if}
			<!-- points -->
			{#each POINTS as p (p)}
				<circle cx={P[p].x} cy={P[p].y} r="6.5" class="pt" />
			{/each}

			<!-- probe leads (behind the meter, so they never hide its display) -->
			<path d={blackLead.d} class="leadk" />
			<path d={redLead.d} class="leadr" />
			{#if meterFlow}
				<path d={redLead.d} class="flow meter" style={meterFlow} />
				<path d={blackLead.d} class="flow meter" style={meterFlow} />
			{/if}
			<circle cx={blackLead.tip.x} cy={blackLead.tip.y} r="5" class="tipk" />
			<circle cx={redLead.tip.x} cy={redLead.tip.y} r="5" class="tipr" />

			<!-- labels sit over the leads, with a halo, so a lead can never hide one -->
			<g class="labels">
				<text x="62" y="155" class="lbl">12 V</text>
				<text x="205" y="24" class="lbl" text-anchor="middle">R1 1 kΩ</text>
				<text x="256" y="168" class="lbl" text-anchor="end">R2</text>
				<text x="256" y="184" class="val" text-anchor="end">3 kΩ</text>
				<text x="376" y="131" class="lbl" text-anchor="end">R3</text>
				<text x="376" y="147" class="val" text-anchor="end">1.5 kΩ</text>
				{#if s.link}
					<text x="284" y="81" class="val">link</text>
				{:else}
					<text x="298" y="81" class="tag off">link lifted</text>
				{/if}
				{#each POINTS as p (p)}
					<text x={LABEL[p].x} y={LABEL[p].y} text-anchor={LABEL[p].anchor} class="ptl">{p}</text>
				{/each}
			</g>

			<!-- the meter -->
			<rect x="128" y="284" width="208" height="104" rx="14" class="body" />
			<rect x="142" y="294" width="180" height="44" rx="6" class="lcd" />
			<text x="150" y="306" class="lcd-mode">{MODE_TEXT[s.mode]}</text>
			<text x="270" y="331" text-anchor="end" class={['lcd-digits', r.kind === 'fuse' && 'warn']}>{display}</text>
			<text x="276" y="331" class="lcd-unit">{r.kind === 'num' || r.kind === 'ol' || r.kind === 'live' ? r.unit : ''}</text>
			<text x={SOCKET.black.x} y="356" text-anchor="middle" class="sock-l">COM</text>
			<text x={SOCKET.red.x} y="356" text-anchor="middle" class="sock-l">VΩmA</text>
			<circle cx={SOCKET.black.x} cy={SOCKET.black.y} r="8" class="sock black" />
			<circle cx={SOCKET.red.x} cy={SOCKET.red.y} r="8" class="sock red" />
			<text x="318" y="372" text-anchor="end" class={['fuse-l', !s.fuse && 'blown']}>{s.fuse ? 'fuse' : 'fuse ✗'}</text>
			{#key smoke}
				{#if smoke > 0}
					<g class="smoke" aria-hidden="true">
						<circle cx="306" cy="350" r="9" />
						<circle cx="314" cy="334" r="12" />
						<circle cx="300" cy="318" r="14" />
					</g>
				{/if}
			{/key}

			{#if !s.black}<text x={PARK.black.x} y={PARK.black.y - 12} text-anchor="middle" class="sock-l">black</text>{/if}
			{#if !s.red}<text x={PARK.red.x} y={PARK.red.y - 12} text-anchor="middle" class="sock-l">red</text>{/if}
		</svg>

		<div class="controls">
			<div class="group">
				<span class="small"><b>Dial</b>: what the meter measures</span>
				<div class="chips" role="group" aria-label="Meter dial">
					{#each DIAL as d (d.mode)}
						<button type="button" class={['chip-b', s.mode === d.mode && 'on']} aria-pressed={s.mode === d.mode} onclick={() => set('mode', d.mode)}>
							<b class="mono">{d.sym}</b>{#if d.name}&nbsp;<span class="tiny"><AbbrText text={d.name} interactive={false} /></span>{/if}
						</button>
					{/each}
				</div>
			</div>
			<div class="group">
				<span class="small"><b class="redt">Red probe</b> on</span>
				<div class="chips" role="group" aria-label="Red probe position">
					{#each POINTS as p (p)}
						<button type="button" class={['pchip', s.red === p && 'on red']} aria-pressed={s.red === p} onclick={() => set('red', s.red === p ? null : p)}>{p}</button>
					{/each}
				</div>
			</div>
			<div class="group">
				<span class="small"><b>Black probe</b> (<Abbr t="COM" />) on</span>
				<div class="chips" role="group" aria-label="Black probe position">
					{#each POINTS as p (p)}
						<button type="button" class={['pchip', s.black === p && 'on black']} aria-pressed={s.black === p} onclick={() => set('black', s.black === p ? null : p)}>{p}</button>
					{/each}
				</div>
			</div>
			<div class="row" style="--gap: 0.4rem">
				<button type="button" class="btn small" onclick={() => set('power', !s.power)}>{s.power ? 'Switch power off' : 'Switch power on'}</button>
				<button type="button" class="btn small" onclick={() => set('link', !s.link)}>{s.link ? 'Lift the link' : 'Refit the link'}</button>
				{#if !s.fuse}<button type="button" class="btn small primary" onclick={replaceFuse}>Unplug the leads and replace the fuse</button>{/if}
			</div>
			<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>
		</div>
	</div>
	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	<p class="tiny muted">Moving dashes show where current flows: faster dashes, more current.</p>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(230px, 1fr);
		gap: 1rem;
		align-items: start;
	}
	svg {
		width: 100%;
		max-width: 470px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.wire {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.flow {
		fill: none;
		stroke: var(--series);
		stroke-width: 4;
		stroke-dasharray: 5 9;
		stroke-linecap: round;
		opacity: 0.75;
		animation-name: crawl;
		animation-timing-function: linear;
		animation-iteration-count: infinite;
	}
	.flow.meter {
		stroke: var(--series-3);
	}
	@keyframes crawl {
		to {
			stroke-dashoffset: -28;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flow {
			animation: none;
		}
	}
	.node {
		fill: var(--ink);
	}
	.lever {
		stroke: var(--ink);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.lbl {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
	}
	.val {
		font: 600 12px var(--font-mono);
		fill: var(--ink-2);
	}
	.tag {
		font: 700 11px var(--font-sans);
	}
	.tag.on {
		fill: var(--ok);
	}
	.tag.off {
		fill: var(--bad);
	}
	.post {
		fill: var(--ink-2);
	}
	.jumper {
		fill: var(--series-2);
		stroke: var(--ink);
		stroke-width: 1.2;
	}
	.pt {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.ptl {
		font: 800 15px var(--font-sans);
		fill: var(--accent-ink);
	}
	.labels text {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.body {
		fill: var(--accent);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.lcd {
		fill: var(--night);
	}
	.lcd-mode {
		font: 700 9px var(--font-sans);
		letter-spacing: 0.08em;
		fill: var(--glow);
		opacity: 0.8;
	}
	.lcd-digits {
		font: 700 24px var(--font-mono);
		fill: var(--night-ink);
	}
	.lcd-digits.warn {
		fill: #ff8a7a;
	}
	.lcd-unit {
		font: 700 14px var(--font-sans);
		fill: var(--night-ink);
	}
	.sock-l {
		font: 800 10px var(--font-sans);
		fill: var(--ink);
	}
	.sock {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.sock.black {
		fill: #222;
	}
	.sock.red {
		fill: #c03a28;
	}
	.fuse-l {
		font: 700 10px var(--font-sans);
		fill: var(--ink);
	}
	.fuse-l.blown {
		fill: #fff;
	}
	.smoke circle {
		fill: #8a8f99;
		opacity: 0;
		animation: puff 2.4s ease-out forwards;
	}
	.smoke circle:nth-child(2) {
		animation-delay: 0.15s;
	}
	.smoke circle:nth-child(3) {
		animation-delay: 0.3s;
	}
	@keyframes puff {
		0% {
			opacity: 0.85;
			transform: translateY(0);
		}
		100% {
			opacity: 0;
			transform: translateY(-40px);
		}
	}
	.leadr,
	.leadk {
		fill: none;
		stroke-width: 3;
		stroke-linecap: round;
	}
	.leadr {
		stroke: #c03a28;
	}
	.leadk {
		stroke: var(--ink);
		stroke-dasharray: 7 4;
	}
	.tipr {
		fill: #c03a28;
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.tipk {
		fill: var(--ink);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.controls {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.chip-b,
	.pchip {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		border-radius: 8px;
		padding: 0.25rem 0.5rem;
		cursor: pointer;
		font: inherit;
		font-size: 0.85rem;
	}
	.pchip {
		min-width: 2.4rem;
		font-weight: 800;
	}
	.chip-b.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.pchip.on.red {
		background: #c03a28;
		border-color: #c03a28;
		color: #fff;
	}
	.pchip.on.black {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--surface);
	}
	.redt {
		color: var(--bad);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0;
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
	@media (max-width: 700px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 480px) {
		/* the drawing shrinks on a phone: keep its words readable */
		.lbl {
			font-size: 15px;
		}
		.val {
			font-size: 14px;
		}
		.tag {
			font-size: 13px;
		}
	}
</style>
