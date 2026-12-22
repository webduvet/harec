<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { ifOf } from '#lib/radio/receivers-maths';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const IF = 455; // kHz
	/** half the IF filter's width: it passes 455 kHz ± 1.5 kHz, a 3 kHz slot wide enough for voice or data */
	const HALF = 1.5;
	const MIN = 6400;
	const MAX = 7800;
	const STATIONS = [
		{ id: 'A', f: 7030, mode: 'CW', what: 'Morse code', h: 42 },
		{ id: 'B', f: 7074, mode: 'data', what: 'data tones', h: 32 },
		{ id: 'C', f: 7120, mode: 'SSB', what: 'someone talking', h: 52 },
		{ id: 'D', f: 7175, mode: 'SSB', what: 'a different voice', h: 46 }
	];

	let lo = $state(7400); // kHz
	let typed = $state('');
	/** the last sum check, with the LO and text it was made at: changing either clears the verdict */
	let checked = $state<{ lo: number; typed: string; ok: boolean; hint: string } | null>(null);
	const sumResult = $derived(checked && checked.lo === lo && checked.typed === typed ? checked : null);

	const mhz = (k: number) => (k / 1000).toFixed(3);
	const diffs = $derived(STATIONS.map((s) => ({ ...s, d: ifOf(lo, s.f) })));
	const tuned = $derived(diffs.find((s) => Math.abs(s.d - IF) <= HALF) ?? null);
	const nearest = $derived([...diffs].sort((a, b) => Math.abs(a.d - IF) - Math.abs(b.d - IF))[0]);

	// top panel: 6.4–7.8 MHz; bottom: differences 0–1000 kHz and sums 13.4–15.0 MHz.
	// The drawing is as wide as its box (1 unit = 1 px), so text stays readable on a phone;
	// on narrow screens the sums panel moves under the differences.
	let cw = $state(640);
	const VW = $derived(Math.max(280, Math.min(640, Math.round(cw))));
	const narrow = $derived(VW < 520);
	const R = $derived(VW - 30);
	const D_END = $derived(narrow ? R : R - 160);
	const S0 = $derived(narrow ? 30 : R - 120);
	const X1 = $derived((f: number) => 30 + ((f - MIN) / (MAX - MIN)) * (R - 30));
	const X2 = $derived((d: number) => 30 + (d / 1000) * (D_END - 30));
	const X3 = $derived((s: number) => S0 + ((s - 13400) / 1600) * (R - S0));
	const TOP = 112;
	const BOT = 272;
	const SUMB = $derived(narrow ? BOT + 96 : BOT);
	const H = $derived(narrow ? SUMB + 34 : 300);

	/** raise a letter when it would sit on top of its neighbour */
	function stagger(xs: { id: string; x: number }[]) {
		const out: Record<string, number> = {};
		const sorted = [...xs].sort((a, b) => a.x - b.x);
		sorted.forEach((p, i) => (out[p.id] = i > 0 && p.x - sorted[i - 1].x < 14 && !out[sorted[i - 1].id] ? 13 : 0));
		return out;
	}
	const lift = $derived(stagger(diffs.map((s) => ({ id: s.id, x: X2(s.d) }))));
	// on a phone the bars are a few pixels apart: put the letters in two fixed rows above the tallest bar
	const ROW: Record<string, number> = { A: 0, B: 1, C: 0, D: 1 };
	const topY = (s: { id: string; h: number }) => (narrow ? TOP - 58 - ROW[s.id] * 12 : TOP - s.h - 5);
	const botY = (s: { id: string; h: number }) => (narrow ? BOT - 58 - ROW[s.id] * 12 : BOT - s.h - 5 - lift[s.id]);
	const loLabelRight = $derived(X1(lo) < R - 100);

	function nudge(k: number) {
		lo = Math.max(MIN, Math.min(MAX, lo + k));
	}

	/** what to say about a readable but wrong sum (all in MHz) */
	function sumHint(v: number, station: number) {
		const want = (lo + station) / 1000;
		if (Math.abs(v - want * 1000) <= 1.1) return 'That is the sum in kHz. This box wants MHz: move the decimal point three places.';
		if (Math.abs(v - ifOf(lo, station) / 1000) <= 0.0011) return 'That is the difference, the IF. The sum is the two added together.';
		if (Math.abs(v - want) <= 0.06) return 'Very close. Give it to the nearest kilohertz: three decimals in MHz.';
		return 'Not quite: add the LO and the station’s frequency, both in MHz.';
	}

	function checkSum(e: SubmitEvent) {
		e.preventDefault();
		if (!tuned || !typed.trim()) return;
		const v = readNumber(typed, 'MHz').value;
		const ok = v !== null && Math.abs(v - (lo + tuned.f) / 1000) <= 0.0011;
		const hint = ok ? '' : v === null ? 'Not checked: I could not read that as a number in MHz.' : sumHint(v, tuned.f);
		checked = { lo, typed, ok, hint };
		if (ok) achieved.sum = true;
	}

	const MISSIONS = [
		{ id: 'c-above', text: 'Tune in station C with the LO above it.', test: () => lo === 7575 },
		{ id: 'a', text: 'Now tune in station A, again by moving only the LO.', test: () => lo === 7485 || lo === 6575 },
		{ id: 'c-below', text: 'Find a second LO setting, below the band this time, that also tunes in C.', test: () => lo === 6665 },
		{ id: 'sum', text: 'While a station is tuned in, type the sum frequency the mixer also makes, and check it.', test: () => false }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const label = $derived(
		`Local oscillator at ${mhz(lo)} megahertz. Mixer differences: ${diffs.map((s) => `${s.id} ${s.d} kilohertz`).join(', ')}. ${tuned ? `Station ${tuned.id} is in the 455 kilohertz IF filter.` : 'Nothing is in the IF filter, which passes 455 kilohertz plus or minus 1.5.'}`
	);
</script>

<div class="mx">
	<div class="controls">
		<label class="lo">
			<span class="small">Local oscillator <b class="mono">{mhz(lo)} MHz</b></span>
			<input type="range" min={MIN} max={MAX} step="5" bind:value={lo} aria-label="Local oscillator frequency in kilohertz" />
		</label>
		<div class="row nudges" style="--gap: 0.3rem">
			<button class="btn small" onclick={() => nudge(-100)}>−100 kHz</button>
			<button class="btn small" onclick={() => nudge(-5)}>−5</button>
			<button class="btn small" onclick={() => nudge(5)}>+5</button>
			<button class="btn small" onclick={() => nudge(100)}>+100 kHz</button>
		</div>
	</div>

	<div bind:clientWidth={cw}>
	<svg viewBox="0 0 {VW} {H}" role="img" aria-label={label}>
		<!-- top: what the antenna hears -->
		<text x="30" y="16" class="cap">FROM THE ANTENNA</text>
		<rect x={X1(7000)} y="34" width={X1(7200) - X1(7000)} height={TOP - 34} class="band" />
		<text x={X1(7100)} y={TOP + 28} class="bandt" text-anchor="middle">40 m band</text>
		<line x1="30" y1={TOP} x2={R} y2={TOP} class="axis" />
		{#each [6400, 6600, 6800, 7000, 7200, 7400, 7600, 7800] as f (f)}
			<line x1={X1(f)} y1={TOP} x2={X1(f)} y2={TOP + 4} class="axis" />
			<text x={X1(f)} y={TOP + 16} class="tick" text-anchor="middle">{(f / 1000).toFixed(1)}</text>
		{/each}
		<text x={R} y={TOP + 28} class="tick" text-anchor="end">MHz</text>
		{#each STATIONS as s (s.id)}
			<rect x={X1(s.f) - 2.5} y={TOP - s.h} width="5" height={s.h} rx="1.5" class={['st', tuned?.id === s.id && 'on']} />
			<text x={X1(s.f)} y={topY(s)} class="letter" text-anchor="middle">{s.id}</text>
		{/each}
		<line x1={X1(lo)} y1="22" x2={X1(lo)} y2={TOP} class="lo-line" />
		<text x={X1(lo) + (loLabelRight ? 5 : -5)} y="30" class="lo-t" text-anchor={loLabelRight ? 'start' : 'end'}>LO {mhz(lo)} MHz</text>

		<!-- bottom: what comes out of the mixer -->
		<text x="30" y="152" class="cap">{narrow ? 'MIXER OUT: |LO − station|' : 'OUT OF THE MIXER: DIFFERENCES |LO − station|'}</text>
		<rect x={X2(IF) - 5} y="182" width="10" height={BOT - 182} class="window" />
		<text x={X2(IF)} y="176" class="win-t" text-anchor="middle">IF filter 455 kHz (± 1.5)</text>
		<line x1="30" y1={BOT} x2={D_END} y2={BOT} class="axis" />
		{#each [0, 200, 400, 600, 800, 1000] as d (d)}
			<line x1={X2(d)} y1={BOT} x2={X2(d)} y2={BOT + 4} class="axis" />
			<text x={X2(d)} y={BOT + 16} class="tick" text-anchor="middle">{d}</text>
		{/each}
		<text x={D_END} y={BOT + 28} class="tick" text-anchor="end">kHz</text>
		{#each diffs as s (s.id)}
			<rect x={X2(s.d) - 2.5} y={BOT - s.h} width="5" height={s.h} rx="1.5" class={['st', tuned?.id === s.id && 'on']} />
			<text x={X2(s.d)} y={botY(s)} class="letter" text-anchor="middle">{s.id}</text>
		{/each}

		<text x={S0} y={narrow ? SUMB - 50 : 152} class="cap">SUMS (LO + station)</text>
		<text x={S0} y={narrow ? SUMB - 36 : 168} class="note">removed by the IF filter</text>
		<line x1={S0} y1={SUMB} x2={R} y2={SUMB} class="axis" />
		<text x={S0} y={SUMB + 16} class="tick">13.4</text>
		<text x={R} y={SUMB + 16} class="tick" text-anchor="end">15.0</text>
		<text x={R} y={SUMB + 28} class="tick" text-anchor="end">MHz</text>
		{#each diffs as s (s.id)}
			<rect x={X3(lo + s.f) - 2} y={SUMB - s.h * 0.6} width="4" height={s.h * 0.6} rx="1.5" class="sum" />
		{/each}
		{#if !narrow}<text x={S0 - 20} y={BOT - 30} class="brk" text-anchor="middle">//</text>{/if}
	</svg>
	</div>
	<p class="tiny muted legend">
		{#each STATIONS as s (s.id)}<span><b>{s.id}</b> {mhz(s.f)} MHz <AbbrText text={s.mode} /></span>{/each}
		<span><span class="sw lo-sw"></span> local oscillator</span>
	</p>

	<div class={['status', tuned ? 'good' : 'info']} aria-live="polite">
		{#if tuned}
			<p class="small">
				<b>In the <AbbrText text="IF" /> filter: station {tuned.id}</b>, {mhz(tuned.f)} MHz <AbbrText text={tuned.mode} />. The speaker plays {tuned.what}.{tuned.d !== IF
					? ` It lands ${Math.abs(tuned.d - IF)} kHz off the filter’s centre, still inside its 3 kHz slot.`
					: ''}
			</p>
		{:else}
			<p class="small">
				<b>Nothing in the <AbbrText text="IF" /> filter</b>: the speaker only hisses. Closest is {nearest.id}, landing at {nearest.d} kHz. The filter only passes
				{IF} kHz ± {HALF} kHz.
			</p>
		{/if}
		<p class="small mono calc">
			|{mhz(lo)} − {mhz(nearest.f)}| = {mhz(nearest.d)} MHz = {nearest.d} kHz{tuned ? ' ✓' : ''}
		</p>
	</div>

	<form class="sumrow" onsubmit={checkSum}>
		<label class="small" for="mx-sum">Sum the mixer also makes (MHz)</label>
		<div class="row" style="--gap: 0.4rem">
			<input id="mx-sum" type="text" inputmode="text" autocomplete="off" bind:value={typed} placeholder={tuned ? 'e.g. 14.500' : 'tune a station first'} disabled={!tuned} />
			<button class="btn small primary" type="submit" disabled={!tuned || !typed.trim()}>Check</button>
		</div>
		<NumberNote text={typed} unit="MHz" />
		<span class="small" aria-live="polite">
			{#if sumResult?.ok && tuned}
				<span class="good">✓ {mhz(lo)} + {mhz(tuned.f)} = {mhz(lo + tuned.f)} MHz. Far from 455 kHz, so the <AbbrText text="IF" /> filter throws it away.</span>
			{:else if sumResult}
				<span class="bad"><AbbrText text={sumResult.hint} /></span>
			{/if}
		</span>
	</form>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
	{#if achieved['c-above'] && achieved['c-below']}
		<p class="small aha">
			C comes in with the <AbbrText text="LO" /> at 7.575 MHz <i>and</i> at 6.665 MHz: 910 kHz apart, exactly 2 × 455 kHz. Keep that number in mind: it comes back
			in the block about images.
		</p>
	{/if}
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.75rem 1rem;
		align-items: end;
	}
	.lo {
		display: flex;
		flex-direction: column;
	}
	svg {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.75rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.cap {
		font: 700 11px var(--font-sans);
		letter-spacing: 0.06em;
		fill: var(--muted);
	}
	.note {
		font: 500 11px var(--font-sans);
		fill: var(--muted);
	}
	.band {
		fill: var(--series-soft);
		opacity: 0.6;
	}
	.bandt {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.st {
		fill: var(--series);
	}
	.st.on {
		fill: var(--ok);
	}
	.sum {
		fill: var(--muted);
		opacity: 0.6;
	}
	.letter {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.lo-line {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.lo-t {
		font: 700 12px var(--font-mono);
		fill: var(--series-2);
	}
	.window {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-width: 1.5;
	}
	.win-t {
		font: 700 11.5px var(--font-sans);
		fill: var(--accent-ink);
	}
	.brk {
		font: 700 14px var(--font-mono);
		fill: var(--muted);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3rem 0.9rem;
		margin: 0.35rem 0;
	}
	.sw {
		display: inline-block;
		width: 18px;
		vertical-align: middle;
	}
	.lo-sw {
		border-top: 2px dashed var(--series-2);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
	}
	.status p {
		margin: 0.1rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.info {
		background: var(--info-soft);
	}
	.sumrow {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		margin: 0.6rem 0;
	}
	.sumrow input {
		max-width: 12rem;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
		font-weight: 600;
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
		background: var(--accent-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
	}
</style>
