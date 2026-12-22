<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { EM_REGIONS } from '#lib/content/data/radio-waves-spectrum';
	import { sci } from '#lib/quiz/format';

	const w = useWidget();

	// ── stage 1: put the family in order ──────────────────────────────
	const SCRAMBLED = ['xray', 'radio', 'light', 'gamma', 'micro', 'uv', 'ir'];
	const byId = new Map(EM_REGIONS.map((r) => [r.id, r]));
	let placed = $state<string[]>([]);
	let wrong = $state<string | null>(null);
	const ordered = $derived(placed.length === EM_REGIONS.length);
	function pick(id: string) {
		if (placed.includes(id) || ordered) return;
		if (EM_REGIONS[placed.length].id === id) {
			placed = [...placed, id];
			wrong = null;
		} else wrong = id;
	}
	/** a region's name inside a sentence: lower case, except the X in X-rays */
	const inText = (name: string) => (name.startsWith('X') ? name : name.toLowerCase());
	// a wrong tile is always one that comes later (tiles already placed are disabled)
	const wrongHint = $derived.by(() => {
		if (!wrong) return '';
		const r = byId.get(wrong)!;
		return `Not yet: ${inText(r.name)} ${r.name.endsWith('s') ? 'have' : 'has'} a higher frequency than something still left. Which one is lower?`;
	});

	// ── stage 2: true scale, and where ionising starts ────────────────
	const LO = 3;
	const HI = 21;
	const X = (lg: number) => 30 + ((lg - LO) / (HI - LO)) * 580;
	const lg = Math.log10;
	let line = $state(9);
	let lineResult = $state<null | 'low' | 'sunlight' | 'high' | 'ok'>(null);
	const UV_LO = lg(790e12);
	const UV_HI = lg(30e15);
	// the ultraviolet in sunshine reaches about 1 × 10¹⁵ Hz and is not ionising: the line must be above that
	const ION_LO = 15.05;
	function checkLine() {
		lineResult = line < UV_LO ? 'low' : line < ION_LO ? 'sunlight' : line > UV_HI ? 'high' : 'ok';
	}
	// the gap between microwaves and infrared is the top of the radio spectrum (THF)
	const THF_LO = lg(300e9);
	const THF_HI = lg(3e12);
	const where = (v: number) => {
		if (v >= THF_LO && v < THF_HI) return 'THF band, at the top of the radio spectrum';
		if (v < lg(EM_REGIONS[0].lo)) return 'range below the radio spectrum';
		return inText((EM_REGIONS.find((r) => v >= lg(r.lo) && v < lg(r.hi)) ?? EM_REGIONS[EM_REGIONS.length - 1]).name);
	};
	const sup = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	const TICKS: [number, string, string][] = [
		[3, '1 kHz', '300 km'],
		[6, '1 MHz', '300 m'],
		[9, '1 GHz', '30 cm'],
		[12, '1 THz', '0.3 mm'],
		[15, '', '300 nm'],
		[18, '', '0.3 nm'],
		[21, '', '0.3 pm']
	];
	const LABELS: Record<string, string[]> = {
		radio: ['Radio waves'],
		micro: ['Micro-', 'waves'],
		ir: ['Infrared'],
		light: [],
		uv: ['Ultra-', 'violet'],
		xray: ['X-rays'],
		gamma: ['Gamma', 'rays']
	};
	const fill = (id: string) => (id === 'radio' || id === 'micro' ? 'var(--series-soft)' : 'var(--surface-3)');

	// on a narrow screen the strip scrolls: keep the line in view while it moves
	let strip = $state<HTMLDivElement>();
	$effect(() => {
		const el = strip;
		const x = X(line);
		if (!el || el.scrollWidth <= el.clientWidth) return;
		const px = (x / 640) * el.scrollWidth;
		el.scrollLeft = Math.max(0, px - el.clientWidth / 2);
	});

	// ── stage 3: the rainbow ──────────────────────────────────────────
	let rainbow = $state<null | 'red' | 'violet'>(null);

	const stages = $derived([ordered, lineResult === 'ok', rainbow === 'red']);
	$effect(() => {
		if (stages.every(Boolean)) w.complete();
	});
	const freqText = (v: number) => {
		const f = 10 ** v;
		if (f < 1e6) return `${Math.round(f / 1e3)} kHz`;
		if (f < 1e9) return `${Math.round(f / 1e6)} MHz`;
		if (f < 1e12) return `${Math.round(f / 1e9)} GHz`;
		if (f < 1e15) return `${Math.round(f / 1e12)} THz`;
		return `about ${sci(f, 2)} Hz`;
	};
