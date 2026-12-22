<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { yagiDb } from '#lib/antennas/antennas-model';
	import { azimuthPath, azPoint, dbR, yagiElements } from '#lib/antennas/antennas-draw';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';

	const w = useWidget();

	const STATIONS = [
		{ id: 'A', name: 'Station A', bearing: 60, base: 10 },
		{ id: 'B', name: 'Station B', bearing: 200, base: 0 },
		{ id: 'N', name: 'Noisy station', bearing: 20, base: 15 }
	];

	let heading = $state(300);
	let frontPick = $state<1 | 2 | null>(null);
	let notes = $state<{ heading: number; level: number }[]>([]);
	let fbText = $state('');
	/** the verdict on the last Check; cleared as soon as the answer or the notes change */
	let fbResult = $state<{ ok: boolean; text: string } | null>(null);

	const norm = (b: number) => ((b % 360) + 360) % 360;
	const off = (a: number, b: number) => {
		const d = Math.abs(norm(a) - norm(b));
		return Math.min(d, 360 - d);
	};
	const level = (st: (typeof STATIONS)[number], hd: number) => st.base + Math.max(-40, yagiDb(st.bearing - hd));
	const levels = $derived(Object.fromEntries(STATIONS.map((s) => [s.id, level(s, heading)])) as Record<string, number>);

	const sUnits = (lv: number) => {
		if (lv >= 0.5) return `S9+${Math.round(lv)}`;
		const s = Math.max(1, Math.floor(9 + lv / 6 + 1e-9));
		return `S${s}`;
	};
	const signed = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;
	const dbTxt = (lv: number) => `${lv >= 0 ? '+' : '−'}${Math.abs(lv).toFixed(1)} dB`;
	/** bar width: S1 (−48 dB) … S9+30 */
	const barPct = (lv: number) => Math.max(0, Math.min(100, ((lv + 54) / 84) * 100));
	/** meter scale: each label sits at the level it names */
	const SCALE: [number, string][] = [
		[-48, 'S1'],
		[-36, 'S3'],
		[-24, 'S5'],
		[-12, 'S7'],
		[0, 'S9'],
		[10, '+10'],
		[20, '+20']
	];
	const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
	const compass = (b: number) => COMPASS[Math.round(norm(b) / 22.5) % 16];

	// map geometry
	const CX = 210;
	const CY = 210;
	const R = 140;
	const COMPASS_PTS = ([[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']] as [number, string][]).map(([b, s]) => {
		const [x, y] = azPoint(CX, CY, 198, b);
		return { s, x, y };
	});
	const STATION_PTS = STATIONS.map((s) => ({ ...s, p: azPoint(CX, CY, 168, s.bearing), q: azPoint(CX, CY, 150, s.bearing) }));
	const lobe = $derived(azimuthPath((b) => Math.max(-40, yagiDb(b - heading)), CX, CY, R, 2));
	const els = yagiElements(3, 0.62);
	const back = els[0].x - 12;
	const front = els[2].x + 12;
	const endXY = (x: number) => {
		const a = ((heading - 90) * Math.PI) / 180;
		return [CX + x * Math.cos(a), CY + x * Math.sin(a)];
	};

	const MISSIONS = [
		{ id: 'front', text: 'Which end is the front? Pick the correct answer below.' },
		{ id: 'pointA', text: 'Turn the beam to point at station A.' },
		{ id: 'nullN', text: 'Listen to B at S8 or better, with the noisy station at least 20 dB weaker than when you face it.' },
		{ id: 'fb', text: 'Measure the front-to-back ratio: note A’s reading facing it, then facing exactly away, and type the difference.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	function tick(t: Record<string, boolean>) {
		for (const k of Object.keys(t)) if (t[k] && !achieved[k]) achieved[k] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	}
	$effect(() => tick({ front: frontPick === 2, fb: fbResult?.ok === true }));
	$effect(() => {
		// count only where the rotator stops, so swinging past a heading does not tick it off
		const t = { pointA: off(heading, 60) <= 10, nullN: levels.B >= -6 && yagiDb(20 - heading) <= -20 };
		const settle = setTimeout(() => tick(t), 450);
		return () => clearTimeout(settle);
	});

	/** numbered circles until the front is found, then "back" and "front" tags a little further out */
	const ends = $derived(
		(achieved.front
			? [
					{ t: 'back', r: back - 30 },
					{ t: 'front', r: front + 30 }
				]
			: [
					{ t: '1', r: back - 8 },
					{ t: '2', r: front + 8 }
				]
		).map((e) => ({ ...e, xy: endXY(e.r) }))
	);

	const frontNote = $derived(notes.find((n) => off(n.heading, 60) <= 3));
	const backNote = $derived(notes.find((n) => off(n.heading, 240) <= 3));
	function note() {
		notes = [...notes.filter((n) => n.heading !== heading), { heading, level: levels.A }].slice(-4);
		fbResult = null;
	}
	function checkFb() {
		fbResult = judgeFb();
	}
	function judgeFb(): { ok: boolean; text: string } {
		const no = (text: string) => ({ ok: false, text });
		if (!frontNote) return no('First note A’s reading with the beam facing it (60°, within 3°).');
		if (!backNote) return no('Now face exactly away from A (240°, within 3°) and note the reading again.');
		const read = readNumber(fbText, 'dB');
		if (read.value === null) return no(fbText.trim() ? 'I can’t check that yet: type the difference as a number of decibels.' : 'Type the difference in the box first.');
		const ratio = frontNote.level - backNote.level;
		if (Math.abs(read.value - ratio) <= 1.5)
			return {
				ok: true,
				text: `Yes: ${signed(frontNote.level)} − (${signed(backNote.level)}) = ${ratio.toFixed(1)} dB. That is about 4 S-units: signals from behind are over 200 times weaker.`
			};
		if (Math.abs(read.value + ratio) <= 1.5) return no('Right size, wrong sign: take the back reading away from the front reading (front − back).');
		return no('Not quite: subtract the back reading from the front reading, in dB.');
	}
</script>

<div class="yr">
	<div class="grid">
		<svg viewBox="0 0 420 420" role="img" aria-label="Map seen from above. The beam points {heading} degrees ({compass(heading)}).{achieved.front ? '' : ' Its pattern is hidden until you pick the front end.'} Station A at 60 degrees reads {sUnits(levels.A)}, station B at 200 degrees reads {sUnits(levels.B)}, the noisy station at 20 degrees reads {sUnits(levels.N)}.">
			{#each [0, -10, -20] as d (d)}<circle cx={CX} cy={CY} r={dbR(d, R)} class={['ring', d === 0 && 'outer']} />{/each}
			<text x={CX + 4} y={CY - dbR(-10, R) + 12} class="dbl">−10 dB</text>
			<text x={CX + 4} y={CY - dbR(-20, R) + 12} class="dbl">−20</text>
			{#each COMPASS_PTS as c (c.s)}<text x={c.x} y={c.y + 5} text-anchor="middle" class="compass">{c.s}</text>{/each}
			{#if achieved.front}
				<path d={lobe} class="lobe" />
			{:else}
				<text x="8" y="398" class="dbl">Pattern hidden until</text>
				<text x="8" y="412" class="dbl">you find the front</text>
			{/if}
			{#each STATION_PTS as s (s.id)}
				<line x1={CX} y1={CY} x2={s.q[0]} y2={s.q[1]} class="ray" />
				<path d="M{s.p[0]} {s.p[1] - 10} l7 14 h-14 z" class={['tower', s.id === 'N' && 'noisy']} />
				<text x={s.p[0]} y={s.p[1] + 20} text-anchor="middle" class="st">{s.id === 'N' ? 'Noisy' : s.id} · {s.bearing}°</text>
			{/each}
			<g transform="translate({CX} {CY}) rotate({heading - 90})">
				<line x1={back} y1="0" x2={front} y2="0" class="boom" />
				{#each els as e (e.x)}
					{#if e.role === 'driven'}
						<line x1={e.x} y1={-e.half} x2={e.x} y2="-3" class="el driven" />
						<line x1={e.x} y1="3" x2={e.x} y2={e.half} class="el driven" />
					{:else}
						<line x1={e.x} y1={-e.half} x2={e.x} y2={e.half} class="el" />
					{/if}
				{/each}
			</g>
			{#each ends as e (e.t)}
				{#if e.t.length === 1}
					<circle cx={e.xy[0]} cy={e.xy[1]} r="11" class="endc" />
				{:else}
					<rect x={e.xy[0] - e.t.length * 4 - 7} y={e.xy[1] - 10} width={e.t.length * 8 + 14} height="20" rx="10" class={['endc', e.t === 'front' && 'front']} />
				{/if}
				<text x={e.xy[0]} y={e.xy[1] + 5} text-anchor="middle" class="endt">{e.t}</text>
			{/each}
		</svg>

		<div class="side">
			<div class="meters" aria-live="polite">
				{#each STATIONS as s (s.id)}
					<div class="meter">
						<div class="mh"><b>{s.name}</b><span class="mono">{sUnits(levels[s.id])}</span></div>
						<div class="track"><div class={['fill', s.id === 'N' && 'noisy']} style="width: {barPct(levels[s.id])}%"></div></div>
					</div>
				{/each}
				<div class="scale tiny mono" aria-hidden="true">
					{#each SCALE as [lv, t] (t)}<span style="left: {barPct(lv)}%">{t}</span>{/each}
				</div>
				<p class="tiny muted">Each S-unit is 6 dB, four times the power. Above S9 the meter counts dB over S9.</p>
			</div>

			<label class="hd">
				<span class="small">Rotator: beam points <b class="mono">{heading}° ({compass(heading)})</b></span>
				<input type="range" min="0" max="359" step="1" bind:value={heading} aria-label="Beam heading in degrees" />
			</label>
			<div class="row" style="--gap: .35rem">
				<button class="btn small" onclick={() => (heading = norm(heading - 5))}>⟲ 5°</button>
				<button class="btn small" onclick={() => (heading = norm(heading - 1))}>⟲ 1°</button>
				<button class="btn small" onclick={() => (heading = norm(heading + 1))}>1° ⟳</button>
				<button class="btn small" onclick={() => (heading = norm(heading + 5))}>5° ⟳</button>
			</div>

			{#if !achieved.front}
				<div class="ask">
					<p class="small">
						The boom ends are marked 1 and 2. Which end faces the way the beam sends best? Work it out from the element lengths: the pattern
						appears once you have answered.
					</p>
					<div class="row" style="--gap: .4rem">
						<button class="btn small" onclick={() => (frontPick = 1)}>End 1 is the front</button>
						<button class="btn small" onclick={() => (frontPick = 2)}>End 2 is the front</button>
					</div>
					{#if frontPick === 1}<p class="small wrong">No: end 1 has the longest element, the reflector. It sits at the back.</p>{/if}
				</div>
			{:else}
				<p class="small good">
					Right: end 2, now tagged “front”, has the shortest element, the <b>director</b>. The longest, the <b>reflector</b>, is at the back. Only
					the middle one, the <b>driven element</b>, is fed. The map now shows the beam’s pattern.
				</p>
			{/if}

			<div class="fb">
				<button class="btn small" onclick={note}>Note A’s reading</button>
				{#if notes.length}
					<ul class="notes small mono">
						{#each notes as n (n.heading)}<li>facing {n.heading}°: A reads {sUnits(n.level)} ({dbTxt(n.level)})</li>{/each}
					</ul>
				{/if}
				<div class="row" style="--gap: .35rem">
					<label class="small" for="yr-fb">Front-to-back ratio</label>
					<input
						id="yr-fb"
						class="num mono"
						inputmode="decimal"
						autocomplete="off"
						bind:value={fbText}
						oninput={() => (fbResult = null)}
						onkeydown={(e) => e.key === 'Enter' && checkFb()}
						aria-label="Front-to-back ratio in dB"
					/>
					<span class="small">dB</span>
					<button class="btn small primary" onclick={checkFb}>Check</button>
					<NumberNote text={fbText} unit="dB" />
				</div>
				{#if fbResult}<p class={['small', fbResult.ok ? 'good' : 'wrong']} aria-live="polite">{fbResult.text}</p>{/if}
			</div>
		</div>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	{#if achieved.nullN && !achieved.fb}
		<p class="small aha">The noisy station sits right behind the beam, where the Yagi is deaf. A beam helps you hear as much as it helps you be heard.</p>
	{/if}
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		gap: 1rem;
		align-items: start;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.ring {
		fill: none;
		stroke: var(--line);
	}
	.ring.outer {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.dbl {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.compass {
		font: 800 15px var(--font-sans);
		fill: var(--ink-2);
	}
	.lobe {
		fill: var(--series-soft);
		fill-opacity: 0.8;
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.ray {
		stroke: var(--muted);
		stroke-dasharray: 2 5;
	}
	.tower {
		fill: var(--ink);
	}
	.tower.noisy {
		fill: var(--bad);
	}
	.st {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.boom {
		stroke: var(--line-strong);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.el {
		stroke: var(--ink);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.el.driven {
		stroke: var(--series-2);
	}
	.endc {
		fill: var(--surface);
		stroke: var(--accent);
		stroke-width: 2.5;
	}
	.endc.front {
		fill: var(--accent-soft);
	}
	.endt {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.meters {
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
	}
	.meters .muted {
		color: color-mix(in srgb, var(--night-ink) 70%, transparent);
		margin: 0.3rem 0 0;
	}
	.meter {
		margin-bottom: 0.4rem;
	}
	.mh {
		display: flex;
		justify-content: space-between;
		font-size: 0.85rem;
	}
	.mh span {
		color: var(--glow);
		font-weight: 800;
	}
	.track {
		height: 10px;
		border-radius: 5px;
		background: color-mix(in srgb, var(--night-ink) 15%, transparent);
		overflow: hidden;
		margin-top: 2px;
	}
	.fill {
		height: 100%;
		background: var(--glow);
	}
	.fill.noisy {
		background: repeating-linear-gradient(45deg, var(--bad) 0 5px, color-mix(in srgb, var(--bad) 60%, transparent) 5px 9px);
	}
	.scale {
		position: relative;
		height: 1.4em;
		color: color-mix(in srgb, var(--night-ink) 70%, transparent);
	}
	.scale span {
		position: absolute;
		transform: translateX(-50%);
	}
	.hd {
		display: flex;
		flex-direction: column;
	}
	.ask,
	.fb {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.65rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.ask p {
		margin: 0;
	}
	.num {
		width: 4.5rem;
		font-size: 1rem;
		padding: 0.2rem 0.4rem;
		border: 1px solid var(--line-strong);
		border-radius: 6px;
		background: var(--surface);
		color: var(--ink);
	}
	.notes {
		margin: 0;
		padding-left: 1.1rem;
	}
	.good {
		background: var(--ok-soft);
		padding: 0.4rem 0.6rem;
		border-radius: var(--radius-sm);
		margin: 0;
	}
	.wrong {
		background: var(--bad-soft);
		padding: 0.4rem 0.6rem;
		border-radius: var(--radius-sm);
		margin: 0;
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
	.aha {
		background: var(--ok-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
