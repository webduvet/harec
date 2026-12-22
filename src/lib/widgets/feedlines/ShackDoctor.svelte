<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { cmCurrent, type CmBand, type CmSetup, type FeedFix } from '#lib/waves/feedlines-line';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	const BANDS: CmBand[] = [80, 20, 10];
	const FIXES: { id: FeedFix; label: string }[] = [
		{ id: 'none', label: 'Nothing' },
		{ id: 'current', label: '1:1 current balun' },
		{ id: 'voltage1', label: '1:1 voltage balun' },
		{ id: 'voltage4', label: '4:1 voltage balun' },
		{ id: 'ugly', label: 'Ugly balun (made for 20 m)' }
	];
	/** short tags for the drawing on a phone */
	const SHORT: Record<FeedFix, string> = { none: '', current: '1:1 current balun', voltage1: '1:1 voltage balun', voltage4: '4:1 voltage balun', ugly: 'ugly balun' };
	/** the safe level the missions aim for; the symptoms below it clear up earlier (burns at 60 mA, the laptop at 30 mA) */
	const OK = 20;

	let band = $state<CmBand>(20);
	let fix = $state<FeedFix>('none');
	let beads = $state(0);
	let earth = $state(false);
	let alongside = $state(false);
	let tried = $state<Record<string, boolean>>({ none: true });

	const setup = $derived<CmSetup>({ fix, beads, earth, alongside });
	const ma = $derived(cmCurrent(band, setup));
	const perBand = $derived(BANDS.map((b) => ({ b, ma: cmCurrent(b, setup) })));
	const burn = $derived(ma > 60);
	const glitch = $derived(ma > 30);
	const noise = $derived(Math.min(1, ma / 200));

	function pick(f: FeedFix) {
		fix = f;
		tried[f] = true;
		locked = false;
	}

	// ── missions ──
	const ANSWERS = [
		{ id: 'voltage1', text: 'The 1:1 voltage balun', ok: true },
		{ id: 'current', text: 'The 1:1 current balun', ok: false },
		{ id: 'ugly', text: 'The ugly balun, on 20 m', ok: false }
	];
	let answer = $state<string | null>(null);
	/** after a wrong answer the buttons wait until the student has tried a device again */
	let locked = $state(false);
	function pickAnswer(id: string) {
		// once answered correctly, every button keeps answering
		if (locked && !achieved.which) return;
		answer = id;
		locked = !achieved.which && !ANSWERS.find((a) => a.id === id)?.ok;
	}
	const MISSIONS = [
		{ id: 'bite', text: 'Make the shack safe on 20 m: get the common-mode current below the safe level of 20 mA.' },
		{ id: 'all', text: 'Find one setup that keeps all three bands below 20 mA.' },
		{ id: 'which', text: 'Try the devices, then answer the question below.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (band === 20 && ma < OK) achieved.bite = true;
		if (perBand.every((p) => p.ma < OK)) achieved.all = true;
		if (answer && ANSWERS.find((a) => a.id === answer)?.ok) achieved.which = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	// ── scene ──
	const FEED = { x: 380, y: 46 };
	const ENTRY = { x: 210, y: 196 };
	/** alongside: the coax drops a little at the feed point (where the devices sit), then runs back under the left leg */
	const RUN_Y = FEED.y + 44;
	const coaxPath = $derived(
		alongside
			? `M${FEED.x} ${FEED.y + 6} L${FEED.x} ${RUN_Y - 6} L${FEED.x - 14} ${RUN_Y} L280 ${RUN_Y} L260 150 L${ENTRY.x + 40} ${ENTRY.y} L${ENTRY.x} ${ENTRY.y} L120 ${ENTRY.y}`
			: `M${FEED.x} ${FEED.y + 6} L${FEED.x} ${ENTRY.y} L${ENTRY.x} ${ENTRY.y} L120 ${ENTRY.y}`
	);
	/** beads sit on the coax near the feed point: down the drop, or along the run under the leg */
	const beadRects = $derived(
		Array.from({ length: beads }, (_, i) =>
			alongside ? { x: FEED.x - 27 - i * 6.5, y: RUN_Y - 5, w: 5, h: 10 } : { x: FEED.x - 5, y: FEED.y + 38 + i * 7, w: 10, h: 6 }
		)
	);
	const glowW = $derived(Math.min(16, 1.5 + ma / 14));
	const fmtMa = (v: number) => (v >= 10 ? Math.round(v).toString() : v.toFixed(1));
</script>

<div class="sd">
	<div class="controls">
		<div class="grp">
			<span class="tiny muted">Band</span>
			<div class="seg" role="group" aria-label="Band">
				{#each BANDS as b (b)}<button class={{ on: band === b }} onclick={() => (band = b)}>{b} m</button>{/each}
			</div>
		</div>
		<div class="grp">
			<span class="tiny muted">At the antenna’s feed point</span>
			<div class="chips" role="group" aria-label="Device at the feed point">
				{#each FIXES as f (f.id)}
					<button class={['btn', 'small', fix === f.id ? 'primary' : 'ghost']} onclick={() => pick(f.id)}>{f.label}</button>
				{/each}
			</div>
		</div>
		<div class="row" style="--gap: 1rem">
			<span class="row beads" style="--gap: 0.3rem">
				<span class="small">Ferrite beads on the coax at the feed point:</span>
				<button class="btn small ghost" onclick={() => (beads = Math.max(0, beads - 1))} disabled={beads === 0} aria-label="One bead fewer">−</button>
				<b class="mono">{beads}</b>
				<button class="btn small ghost" onclick={() => (beads = Math.min(12, beads + 1))} disabled={beads === 12} aria-label="One bead more">+</button>
			</span>
			<label class="row tog" style="--gap: 0.35rem"><input type="checkbox" bind:checked={earth} /> <span class="small"><AbbrText text="Braid joined to an RF earth at the shack" interactive={false} /></span></label>
			<label class="row tog" style="--gap: 0.35rem"><input type="checkbox" bind:checked={alongside} /> <span class="small">Feeder runs alongside one leg</span></label>
		</div>
	</div>

	<div class="scene">
		<svg
			viewBox="0 0 600 250"
			class={{ narrow: narrow.on }}
			role="img"
			aria-label="Dipole fed with coax. {fmtMa(ma)} milliamps of common-mode current reach the shack on {band} metres."
		>
			<!-- ground and house -->
			<line x1="0" y1="232" x2="600" y2="232" class="ground" />
			<path d="M20 232 V150 L115 104 L210 150 V232 Z" class="house" />
			<text x="115" y="142" text-anchor="middle" class="tiny-t">the shack</text>
			<!-- mic and laptop (the radio is drawn over the end of the coax, further down) -->
			<path d="M70 208 V194 M64 188 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0" class={['mic', burn && 'hot']} />
			<rect x="34" y="196" width="26" height="14" rx="2" class={['laptop', glitch && 'hot']} />
			<line x1="30" y1="212" x2="64" y2="212" class={['laptop-b', glitch && 'hot']} />
			{#if burn}<text x="70" y="176" text-anchor="middle" class="zap">⚡</text>{/if}
			{#if glitch}<text x="47" y="190" text-anchor="middle" class="zap small-z">?!</text>{/if}
			<!-- mast and dipole -->
			<line x1={FEED.x + 8} y1={FEED.y + 4} x2={FEED.x + 8} y2="232" class="mast" />
			<line x1="250" y1={FEED.y} x2={FEED.x - 4} y2={FEED.y} class="arm" />
			<line x1={FEED.x + 4} y1={FEED.y} x2="510" y2={FEED.y} class="arm" />
			<rect x={FEED.x - 4} y={FEED.y - 4} width="8" height="8" class="insul" />
			<text x="300" y={FEED.y - 8} text-anchor="middle" class="tiny-t">dipole</text>
			<!-- common-mode glow on the outside of the coax -->
			<path d={coaxPath} class="glow" style="stroke-width: {glowW}px" />
			<path d={coaxPath} class="coax" />
			{#if narrow.on}
				<rect x="80" y="180" width="64" height="32" rx="4" class="radio" />
				<text x="112" y="202" text-anchor="middle" class="tiny-w">radio</text>
			{:else}
				<rect x="84" y="184" width="48" height="24" rx="3" class="radio" />
				<text x="108" y="200" text-anchor="middle" class="tiny-w">radio</text>
			{/if}
			<!-- feed-point device, on the first, vertical bit of the coax in both layouts -->
			{#if fix === 'current'}
				<circle cx={FEED.x} cy={FEED.y + 20} r="9" class="toroid" />
			{:else if fix === 'voltage1' || fix === 'voltage4'}
				<rect x={FEED.x - 10} y={FEED.y + 10} width="20" height="18" rx="3" class="vbox" />
			{:else if fix === 'ugly'}
				{#each [0, 1, 2, 3] as i (i)}<ellipse cx={FEED.x} cy={FEED.y + 14 + i * 5} rx="13" ry="4" class="coil" />{/each}
			{/if}
			{#if fix !== 'none'}
				<text x={FEED.x + 18} y={FEED.y + 25} class="tag">
					{narrow.on ? SHORT[fix] : fix === 'current' ? '1:1 current balun (ferrite ring)' : fix === 'ugly' ? 'ugly balun: coax coiled up' : SHORT[fix]}
				</text>
			{/if}
			{#each beadRects as b, i (i)}
				<rect x={b.x} y={b.y} width={b.w} height={b.h} rx="1.5" class="bead" />
			{/each}
			{#if earth}
				<line x1={ENTRY.x} y1={ENTRY.y} x2={ENTRY.x} y2="242" class="earthw" />
				<line x1={ENTRY.x - 9} y1="242" x2={ENTRY.x + 9} y2="242" class="earthw" />
				<line x1={ENTRY.x - 6} y1="246" x2={ENTRY.x + 6} y2="246" class="earthw" />
				<text x={ENTRY.x + 12} y={narrow.on ? 226 : 246} class="tag">RF earth</text>
			{/if}
			<!-- label for the glow -->
			{#if narrow.on}
				<line x1={alongside ? 300 : FEED.x} y1={alongside ? RUN_Y : 150} x2="400" y2="132" class="leader" />
				{#each ['common-mode', 'current on the', 'outside of', 'the braid'] as t, i (t)}
					<text x="404" y={118 + i * 22} class="tag">{t}</text>
				{/each}
			{:else}
				<line x1={alongside ? 300 : FEED.x} y1={alongside ? RUN_Y : 150} x2="452" y2="150" class="leader" />
				<text x="456" y="140" class="tag">common-mode</text>
				<text x="456" y="152" class="tag">current, on the</text>
				<text x="456" y="164" class="tag">outside of the braid</text>
			{/if}
		</svg>
	</div>

	<div class="status">
		<div class="big" aria-live="polite">
			<span class="k">Common-mode current reaching the shack on {band} <span class="nocase">m</span></span>
			<span class={['v', 'mono', ma < OK ? 'ok' : 'bad']}>{fmtMa(ma)} mA</span>
		</div>
		<ul class="symptoms small">
			<li class={{ on: burn }}>{burn ? '✗' : '✓ No'} <Abbr t="RF" /> burns from the microphone{burn ? '’s metal case' : ''}</li>
			<li class={{ on: glitch }}>{glitch ? '✗ Laptop glitches when you transmit' : '✓ Laptop works normally'}</li>
			<li class={['target', { on: ma >= OK }]}>{ma < OK ? '✓ Below the safe level of 20 mA: cured, with a margin' : '✗ Not yet below the safe level of 20 mA'}</li>
			<li>
				Noise on receive
				<span class="meter" aria-hidden="true"><span style="width: {noise * 100}%"></span></span>
			</li>
		</ul>
		<div class="bands small">
			<span class="tiny muted">Same setup on every band:</span>
			{#each perBand as p (p.b)}
				<span class={['chip', p.ma < OK ? 'ok' : 'bad']}>{p.b} m: {fmtMa(p.ma)} mA {p.ma < OK ? '✓' : '✗'}</span>
			{/each}
		</div>
	</div>
	{#if fix === 'ugly' && band !== 20}
		<p class="small note">
			{band === 80
				? 'This coil was wound for 20 m. On 80 m the frequency is lower, so the coil’s opposition to RF is too small to choke well.'
				: 'This coil was wound for 20 m. On 10 m the turns, lying side by side, act like a small capacitor: the RF jumps across them instead of going round the coil, so it chokes less.'}
		</p>
	{/if}
	{#if fix === 'voltage4'}
		<p class="small note">
			Also: with a 4:1 balun the <Abbr t="SWR" /> jumps to about 3:1. A 4:1 balun suits an antenna whose feed point is about 200 Ω, not this dipole.
		</p>
	{/if}
	{#if alongside && fix === 'current'}
		<p class="small note">
			The balun stops current at the feed point, but the feeder still picks up the dipole’s field all along its run. Lead it away at right angles.
		</p>
	{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	{#if achieved.bite}
		<div class="q">
			<p class="small"><b>Question:</b> which device at the feed point barely changed the common-mode current?</p>
			<div class="row" style="--gap: 0.35rem">
				{#each ANSWERS as a (a.id)}
					<button
						class={['btn', 'small', answer === a.id ? (a.ok ? 'ok' : 'primary') : 'ghost']}
						disabled={!achieved.which && locked && answer !== a.id}
						onclick={() => pickAnswer(a.id)}>{a.text}</button
					>
				{/each}
			</div>
			{#if answer}
				<p class={['tiny', ANSWERS.find((a) => a.id === answer)?.ok ? 'ok-t' : 'bad-t']} aria-live="polite">
					{#if ANSWERS.find((a) => a.id === answer)?.ok}
						Right. A voltage balun makes the two output voltages equal and opposite, but it does nothing to stop current on the outside of the
						braid. That takes a current balun: a choke.
					{:else}
						Not that one. Pick the devices one at a time and watch the current, then answer again.
						{tried.voltage1 ? '' : 'Have you tried the 1:1 voltage balun yet?'}
					{/if}
				</p>
			{/if}
		</div>
	{/if}
	<p class="tiny muted">
		Simplified model: the currents are made-up but realistic sizes, to show which cures work and why. In this model the microphone stops
		biting below 60 mA and the laptop settles below 30 mA; 20 mA leaves a margin and keeps the receive noise down.
	</p>
</div>

<style>
	.controls {
		display: grid;
		gap: 0.5rem;
	}
	.grp {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.seg {
		display: inline-flex;
		align-self: flex-start;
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
		padding: 0.3rem 0.8rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}
	.beads {
		flex-wrap: nowrap;
	}
	.scene svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		margin: 0.7rem 0 0.4rem;
	}
	.ground {
		stroke: var(--ok);
		stroke-width: 2;
	}
	.house {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.radio {
		fill: var(--ink-2);
	}
	.tiny-w {
		font: 700 8.5px var(--font-sans);
		fill: var(--surface);
	}
	.mic,
	.laptop,
	.laptop-b {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.mic.hot,
	.laptop.hot,
	.laptop-b.hot {
		stroke: var(--bad);
	}
	.zap {
		font: 800 16px var(--font-sans);
		fill: var(--bad);
	}
	.small-z {
		font-size: 11px;
	}
	.mast {
		stroke: var(--muted);
		stroke-width: 3;
	}
	.arm {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.insul {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.glow {
		fill: none;
		stroke: var(--series-2);
		stroke-opacity: 0.45;
		stroke-linejoin: round;
		stroke-linecap: round;
		transition: stroke-width 0.2s;
	}
	.coax {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 3.5;
		stroke-linejoin: round;
	}
	.toroid {
		fill: none;
		stroke: var(--ink);
		stroke-width: 5;
	}
	.vbox {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.coil {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.bead {
		fill: var(--ink);
	}
	.earthw {
		stroke: var(--ok);
		stroke-width: 2;
	}
	.leader {
		stroke: var(--series-2);
		stroke-width: 1;
		stroke-dasharray: 3 2;
	}
	.tag {
		font: 600 10px var(--font-sans);
		fill: var(--ink);
	}
	.tiny-t {
		font: 600 9.5px var(--font-sans);
		fill: var(--muted);
	}
	/* phones: the scene is shown at under half size, so its text is about twice as big */
	svg.narrow .tag {
		font-size: 21px;
	}
	svg.narrow .tiny-t {
		font-size: 19px;
	}
	svg.narrow .tiny-w {
		font-size: 18px;
	}
	svg.narrow .zap {
		font-size: 26px;
	}
	svg.narrow .small-z {
		font-size: 18px;
	}
	.status {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.4rem 1.2rem;
		align-items: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
	}
	.big {
		display: flex;
		flex-direction: column;
	}
	.k {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
		font-weight: 700;
		max-width: 16rem;
	}
	/* the heading is set in capitals, which would turn m (metres) into M (mega) */
	.nocase {
		text-transform: none;
	}
	.v {
		font-size: 1.5rem;
		font-weight: 800;
	}
	.v.ok {
		color: var(--ok);
	}
	.v.bad {
		color: var(--bad);
	}
	.symptoms {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.15rem;
	}
	.symptoms li {
		color: var(--ok);
	}
	.symptoms li.on {
		color: var(--bad);
		font-weight: 600;
	}
	.symptoms li.target {
		font-weight: 700;
	}
	.symptoms li:last-child {
		color: var(--ink-2);
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.meter {
		display: inline-block;
		width: 120px;
		height: 8px;
		border-radius: 4px;
		background: var(--surface-3);
		overflow: hidden;
	}
	.meter span {
		display: block;
		height: 100%;
		background: var(--series-2);
	}
	.bands {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
	}
	.note {
		background: var(--info-soft);
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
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
	.q {
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
		margin-top: 0.5rem;
	}
	.q p {
		margin: 0 0 0.4rem;
	}
	.ok-t {
		color: var(--ok);
		margin-top: 0.4rem !important;
	}
	.bad-t {
		color: var(--bad);
		margin-top: 0.4rem !important;
	}
	@media (max-width: 640px) {
		.status {
			grid-template-columns: 1fr;
		}
	}
	.tog {
		flex-wrap: nowrap;
	}
</style>
