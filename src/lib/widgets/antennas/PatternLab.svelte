<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { horizontalDipole, verticalDipole, peakOf, fieldDb } from '#lib/antennas/antennas-model';
	import { DB_RINGS, dbR, elevPoint, azPoint, elevationPath, azimuthPath, halfRing } from '#lib/antennas/antennas-draw';

	const w = useWidget();

	type Ant = 'iso' | 'hdip' | 'vdip';
	const ANTS: { id: Ant; name: string }[] = [
		{ id: 'hdip', name: 'Horizontal dipole' },
		{ id: 'vdip', name: 'Vertical dipole' },
		{ id: 'iso', name: 'Isotropic' }
	];
	const HEIGHTS = [
		{ h: 0.25, name: 'λ/4 high' },
		{ h: 0.5, name: 'λ/2 high' },
		{ h: 1, name: 'λ high' }
	];
	const DIRS: [number, string][] = [
		[0, 'N'],
		[45, 'NE'],
		[90, 'E'],
		[135, 'SE'],
		[180, 'S'],
		[225, 'SW'],
		[270, 'W'],
		[315, 'NW']
	];

	let ant = $state<Ant>('hdip');
	let h = $state(0.5);
	// start like the lesson's example (a wire running east–west), sliced low enough that the figure of eight is plain
	let wire = $state<'ns' | 'ew'>('ew');
	let elev = $state(10);
	let dir = $state<number | null>(null);

	const wireBearing = $derived(wire === 'ns' ? 0 : 90);
	const peaks = new Map<number, number>();
	const peakFor = (hh: number) => {
		if (!peaks.has(hh)) peaks.set(hh, peakOf((e) => horizontalDipole(e, 90, hh), 0, 90, 0.25).value);
		return peaks.get(hh)!;
	};
	const VPEAK = verticalDipole(0);

	/** dB relative to the antenna's strongest direction, at elevation el and compass bearing b */
	function db(el: number, b: number): number {
		if (ant === 'iso') return 0;
		if (ant === 'vdip') return fieldDb(verticalDipole(el), VPEAK, -40);
		return fieldDb(horizontalDipole(el, b - wireBearing, h), peakFor(h), -40);
	}
	/** elevation view, looking along the wire: the broadside plane */
	const elevDb = (el: number) => db(el <= 90 ? el : 180 - el, wireBearing + 90);

	// geometry
	const EW = 380;
	const ECX = 190;
	const ECY = 200;
	const ER = 150;
	const AW = 300;
	const ACX = 150;
	const ACY = 150;
	const AR = 116;

	const ESPOKES = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165].map((a) => elevPoint(ECX, ECY, ER, a));
	const EANGLES = [0, 15, 30, 45, 60, 75, 90].map((a) => {
		const [x, y] = elevPoint(ECX, ECY, ER + 13, a);
		return { a, x, y };
	});
	const ASPOKES = [0, 45, 90, 135, 180, 225, 270, 315].map((b) => azPoint(ACX, ACY, AR, b));
	const ACOMPASS = ([[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']] as [number, string][]).map(([b, s]) => {
		const [x, y] = azPoint(ACX, ACY, AR + 15, b);
		return { s, x, y };
	});

	// db() reads ant, h and wire, so these update whenever any of them change
	const elevLobe = $derived(elevationPath(elevDb, ECX, ECY, ER, 1));
	const azLobe = $derived(azimuthPath((b) => db(elev, b), ACX, ACY, AR, 2));
	const cursorDb = $derived(elevDb(elev));
	const cursorEnd = $derived(elevPoint(ECX, ECY, ER + 4, elev));
	const cursorDot = $derived(elevPoint(ECX, ECY, dbR(cursorDb, ER), elev));
	const dirDb = $derived(dir === null ? null : db(elev, dir));
	const dirEnd = $derived(dir === null ? null : azPoint(ACX, ACY, AR + 4, dir));
	const dirDot = $derived(dir === null || dirDb === null ? null : azPoint(ACX, ACY, dbR(dirDb, AR), dir));
	const horizon = $derived(ant !== 'hdip' ? ['any direction', 'any direction'] : wire === 'ns' ? ['E', 'W'] : ['S', 'N']);
	const dbText = (v: number) => (v <= -39.5 ? 'nothing (a null)' : `${v > -0.05 ? '0' : v.toFixed(1).replace('-', '−')} dB`);
	const dirName = (b: number) => DIRS.find(([d]) => d === b)?.[1] ?? `${b}°`;

	const wireEnds = $derived([azPoint(ACX, ACY, 18, wireBearing), azPoint(ACX, ACY, 18, wireBearing + 180)]);

	let dragging = false;
	function fromPointer(e: PointerEvent) {
		const svg = e.currentTarget as SVGSVGElement;
		const r = svg.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * EW - ECX;
		const y = ECY - ((e.clientY - r.top) / r.height) * (ECY + 34);
		let a = (Math.atan2(Math.max(y, 0), x) * 180) / Math.PI;
		if (a > 90) a = 180 - a;
		elev = Math.round(Math.min(90, Math.max(0, a)));
	}

	const MISSIONS = [
		{ id: 'broadside', text: 'Your dipole runs east–west. Click a direction where a distant station hears you best.' },
		{ id: 'thirty', text: 'With the dipole λ/2 high, put the elevation cursor on its strongest angle.' },
		{ id: 'low', text: 'Long-distance contacts need a low angle. Find the height that gives the lowest lobe and put the cursor on it.' },
		{ id: 'omni', text: 'Find a real antenna that is equally strong in every compass direction.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		const t: Record<string, boolean> = {
			broadside: ant === 'hdip' && wire === 'ew' && (dir === 0 || dir === 180) && db(elev, dir) > -30,
			thirty: ant === 'hdip' && h === 0.5 && Math.abs(elev - 30) <= 3,
			low: ant === 'hdip' && h === 1 && Math.abs(elev - 14.5) <= 3,
			omni: ant === 'vdip'
		};
		// the cursor missions count only once the cursor rests, so dragging past an angle does not tick them off
		const settle = setTimeout(() => {
			for (const k of Object.keys(t)) if (t[k] && !achieved[k]) achieved[k] = true;
			if (MISSIONS.every((m) => achieved[m.id])) w.complete();
		}, 450);
		return () => clearTimeout(settle);
	});

	/** broadside was clicked, but at an elevation where nothing leaves at all */
	const gap = $derived(!achieved.broadside && ant === 'hdip' && wire === 'ew' && (dir === 0 || dir === 180) && db(elev, dir) <= -30);
	const note = $derived.by(() => {
		if (ant === 'iso') return 'Isotropic: equally strong in every direction, a perfect sphere. True, but it can’t be built: it is the imaginary yardstick every real antenna is compared with.';
		if (ant === 'vdip') return 'A vertical dipole: the same doughnut stood on end. Equal all round the compass, strongest towards the horizon, nothing straight up.';
		if (h === 0.25) return 'Only λ/4 high: most of the signal goes almost straight up. Fine for nearby stations, poor for long distance.';
		if (h === 0.5) return 'λ/2 high: the main lobe leaves about 30° above the horizon, broadside to the wire. Nothing goes straight up.';
		return 'λ high: a low lobe near 15° (great for long distance), a second about 45–50° up, and a gap at 30°.';
	});
