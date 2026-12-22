<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { BRIDGE_SLOTS, BRIDGE_START, DIODE_IDS, bridgeHalf, bridgeVerdict, otherEnd, type Bridge, type Corner, type DiodeId, type HalfResult } from '#lib/circuits/components-models';
	import { diodeBody } from '#lib/circuits/components-symbols';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	type Mode = 'one' | 'bridge';
	let mode = $state<Mode>('one');
	/** one-diode mode: which way the diode's arrow points along the top wire */
	let oneDir = $state<'left' | 'right'>('left');
	let bridge = $state<Bridge>({ ...BRIDGE_START });
	let half = $state<1 | 2>(1);
	let playing = $state(false);
	let timer: ReturnType<typeof setInterval> | undefined;

	function stop() {
		playing = false;
		clearInterval(timer);
	}
	function togglePlay() {
		if (playing) return stop();
		playing = true;
		timer = setInterval(() => (half = half === 1 ? 2 : 1), 1200);
	}
	$effect(() => () => clearInterval(timer));

	function flip(id: DiodeId) {
		stop();
		bridge[id] = otherEnd(id, bridge[id]);
		// if this flip shorts the winding in the other half, show that half, so the red path is on screen
		const other = half === 1 ? 2 : 1;
		if (!bridgeHalf(bridge, half).short && bridgeHalf(bridge, other).short) half = other;
	}
	function onKey(e: KeyboardEvent, id: DiodeId) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			flip(id);
		}
	}

	const oneHalf = (h: 1 | 2): HalfResult =>
		h === 1 ? (oneDir === 'right' ? { short: false, load: 'TB', on: [] } : { short: false, load: null, on: [] }) : oneDir === 'left' ? { short: false, load: 'BT', on: [] } : { short: false, load: null, on: [] };
	const h1 = $derived(mode === 'one' ? oneHalf(1) : bridgeHalf(bridge, 1));
	const h2 = $derived(mode === 'one' ? oneHalf(2) : bridgeHalf(bridge, 2));
	const now = $derived(half === 1 ? h1 : h2);
	const verdict = $derived(mode === 'one' ? (oneDir === 'right' ? 'half' : 'half-reversed') : bridgeVerdict(bridge));

	// ── geometry ──
	const P: Record<Corner, [number, number]> = { L: [130, 125], T: [215, 50], R: [300, 125], B: [215, 200] };
	const DLEN = 56;
	const diodeGeom = (id: DiodeId) => {
		const to = bridge[id];
		const from = otherEnd(id, to);
		const [x1, y1] = P[from];
		const [x2, y2] = P[to];
		const len = Math.hypot(x2 - x1, y2 - y1);
		const ux = (x2 - x1) / len;
		const uy = (y2 - y1) / len;
		const mx = (x1 + x2) / 2;
		const my = (y1 + y2) / 2;
		const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
		return { from, to, mx, my, sx: mx - (ux * DLEN) / 2, sy: my - (uy * DLEN) / 2, ang };
	};
	const geoms = $derived(DIODE_IDS.map((id) => ({ id, on: now.on.includes(id), ...diodeGeom(id) })));
	const LABEL_OFF: Record<DiodeId, [number, number]> = { D1: [-20, -14], D2: [20, -14], D3: [-20, 20], D4: [20, 20] };
	const halfColour = $derived(half === 1 ? 'var(--series)' : 'var(--series-2)');
	const diodeSvg = (id: DiodeId) => diodeBody('diode', DLEN, { fill: now.on.includes(id) && !now.short ? halfColour : now.on.includes(id) ? 'var(--bad)' : 'var(--surface)' });
	const oneDiodeSvg = $derived(diodeBody('diode', DLEN, { fill: now.load ? halfColour : 'var(--surface)' }));

	// ── trace ──
	const TX0 = 40;
	const TX1 = 420;
	const TY = 78;
	const TA = 36;
	const TXf = (ms: number) => TX0 + (ms / 20) * (TX1 - TX0);
	const sign = (h: HalfResult) => (h.short || !h.load ? 0 : h.load === 'TB' ? 1 : -1);
	const tracePath = $derived(plotPath((ms) => Math.abs(Math.sin((Math.PI * ms) / 10)) * (ms < 10 ? sign(h1) : sign(h2)), 0, 20, TXf, (v) => TY - v * TA, 240));
	const inputPath = plotPath((ms) => Math.sin((Math.PI * ms) / 10), 0, 20, TXf, (v) => TY - v * TA, 200);
	const NAMES: Record<string, string> = {
		half: 'half-wave',
		'half-reversed': 'half-wave, upside down',
		full: 'full-wave',
		'full-reversed': 'full-wave, upside down',
		nothing: 'nothing',
		short: 'short circuit!'
	};

	const list = (ids: DiodeId[]) => ids.join(' and ');
	const status = $derived.by(() => {
		if (mode === 'one')
			return oneDir === 'left'
				? { kind: 'info', text: 'Right now the diode points back to the transformer. It conducts only in half 2, and then the current goes up through the radio, so its top is negative. Click the diode to flip it: which way must it point so that current goes in at the + end?' }
				: { kind: 'good', text: 'Half-wave rectifier: current flows only in half 1, in at the radio’s + end. In half 2 the diode blocks, so half of every cycle is wasted.' };
		const v = bridgeVerdict(bridge);
		if (v === 'short') {
			const bad = h1.short ? h1 : h2;
			return { kind: 'bad', text: `Short circuit in half ${h1.short ? 1 : 2}: ${list(bad.on)} connect the transformer straight across itself, skipping the radio. The fuse blows! Flip another diode.` };
		}
		if (v === 'nothing') return { kind: 'info', text: 'Nothing flows in either half: every path is blocked by a diode pointing the wrong way. Click a diode to flip it.' };
		if (v === 'full') return { kind: 'good', text: `Full-wave! Half 1 uses ${list(h1.on)}, half 2 uses ${list(h2.on)}, but the current always goes in at the radio’s + end. Two diodes conduct at a time.` };
		if (v === 'full-reversed') return { kind: 'warn', text: 'Full-wave, but reversed: the + is at the bottom of the radio. Turn every diode round.' };
		// 'half' and 'mixed' never happen with four diodes in a diamond: every arrangement shorts, blocks, or gives
		// full-wave one way or the other (components-models.test.ts checks all 16)
		return { kind: 'info', text: 'Click a diode to flip it.' };
	});

	const MISSIONS = [
		{ id: 'half', text: 'One diode: get + at the top of the radio (a half-wave rectifier).', test: () => mode === 'one' && oneDir === 'right' },
		{ id: 'full', text: 'Four diodes: build a full bridge with + at the top of the radio in both halves.', test: () => mode === 'bridge' && bridgeVerdict(bridge) === 'full' },
		{ id: 'short', text: 'Then flip one diode of your working bridge and see why every direction matters.', test: () => mode === 'bridge' && !!achieved.full && bridgeVerdict(bridge) === 'short' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const loadArrow = $derived(now.short ? 'none' : now.load === 'TB' ? 'down' : now.load === 'BT' ? 'up' : 'none');
	const aria = $derived(
		mode === 'one'
			? `One diode between the transformer and the radio, pointing ${oneDir === 'right' ? 'towards the radio' : 'back to the transformer'}. Half ${half}: ${now.load ? 'current flows' : 'no current'}.`
			: `Bridge of four diodes. ${geoms.map((g) => `${g.id} points from ${g.from} to ${g.to}`).join('; ')}. Half ${half}: ${now.short ? 'short circuit' : now.load ? `current ${now.load === 'TB' ? 'down' : 'up'} through the radio via ${list(now.on)}` : 'no current'}.`
	);
</script>

<div class="bb">
	<div class="controls">
		<div class="seg" role="group" aria-label="How many diodes">
			<button class={{ on: mode === 'one' }} aria-pressed={mode === 'one'} onclick={() => ((mode = 'one'), stop())}>One diode</button>
			<button class={{ on: mode === 'bridge' }} aria-pressed={mode === 'bridge'} onclick={() => ((mode = 'bridge'), stop())}>Four diodes (bridge)</button>
		</div>
		<div class="row halves" style="--gap: 0.4rem" role="group" aria-label="Which half of the AC cycle">
			<button class={['btn', 'small', half === 1 ? 'primary' : 'ghost']} aria-pressed={half === 1} onclick={() => ((half = 1), stop())}>Half 1: X positive</button>
			<button class={['btn', 'small', half === 2 ? 'primary' : 'ghost']} aria-pressed={half === 2} onclick={() => ((half = 2), stop())}>Half 2: Y positive</button>
			<button class="btn small" onclick={togglePlay} aria-pressed={playing}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
		</div>
	</div>

	<svg viewBox="0 0 440 250" role="img" aria-label={aria}>
		<!-- transformer secondary -->
		<path d="M50,85 a 10 10 0 0 1 0 20 a 10 10 0 0 1 0 20 a 10 10 0 0 1 0 20 a 10 10 0 0 1 0 20" class={['coil', now.short && 'shorted']} />
		<text x="36" y="80" class="term">X</text>
		<text x="36" y="182" class="term">Y</text>
		<text x="22" y="130" class="side" text-anchor="middle" transform="rotate(-90 22 130)">transformer</text>
		<text x="70" y="99" class="pol" style="fill: {halfColour}">{half === 1 ? '+' : '−'}</text>
		<text x="70" y="166" class="pol" style="fill: {halfColour}">{half === 1 ? '−' : '+'}</text>
		<!-- load (the radio) -->
		<rect x="391" y="95" width="18" height="60" rx="2" class="load" />
		<text x="392" y="182" class="side" text-anchor="end">radio</text>
		<text x="424" y="104" class="pm">+</text>
		<text x="424" y="156" class="pm">−</text>
		{#if loadArrow !== 'none'}
			<path d={loadArrow === 'down' ? 'M374,104 V146 M368,138 L374,148 L380,138' : 'M374,146 V104 M368,112 L374,102 L380,112'} class="ldarrow" style="stroke: {halfColour}" />
		{/if}

		{#if mode === 'one'}
			<path d="M50,85 V60 H160 M216,60 H400 V95 M50,165 V212 H400 V155" class={['wire', now.load && 'live']} style={now.load ? `stroke: ${halfColour}` : ''} />
			<g transform={oneDir === 'right' ? 'translate(160 60)' : 'translate(216 60) rotate(180)'}>{@html oneDiodeSvg}</g>
			<g
				class="hit"
				role="button"
				tabindex="0"
				aria-label="The diode, pointing {oneDir === 'right' ? 'towards the radio' : 'back towards the transformer'}. Activate to flip."
				onclick={() => ((oneDir = oneDir === 'left' ? 'right' : 'left'), stop())}
				onkeydown={(e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						oneDir = oneDir === 'left' ? 'right' : 'left';
						stop();
					}
				}}
			>
				<circle cx="188" cy="60" r="26" class="ring" />
			</g>
			<text x="188" y="32" class="dlbl" text-anchor="middle">click to flip</text>
		{:else}
			<!-- AC in: X to L; Y round the bottom to R (hopping over the − wire) -->
			<path d="M50,85 V70 H100 V125 H130" class={['wire', (now.load || now.short) && 'live']} style={now.load || now.short ? `stroke: ${now.short ? 'var(--bad)' : halfColour}` : ''} />
			<path d="M50,165 V232 H330 V218 a 6 6 0 0 0 0 -12 V125 H300" class={['wire', (now.load || now.short) && 'live']} style={now.load || now.short ? `stroke: ${now.short ? 'var(--bad)' : halfColour}` : ''} />
			<!-- DC out: T to +, B to − -->
			<path d="M215,50 V28 H400 V95" class={['wire', now.load && 'live']} style={now.load ? `stroke: ${halfColour}` : ''} />
			<path d="M215,200 V212 H400 V155" class={['wire', now.load && 'live']} style={now.load ? `stroke: ${halfColour}` : ''} />
			{#each geoms as g (g.id)}
				<line x1={P[g.from][0]} y1={P[g.from][1]} x2={P[g.to][0]} y2={P[g.to][1]} class={['edge', g.on && 'live']} style={g.on ? `stroke: ${now.short ? 'var(--bad)' : halfColour}` : ''} />
				<g transform="translate({g.sx} {g.sy}) rotate({g.ang})">
					<rect x="-2" y="-14" width={DLEN + 4} height="28" class="mask" />
					{@html diodeSvg(g.id)}
				</g>
				<g class="hit" role="button" tabindex="0" aria-label="Diode {g.id}, pointing from {g.from} to {g.to}. Activate to flip." onclick={() => flip(g.id)} onkeydown={(e) => onKey(e, g.id)}>
					<circle cx={g.mx} cy={g.my} r="24" class="ring" />
				</g>
				<text x={g.mx + LABEL_OFF[g.id][0]} y={g.my + LABEL_OFF[g.id][1]} class="dlbl" text-anchor="middle">{g.id}</text>
			{/each}
			{#each Object.entries(P) as [c, [x, y]] (c)}
				<circle cx={x} cy={y} r="3.5" class="node" />
			{/each}
			<text x={P.L[0] - 8} y={P.L[1] + 16} class="corner" text-anchor="end">L</text>
			<text x={P.T[0] - 8} y={P.T[1] - 6} class="corner" text-anchor="end">T</text>
			<text x={P.R[0] + 8} y={P.R[1] + 16} class="corner">R</text>
			<text x={P.B[0] - 8} y={P.B[1] + 14} class="corner" text-anchor="end">B</text>
			{#if now.short}<text x="215" y="130" class="short" text-anchor="middle">SHORT!</text>{/if}
		{/if}
	</svg>

	<svg viewBox="0 0 440 156" class="trace" role="img" aria-label="Load voltage over one cycle: {NAMES[verdict]}.">
		<rect x={half === 1 ? TXf(0) : TXf(10)} y="20" width={TXf(10) - TXf(0)} height="104" class="now" />
		<line x1={TX0} y1={TY} x2={TX1} y2={TY} class="zero" />
		<path d={inputPath} class="input" />
		<path d={tracePath} class="out" />
		<text x={TX0 - 6} y={TY + 4} class="tick" text-anchor="end">0 V</text>
		<text x={TX0 - 6} y={TY - TA + 4} class="tick" text-anchor="end">+</text>
		<text x={TX0 - 6} y={TY + TA + 4} class="tick" text-anchor="end">−</text>
		{#each [0, 5, 10, 15, 20] as ms (ms)}<text x={TXf(ms)} y="137" class="tick" text-anchor={ms === 20 ? 'end' : 'middle'}>{ms === 20 ? '20 ms' : ms}</text>{/each}
		<text x={TXf(5)} y="33" class="hlbl" text-anchor="middle">half 1</text>
		<text x={TXf(15)} y="33" class="hlbl" text-anchor="middle">half 2</text>
		<text x={TX0} y="13" class="ttl">Radio voltage<tspan class="long">, one cycle</tspan></text>
		<text x={TX1} y="13" class={['vname', verdict === 'short' && 'bad']} text-anchor="end"><tspan class="long">{'it gets: '}</tspan>{NAMES[verdict]}</text>
		<text x={TX0} y="151" class="tick">dashed: the AC from the transformer</text>
	</svg>

	<p class={['small', 'status', status.kind]} aria-live="polite">{status.text}</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.25rem;
		align-items: center;
	}
	.halves {
		flex-wrap: wrap;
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
		padding: 0.35rem 0.8rem;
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
		max-width: 600px;
		display: block;
		margin: 0.75rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.trace {
		margin-top: 0.5rem;
	}
	.coil {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.coil.shorted {
		stroke: var(--bad);
		animation: flash 0.5s steps(2) infinite;
	}
	@keyframes flash {
		50% {
			opacity: 0.3;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.coil.shorted {
			animation: none;
		}
	}
	.wire,
	.edge {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}
	.wire.live,
	.edge.live {
		stroke-width: 3.5;
	}
	.mask {
		fill: var(--surface-2);
	}
	.node {
		fill: var(--ink);
	}
	.load {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.ldarrow {
		fill: none;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.hit {
		cursor: pointer;
		outline: none;
	}
	.ring {
		fill: transparent;
		stroke: transparent;
		stroke-width: 2;
	}
	.hit:hover .ring {
		stroke: var(--line-strong);
		stroke-dasharray: 3 3;
	}
	.hit:focus-visible .ring {
		stroke: var(--accent);
		stroke-width: 2.5;
	}
	.term,
	.corner {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.corner {
		fill: var(--muted);
		font-size: 11px;
	}
	.pol,
	.pm {
		font: 800 15px var(--font-sans);
		fill: var(--ink);
	}
	.side {
		font: 700 11px var(--font-sans);
		fill: var(--muted);
	}
	.dlbl {
		font: 700 11px var(--font-mono);
		fill: var(--ink-2);
	}
	.short {
		font: 900 16px var(--font-sans);
		fill: var(--bad);
	}
	.now {
		fill: var(--surface-3);
	}
	.zero {
		stroke: var(--line-strong);
		stroke-dasharray: 4 4;
	}
	.input {
		fill: none;
		stroke: var(--muted);
		stroke-width: 1.2;
		stroke-dasharray: 3 4;
	}
	.out {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.hlbl {
		font: 700 10px var(--font-sans);
		fill: var(--muted);
	}
	.ttl {
		font: 700 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.vname {
		font: 800 11px var(--font-sans);
		fill: var(--ink);
	}
	.vname.bad {
		fill: var(--bad);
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
		/* the drawings shrink to ~64 % on a phone: bigger text keeps them at ~10 px on screen */
		.long {
			display: none;
		}
		.term {
			font-size: 16px;
		}
		.corner,
		.side,
		.dlbl {
			font-size: 15px;
		}
		.pol,
		.pm {
			font-size: 17px;
		}
		.short {
			font-size: 18px;
		}
		.tick,
		.hlbl,
		.ttl,
		.vname {
			font-size: 15px;
		}
	}
</style>
