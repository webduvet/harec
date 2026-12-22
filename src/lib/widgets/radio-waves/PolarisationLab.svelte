<script lang="ts">
	import { onMount } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const DEG = Math.PI / 180;

	interface Contact {
		title: string;
		story: string;
		/** angle of the arriving electric field from vertical, degrees; null = mixed (via the ionosphere) */
		tx: number | null;
		goal: string;
		aha: string;
	}
	const CONTACTS: Contact[] = [
		{
			title: 'A local FM repeater',
			story: 'A repeater (a relay station on a hilltop) with a vertical antenna, in line of sight of you. Turn your antenna to get the strongest signal.',
			tx: 0,
			goal: 'Get at least 97 % and hold it for a moment.',
			aha: 'Vertical to vertical: you match its polarisation, so you get it all.'
		},
		{
			title: 'The same repeater',
			story: 'Same repeater, same vertical antenna. Now find the angle where the signal almost vanishes.',
			tx: 0,
			goal: 'Get the meter down to 3 % or less.',
			aha: 'At right angles, “cross-polarised”: on a clean line-of-sight path you receive almost nothing.'
		},
		{
			title: 'A VHF SSB station',
			story: 'A station 40 km away on the 2 m band, using single sideband with a horizontal antenna, in line of sight. Line up for the strongest signal.',
			tx: 90,
			goal: 'Get at least 97 % and hold it for a moment.',
			aha: 'Horizontal to horizontal. Long-distance SSB and CW on VHF and UHF mostly use horizontal antennas.'
		},
		{
			title: 'An HF station far away',
			story: 'A signal from 2000 km away, bent back down by the ionosphere. Try different angles and watch the meter for a few seconds.',
			tx: null,
			goal: 'Try angles at least 30° apart and watch the meter; then answer the question that appears.',
			aha: 'No single angle wins: the ionosphere turns the wave into a changing mix of vertical and horizontal, so on HF sky-wave the antenna’s angle matters much less.'
		}
	];

	let idx = $state(0);
	let solved = $state<boolean[]>([false, false, false, false]);
	/** where your antenna starts in each contact: never already right, so every contact needs a turn */
	const START = [60, 0, 30, 45];
	let rx = $state(START[0]); // your antenna, degrees from vertical
	let moved = $state(false); // has the student turned the antenna in this contact?
	let now = $state(0); // seconds since mount (drives the animation)
	const c = $derived(CONTACTS[idx]);

	// contact 4: an ellipse (axes 1 and 0.45) whose tilt wanders round, one turn every 9 s
	const AXIS_B = 0.45;
	let t4 = $state(0); // time spent in contact 4
	const tilt = $derived(((t4 / 9) * 360 + 20) % 180);
	const power = $derived.by(() => {
		if (c.tx !== null) return Math.cos((rx - c.tx) * DEG) ** 2;
		const d = (rx - tilt) * DEG;
		return Math.cos(d) ** 2 + AXIS_B * AXIS_B * Math.sin(d) ** 2;
	});
	let history: { t: number; p: number }[] = [];
	let avg = $state<number | null>(null);
	let answer = $state<null | 'one' | 'none'>(null);
	// contact 4: the range of angles tried
	let lo4 = $state(START[3]);
	let hi4 = $state(START[3]);
	const tried = $derived(hi4 - lo4 >= 30);
	function turn(a: number) {
		rx = Math.max(0, Math.min(180, a));
		moved = true;
	}
	$effect(() => {
		if (idx !== 3) return;
		const a = rx;
		if (a < lo4) lo4 = a;
		if (a > hi4) hi4 = a;
	});

	// hold-for-a-moment check for contacts 1 and 3 (only once the student has turned the antenna in this contact)
	let holding = $state(false);
	$effect(() => {
		void rx;
		holding = false;
		if (solved[idx] || c.tx === null || !moved) return;
		const id = setTimeout(() => (holding = true), 700);
		return () => clearTimeout(id);
	});
	$effect(() => {
		if (solved[idx]) return;
		const ok =
			idx === 0 || idx === 2 ? holding && power >= 0.97 : idx === 1 ? moved && power <= 0.03 : answer === 'none';
		if (ok) solved[idx] = true;
	});
	$effect(() => {
		if (solved.every(Boolean)) w.complete();
	});

	onMount(() => {
		let raf = 0;
		let last = performance.now();
		let visible = true;
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(root!);
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const tick = (ms: number) => {
			// all four contacts solved: nothing left to animate
			if (solved.every(Boolean)) return;
			const dt = Math.min(0.1, (ms - last) / 1000);
			last = ms;
			if (visible) {
				if (!still) now += dt;
				if (idx === 3) {
					t4 += dt;
					history.push({ t: t4, p: power });
					history = history.filter((h) => h.t > t4 - 5);
					avg = t4 > 1 ? history.reduce((s, h) => s + h.p, 0) / history.length : null;
				}
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
		};
	});
	let root = $state<HTMLElement>();

	function next() {
		if (idx < 3) idx++;
		rx = START[idx];
		moved = false;
		history = [];
		avg = null;
	}

	// drawing
	const CX = 150;
	const CY = 150;
	const R = 104;
	const along = (deg: number, len: number) => [CX + len * Math.sin(deg * DEG), CY - len * Math.cos(deg * DEG)] as const;
	const swing = $derived(Math.cos(now * 2 * Math.PI * 0.8)); // the field swinging to and fro (slowed right down)
	const eTip = $derived.by(() => {
		if (c.tx !== null) return along(c.tx, swing * R * 0.86);
		const a = R * 0.86;
		const ph = now * 2 * Math.PI * 0.8;
		const u = a * Math.cos(ph);
		const v = a * AXIS_B * Math.sin(ph);
		const s = Math.sin(tilt * DEG);
		const k = Math.cos(tilt * DEG);
		return [CX + u * s + v * k, CY - u * k + v * s] as const;
	});
	const ellipse = $derived(`rotate(${tilt} ${CX} ${CY})`);
	const [rxA, ryA] = $derived(along(rx, R * 0.95));
	const [rxB, ryB] = $derived(along(rx + 180, R * 0.95));
	const word = $derived(power >= 0.9 ? 'strong' : power >= 0.5 ? 'good' : power >= 0.2 ? 'weak' : power >= 0.04 ? 'very weak' : 'almost nothing');
	const angleText = (a: number) => (a === 0 ? 'vertical' : a === 90 ? 'horizontal' : a === 180 ? 'vertical (upside down)' : `${a}° from vertical`);
</script>

<div class="pl" bind:this={root}>
	<div class="card-s">
		<p class="eyebrow">Contact {idx + 1} of 4 · <AbbrText text={c.title} /></p>
		<p class="small story"><AbbrText text={c.story} /></p>
		<p class="small goal"><b>Goal:</b> {c.goal}</p>
	</div>

	<div class="lab-grid">
		<figure>
			<figcaption class="tiny muted">Looking along the path, towards the other station</figcaption>
			<svg viewBox="0 0 300 300" role="img" aria-label="The arriving electric field is {c.tx === null ? 'a turning ellipse' : angleText(c.tx)}; your antenna is {angleText(rx)}. Received power {Math.round(power * 100)} percent.">
				<defs>
					<marker id="pl-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto">
						<path d="M0 0L10 5L0 10z" class="ehead" />
					</marker>
				</defs>
				<circle cx={CX} cy={CY} r={R + 14} class="ring" />
				<text x={CX} y="22" text-anchor="middle" class="ref">up</text>
				<line x1={CX} y1="28" x2={CX} y2="36" class="refl" />
				<line x1="30" y1={CY + R + 26} x2="270" y2={CY + R + 26} class="ground" />
				<text x="272" y={CY + R + 22} text-anchor="end" class="ref">ground</text>
				<!-- arriving field: the line (or ellipse) it swings along, and the field right now -->
				{#if c.tx !== null}
					{const [a1, b1] = $derived(along(c.tx, R * 0.86))}
					{const [a2, b2] = $derived(along(c.tx + 180, R * 0.86))}
					<line x1={a1} y1={b1} x2={a2} y2={b2} class="eline" />
				{:else}
					<ellipse cx={CX} cy={CY} rx={R * 0.86 * AXIS_B} ry={R * 0.86} transform={ellipse} class="eline" />
				{/if}
				{#if Math.hypot(eTip[0] - CX, eTip[1] - CY) > 10}
					<line x1={CX} y1={CY} x2={eTip[0]} y2={eTip[1]} class="evec" marker-end="url(#pl-head)" />
				{/if}
				<!-- your antenna -->
				<line x1={rxA} y1={ryA} x2={rxB} y2={ryB} class="rod" />
				<circle cx={rxA} cy={ryA} r="5" class="cap" />
				<circle cx={rxB} cy={ryB} r="5" class="cap" />
				<circle cx={CX} cy={CY} r="4" class="hub" />
			</svg>
			<p class="tiny legend">
					<!-- each swatch stays on the same line as the first word of its label -->
					<span class="key"><span class="nb"><span class="sw e"></span> electric</span> field arriving{c.tx === null ? ' (its shape keeps turning)' : ''}</span>
					<span class="key"><span class="nb"><span class="sw r"></span> your</span> antenna</span>
				</p>
		</figure>

		<div class="side">
			<div class="meter" aria-live="polite">
				<span class="small">Received power (% of the best possible)</span>
				<div class="bar">
					<span class="fill" style="width: {power * 100}%"></span>
					{#if c.tx === null && avg !== null}
						<span class="avg" style="left: {avg * 100}%" title="Average over the last 5 seconds"></span>
					{/if}
				</div>
				<p class="readout"><span class="mono big">{Math.round(power * 100)} %</span> <span class="word">{word}</span></p>
				{#if c.tx === null && avg !== null}
					<p class="tiny muted">Black mark on the bar: average over the last 5 s = {Math.round(avg * 100)} %</p>
				{/if}
			</div>
			<label class="ang">
				<span class="small">Your antenna: <b>{angleText(rx)}</b></span>
				<input type="range" min="0" max="180" step="1" bind:value={rx} oninput={() => (moved = true)} aria-label="Angle of your antenna from vertical, in degrees" />
				<span class="tiny muted scale"><span>vertical</span><span>horizontal</span><span>vertical</span></span>
			</label>
			<div class="row" style="--gap: 0.4rem">
				<button class="btn small" onclick={() => turn(rx - 5)} disabled={rx <= 0} aria-label="Turn your antenna 5° anticlockwise">⟲ 5°</button>
				<button class="btn small" onclick={() => turn(rx + 5)} disabled={rx >= 180} aria-label="Turn your antenna 5° clockwise">⟳ 5°</button>
			</div>
			{#if idx === 3 && !solved[3] && !(t4 > 6 && tried)}
				<p class="tiny muted">{tried ? 'Keep watching the meter for a few seconds…' : `Angles tried so far span ${hi4 - lo4}°: turn your antenna through at least 30°.`}</p>
			{/if}
			{#if idx === 3 && t4 > 6 && tried && !solved[3]}
				<div class="ask">
					<p class="small"><b>Is there one angle that always gives the best signal?</b></p>
					<div class="row" style="--gap: 0.4rem">
						<button class="btn small" onclick={() => (answer = 'one')}>Yes: find it and leave it there</button>
						<button class="btn small" onclick={() => (answer = 'none')}>No: the best angle keeps changing</button>
					</div>
					{#if answer === 'one'}<p class="small bad">Leave the antenna at one angle and watch the meter: it rises and falls as the field’s shape turns.</p>{/if}
				</div>
			{/if}
			{#if solved[idx]}
				<p class="small good">✓ <AbbrText text={c.aha} /></p>
				{#if idx < 3}<button class="btn small primary" onclick={next}>Next contact →</button>{/if}
			{/if}
		</div>
	</div>

	<p class="tiny muted progress">
		Contacts solved: {#each solved as s, i (i)}<span class={['chip', s && 'ok']}>{s ? '✓' : '○'} {i + 1}</span>{/each}
	</p>
</div>

<style>
	.card-s {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
		margin-bottom: 0.7rem;
	}
	.card-s p {
		margin: 0.15rem 0;
	}
	.lab-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
		gap: 1rem;
		align-items: start;
	}
	figure {
		margin: 0;
	}
	svg {
		width: 100%;
		max-width: 320px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.ring {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.ref {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.refl {
		stroke: var(--muted);
	}
	.ground {
		stroke: var(--line-strong);
		stroke-width: 3;
	}
	.eline {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
		stroke-dasharray: 5 4;
		opacity: 0.7;
	}
	.evec {
		stroke: var(--series);
		stroke-width: 3.5;
	}
	.ehead {
		fill: var(--series);
	}
	.rod {
		stroke: var(--ink);
		stroke-width: 7;
		stroke-linecap: round;
		opacity: 0.9;
	}
	.cap {
		fill: var(--ink);
	}
	.hub {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		justify-content: center;
		margin: 0.3rem 0 0;
	}
	.nb {
		white-space: nowrap;
	}
	.sw {
		display: inline-block;
		width: 18px;
		vertical-align: middle;
		margin-right: 0.15rem;
	}
	.sw.e {
		border-top: 3px dashed var(--series);
	}
	.sw.r {
		border-top: 6px solid var(--ink);
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.bar {
		position: relative;
		height: 18px;
		background: var(--surface-3);
		border-radius: 9px;
		margin-top: 0.3rem;
	}
	.fill {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		border-radius: 9px;
		background: var(--ok);
		transition: width 0.12s;
	}
	.avg {
		position: absolute;
		top: -5px;
		bottom: -5px;
		width: 3px;
		margin-left: -1.5px;
		background: var(--ink);
	}
	.readout {
		margin: 0.3rem 0 0;
	}
	.big {
		font-size: 1.4rem;
		font-weight: 800;
	}
	.word {
		font-weight: 700;
		color: var(--ink-2);
	}
	.ang {
		display: flex;
		flex-direction: column;
	}
	.scale {
		display: flex;
		justify-content: space-between;
	}
	.ask {
		padding: 0.6rem 0.8rem;
		border: 1px dashed var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.ask p {
		margin: 0 0 0.4rem;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
		margin: 0;
	}
	.bad {
		color: var(--bad);
		margin: 0.4rem 0 0 !important;
	}
	.progress {
		display: flex;
		gap: 0.3rem;
		align-items: center;
		flex-wrap: wrap;
		margin: 0.8rem 0 0;
	}
	@media (max-width: 640px) {
		.lab-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