</script>

<div class="pl">
	<div class="row opts" style="--gap: .5rem">
		<div class="seg" role="group" aria-label="Antenna">
			{#each ANTS as a (a.id)}
				<button class={{ on: ant === a.id }} aria-pressed={ant === a.id} onclick={() => (ant = a.id)}>{a.name}</button>
			{/each}
		</div>
		{#if ant === 'hdip'}
			<div class="seg" role="group" aria-label="Height above ground">
				{#each HEIGHTS as x (x.h)}
					<button class={{ on: h === x.h }} aria-pressed={h === x.h} onclick={() => (h = x.h)}>{x.name}</button>
				{/each}
			</div>
			<div class="seg" role="group" aria-label="Direction the wire runs">
				<button class={{ on: wire === 'ns' }} aria-pressed={wire === 'ns'} onclick={() => (wire = 'ns')}>Wire N–S</button>
				<button class={{ on: wire === 'ew' }} aria-pressed={wire === 'ew'} onclick={() => (wire = 'ew')}>Wire E–W</button>
			</div>
		{/if}
	</div>

	<div class="views">
		<figure>
			<figcaption>From the side: elevation{ant === 'hdip' ? ', looking along the wire' : ''}</figcaption>
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<svg
				viewBox="0 0 {EW} {ECY + 34}"
				role="img"
				aria-label="Elevation pattern. Cursor at {elev} degrees above the horizon: {dbText(cursorDb)} compared with the strongest direction."
				onpointerdown={(e) => {
					dragging = true;
					(e.currentTarget as Element).setPointerCapture(e.pointerId);
					fromPointer(e);
				}}
				onpointermove={(e) => dragging && fromPointer(e)}
				onpointerup={() => (dragging = false)}
			>
				{#each ESPOKES as p, i (i)}<line x1={ECX} y1={ECY} x2={p[0]} y2={p[1]} class="spoke" />{/each}
				{#each DB_RINGS as d (d)}<path d={halfRing(ECX, ECY, dbR(d, ER))} class={['ring', d === 0 && 'outer']} />{/each}
				<path d={elevLobe} class="lobe" />
				<line x1={ECX - ER - 12} y1={ECY} x2={ECX + ER + 12} y2={ECY} class="ground" />
				{#each Array.from({ length: 28 }, (_, i) => ECX - ER - 8 + i * 12) as x (x)}<line x1={x} y1={ECY + 2} x2={x - 7} y2={ECY + 9} class="hatch" />{/each}
				{#each EANGLES as t (t.a)}<text x={t.x} y={t.y + 4} text-anchor={t.a === 90 ? 'middle' : 'start'} class="ang">{t.a}°</text>{/each}
				{#each DB_RINGS as d (d)}<text x={ECX - 4} y={ECY - dbR(d, ER) + 12} text-anchor="end" class="dbl">{d === 0 ? '0 dB' : d}</text>{/each}
				<text x={ECX + ER + 2} y={ECY + 26} text-anchor="end" class="hz">{horizon[0]} →</text>
				<text x={ECX - ER - 2} y={ECY + 26} class="hz">← {horizon[1]}</text>
				{#if ant === 'vdip'}<line x1={ECX} y1={ECY} x2={ECX} y2={ECY - 14} class="ant" />{:else}<circle cx={ECX} cy={ECY - 4} r="4" class="antd" />{/if}
				<line x1={ECX} y1={ECY} x2={cursorEnd[0]} y2={cursorEnd[1]} class="cursor" />
				<circle cx={cursorDot[0]} cy={cursorDot[1]} r="5" class="cdot" />
			</svg>
			<label class="cur">
				<span class="small">Elevation cursor: <b class="mono">{elev}°</b> above the horizon → <b class="mono">{dbText(cursorDb)}</b></span>
				<input type="range" min="0" max="90" step="0.5" bind:value={elev} aria-label="Elevation angle in degrees" />
			</label>
		</figure>

		<figure>
			<figcaption>From above: azimuth, sliced at {elev}° up</figcaption>
			<svg viewBox="0 0 {AW} {AW}" role="img" aria-label="Azimuth pattern seen from above at {elev} degrees elevation{dir !== null && dirDb !== null ? `; towards ${dirName(dir)}: ${dbText(dirDb)}` : ''}.">
				{#each ASPOKES as p, i (i)}<line x1={ACX} y1={ACY} x2={p[0]} y2={p[1]} class="spoke" />{/each}
				{#each DB_RINGS as d (d)}<circle cx={ACX} cy={ACY} r={dbR(d, AR)} class={['ring', d === 0 && 'outer']} />{/each}
				<path d={azLobe} class="lobe" />
				{#each ACOMPASS as c (c.s)}<text x={c.x} y={c.y + 5} text-anchor="middle" class="compass">{c.s}</text>{/each}
				{#each DB_RINGS as d (d)}<text x={ACX + 4} y={ACY - dbR(d, AR) + 12} class="dbl">{d === 0 ? '0 dB' : d}</text>{/each}
				{#if ant === 'hdip'}
					<line x1={wireEnds[0][0]} y1={wireEnds[0][1]} x2={wireEnds[1][0]} y2={wireEnds[1][1]} class="ant" />
				{:else}
					<circle cx={ACX} cy={ACY} r="4" class="antd" />
				{/if}
				{#if dirEnd && dirDot}
					<line x1={ACX} y1={ACY} x2={dirEnd[0]} y2={dirEnd[1]} class="cursor" />
					<circle cx={dirDot[0]} cy={dirDot[1]} r="5" class="cdot" />
				{/if}
			</svg>
			<div class="dirs" role="group" aria-label="Send towards">
				{#each DIRS as [b, s] (b)}
					<button class={['btn', 'small', dir === b && 'primary']} aria-pressed={dir === b} onclick={() => (dir = b)}>{s}</button>
				{/each}
			</div>
			<p class="small mono dirread" aria-live="polite">
				{#if dir !== null && dirDb !== null}Towards {dirName(dir)}, {elev}° up: {dbText(dirDb)}{:else}Click a direction to measure it.{/if}
			</p>
			{#if gap}<p class="small gap" aria-live="polite">Right way, wrong angle: almost nothing leaves at {elev}° up. Move the elevation cursor to where the lobe is.</p>{/if}
		</figure>
	</div>
	<p class="small note" aria-live="polite">{note}</p>
	<p class="tiny muted">0 dB is the antenna’s strongest direction. −3 dB is half the power, −10 dB a tenth, −20 dB a hundredth. Ground: perfect, like the sea.</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.opts {
		flex-wrap: wrap;
	}
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		gap: 2px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.86rem;
		font-weight: 700;
		padding: 0.35rem 0.65rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.views {
		display: grid;
		grid-template-columns: 1.25fr 1fr;
		gap: 1rem;
		margin-top: 0.6rem;
	}
	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	figcaption {
		font-weight: 700;
		font-size: 0.92rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		touch-action: none;
	}
	.spoke {
		stroke: var(--line);
		stroke-width: 1;
	}
	.ring {
		fill: none;
		stroke: var(--line);
		stroke-width: 1;
	}
	.ring.outer {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.lobe {
		fill: var(--series-soft);
		fill-opacity: 0.8;
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.ground {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.hatch {
		stroke: var(--line-strong);
		stroke-width: 1;
	}
	.ang,
	.dbl {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.dbl {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.hz,
	.compass {
		font: 800 13px var(--font-sans);
		fill: var(--ink-2);
	}
	.ant {
		stroke: var(--series-2);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.antd {
		fill: var(--ink);
	}
	.cursor {
		stroke: var(--accent);
		stroke-width: 2;
		stroke-dasharray: 5 3;
	}
	.cdot {
		fill: var(--accent);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.cur {
		display: flex;
		flex-direction: column;
	}
	.dirs {
		display: grid;
		grid-template-columns: repeat(8, 1fr);
		gap: 0.25rem;
	}
	.dirs .btn {
		padding-left: 0;
		padding-right: 0;
		justify-content: center;
	}
	.dirread {
		margin: 0.2rem 0 0;
	}
	.gap {
		margin: 0;
		background: var(--info-soft);
		padding: 0.35rem 0.55rem;
		border-radius: 6px;
	}
	.note {
		background: var(--info-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.3rem;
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
		.dirs {
			grid-template-columns: repeat(4, 1fr);
		}
	}
</style>