</script>

<div class="sl">
	<p class="tiny muted progress">
		{#each ['Put them in order', 'Find where ionising starts', 'The rainbow'] as s, i (s)}
			<span class={['chip', stages[i] && 'ok']}>{stages[i] ? '✓' : '○'} {i + 1}. {s}</span>
		{/each}
	</p>

	<section>
		<h4 class="st">1 · Tap the family in order of frequency, lowest first</h4>
		<div class="slots" aria-label="Your order so far">
			{#each EM_REGIONS as r, i (r.id)}
				<div class={['slot', placed[i] && 'full']}>{placed[i] ? byId.get(placed[i])!.name : i + 1}</div>
			{/each}
		</div>
		<p class="tiny muted arrow">lower frequency, longer waves ⟶ higher frequency, shorter waves</p>
		{#if !ordered}
			<div class="tiles">
				{#each SCRAMBLED as id (id)}
					{const r = $derived(byId.get(id)!)}
					<button class={['tile', placed.includes(id) && 'used', wrong === id && 'nope']} onclick={() => pick(id)} disabled={placed.includes(id)}>
						<b>{r.name}</b><span class="tiny"><AbbrText text={r.hint} interactive={false} /></span>
					</button>
				{/each}
			</div>
			{#if wrong}<p class="small bad" aria-live="polite">{wrongHint}</p>{/if}
		{:else}
			<p class="small good">✓ Radio waves have the lowest frequency of the whole family, gamma rays the highest. All travel at the same speed in space.</p>
		{/if}
	</section>

	{#if ordered}
		<section>
			<h4 class="st">2 · The family to scale: move the line to where radiation starts to be ionising</h4>
			<div class="scroll" bind:this={strip}>
			<svg viewBox="0 0 640 235" role="img" aria-label="The electromagnetic spectrum on a stretched scale from 1 kilohertz to 10 to the 21 hertz. The line is at {freqText(line)}, in the {where(line)}.">
				<defs>
					<pattern id="sl-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
						<line x1="0" y1="0" x2="0" y2="7" class="hatchline" />
					</pattern>
				</defs>
				<!-- radio spectrum bracket -->
				<path d="M{X(lg(3e3))} 46 V40 H{X(lg(3e12))} V46" class="bracket" />
				<text x={(X(lg(3e3)) + X(lg(3e12))) / 2} y="34" text-anchor="middle" class="blab">radio spectrum: 3 kHz to 3000 GHz</text>
				<!-- regions (the strip between microwaves and infrared is the top of the radio spectrum, THF) -->
				<rect x={X(THF_LO)} y="52" width={X(THF_HI) - X(THF_LO)} height="56" fill="var(--series-soft)" class="reg" />
				{#each EM_REGIONS as r (r.id)}
					{const a = $derived(X(Math.max(LO, lg(r.lo))))}
					{const b = $derived(X(Math.min(HI, lg(r.hi))))}
					{#if r.id === 'light'}
						<defs>
							<linearGradient id="sl-rainbow" x1="0" x2="1">
								<stop offset="0" stop-color="#e0262c" /><stop offset="0.25" stop-color="#f4a81d" /><stop offset="0.45" stop-color="#f2e23a" /><stop
									offset="0.6"
									stop-color="#3cb44b"
								/><stop offset="0.8" stop-color="#2d6fd6" /><stop offset="1" stop-color="#8a3fd1" />
							</linearGradient>
						</defs>
						<rect x={a} y="52" width={b - a} height="56" fill="url(#sl-rainbow)" />
						<path d="M{(a + b) / 2} 50 L{(a + b) / 2 - 22} 12" class="pointer" />
						<text x={(a + b) / 2 - 24} y="10" text-anchor="end" class="plab">visible light: just this sliver!</text>
					{:else}
						<rect x={a} y="52" width={b - a} height="56" fill={fill(r.id)} class="reg" />
					{/if}
				{/each}
				<!-- ionising side of the line -->
				<rect x={X(line)} y="52" width={X(HI) - X(line)} height="56" fill="url(#sl-hatch)" class="hatch" />
				<line x1={X(line)} y1="44" x2={X(line)} y2="116" class="ion" />
				<!-- region names last, with a halo, so the line never hides them -->
				{#each EM_REGIONS as r (r.id)}
					{const a = $derived(X(Math.max(LO, lg(r.lo))))}
					{const b = $derived(X(Math.min(HI, lg(r.hi))))}
					{#each LABELS[r.id] as l, k (k)}
						<text x={(a + b) / 2} y={LABELS[r.id].length > 1 ? 76 + k * 14 : 84} text-anchor="middle" class="rlab">{l}</text>
					{/each}
				{/each}
				<text x={(X(THF_LO) + X(THF_HI)) / 2} y="84" text-anchor="middle" class="rlab small-lab">THF</text>
				<text x={X(line) - 6} y="128" text-anchor="end" class="ilab">← non-ionising</text>
				<text x={X(line) + 6} y="128" class="ilab">ionising →</text>
				<!-- axes -->
				<line x1={X(LO)} y1="140" x2={X(HI)} y2="140" class="axis" />
				{#each TICKS as [v, name, lam] (v)}
					<line x1={X(v)} y1="136" x2={X(v)} y2="144" class="axis" />
					<text x={X(v)} y="158" text-anchor="middle" class="tick">10{sup(v)} Hz</text>
					{#if name}<text x={X(v)} y="171" text-anchor="middle" class="tick sub">{name}</text>{/if}
					<text x={X(v)} y="196" text-anchor="middle" class="tick">{lam}</text>
				{/each}
				<text x={X(LO) - 2} y="214" class="atitle">frequency on top, wavelength underneath: every step of 10³ is 1000 times higher</text>
			</svg>
			</div>
			<p class="tiny muted only-narrow">Swipe the strip sideways to see all of it.</p>
			<label class="ctl">
				<span class="small">Ionising line at <b>{freqText(line)}</b> (in the <AbbrText text={where(line)} interactive={false} />)</span>
				<input type="range" min={LO} max={HI} step="0.1" bind:value={line} oninput={() => (lineResult = lineResult === 'ok' ? 'ok' : null)} disabled={lineResult === 'ok'} aria-label="Move the ionising line" />
			</label>
			{#if lineResult !== 'ok'}
				<button class="btn small primary" onclick={checkLine}>Check</button>
			{/if}
			{#if lineResult === 'low'}
				<p class="small bad" aria-live="polite">Too low. Visible light and everything below it, including every radio wave at any power, is non-ionising.</p>
			{:else if lineResult === 'sunlight'}
				<p class="small bad" aria-live="polite">A bit higher. This is ultraviolet, but its lower end is what arrives in sunshine, and that is not ionising. Only the highest-frequency part of ultraviolet is.</p>
			{:else if lineResult === 'high'}
				<p class="small bad" aria-live="polite">Too high. All X-rays are ionising, and so is the highest-frequency part of ultraviolet.</p>
			{:else if lineResult === 'ok'}
				<p class="small good" aria-live="polite">✓ Yes: ionising radiation starts in the ultraviolet. Radio is far below it: the 2 m band, for example, is more than five million times lower in frequency.</p>
			{/if}
		</section>
	{/if}

	{#if lineResult === 'ok'}
		<section>
			<h4 class="st">3 · A closer look at the sliver: tap the end of the rainbow with the lowest frequency</h4>
			<div class="rainbow-wrap">
				<button class={['end', rainbow === 'red' && 'right']} onclick={() => (rainbow = 'red')}>red end</button>
				<div class="rainbow" role="img" aria-label="The colours of the rainbow from red to violet"></div>
				<button class={['end', rainbow === 'violet' && 'wrong']} onclick={() => (rainbow = rainbow === 'red' ? 'red' : 'violet')}>violet end</button>
			</div>
			{#if rainbow === 'red'}
				<p class="mono small freqs"><span>red ≈ 400 THz</span><span>violet ≈ 790 THz</span></p>
				<p class="small good">✓ Red is lowest. 1 THz is 1000 GHz, or a million MHz, so even red light is nearly a million times higher in frequency than the 70 cm band (435 MHz).</p>
			{:else if rainbow === 'violet'}
				<p class="small bad">Not that end: violet is the highest frequency we can see. Just past it comes ultraviolet.</p>
			{/if}
		</section>
	{/if}
</div>

<style>
	.progress {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0 0 0.6rem;
	}
	section + section {
		margin-top: 1.1rem;
		padding-top: 0.9rem;
		border-top: 1px dashed var(--line);
	}
	.st {
		margin: 0 0 0.5rem;
		font: 700 0.95rem var(--font-sans);
	}
	.slots {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 0.3rem;
	}
	.slot {
		min-height: 2.6rem;
		display: grid;
		place-items: center;
		text-align: center;
		border: 2px dashed var(--line-strong);
		border-radius: var(--radius-sm);
		font-size: 0.8rem;
		color: var(--muted);
		padding: 0.2rem;
		line-height: 1.15;
	}
	.slot.full {
		border-style: solid;
		border-color: var(--ok);
		background: var(--ok-soft);
		color: var(--ink);
		font-weight: 700;
	}
	.arrow {
		margin: 0.3rem 0 0.6rem;
		text-align: center;
	}
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.1rem;
		padding: 0.4rem 0.65rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
		font: inherit;
		text-align: left;
	}
	.tile span {
		color: var(--muted);
	}
	.tile.used {
		opacity: 0.35;
		cursor: default;
	}
	.tile.nope {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.bracket {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.blab {
		font: 700 12px var(--font-sans);
		fill: var(--series);
	}
	.reg {
		stroke: var(--surface-2);
		stroke-width: 1.5;
	}
	.rlab {
		font: 600 11px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.rlab.small-lab {
		font-size: 9.5px;
	}
	.pointer {
		stroke: var(--ink-2);
		stroke-width: 1.2;
	}
	.plab {
		font: 700 11px var(--font-sans);
		fill: var(--ink);
	}
	.hatch {
		opacity: 0.9;
	}
	.hatchline {
		stroke: var(--bad);
		stroke-width: 1.4;
		opacity: 0.55;
	}
	.ion {
		stroke: var(--bad);
		stroke-width: 3;
	}
	.ilab {
		font: 700 11px var(--font-sans);
		fill: var(--bad);
	}
	.axis {
		stroke: var(--muted);
		stroke-width: 1.2;
	}
	.tick {
		font: 600 10.5px var(--font-mono);
		fill: var(--ink-2);
	}
	.tick.sub {
		fill: var(--muted);
	}
	.atitle {
		font: 500 11px var(--font-sans);
		fill: var(--muted);
	}
	.ctl {
		display: flex;
		flex-direction: column;
		margin: 0.6rem 0 0.4rem;
	}
	.rainbow-wrap {
		display: grid;
		grid-template-columns: auto 1fr auto;
		gap: 0.5rem;
		align-items: center;
	}
	.rainbow {
		height: 44px;
		border-radius: var(--radius-sm);
		background: linear-gradient(90deg, #e0262c, #f4a81d 25%, #f2e23a 45%, #3cb44b 60%, #2d6fd6 80%, #8a3fd1);
	}
	.end {
		padding: 0.45rem 0.7rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--ink);
		font: 600 0.85rem var(--font-sans);
		cursor: pointer;
	}
	.end.right {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.end.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.freqs {
		display: flex;
		justify-content: space-between;
		margin: 0.4rem 0;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
	.scroll {
		overflow-x: auto;
	}
	.only-narrow {
		display: none;
		margin: 0.2rem 0 0;
	}
	@media (max-width: 640px) {
		.slots {
			grid-template-columns: repeat(4, 1fr);
		}
		.scroll svg {
			min-width: 600px;
		}
		.only-narrow {
			display: block;
		}
	}
</style>
