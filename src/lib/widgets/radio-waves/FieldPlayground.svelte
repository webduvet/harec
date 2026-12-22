<script lang="ts">
	import { onDestroy } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	// ── A. wire over a compass ─────────────────────────────────────────
	let closed = $state(false);
	let reversed = $state(false);
	let reversedWhileOn = $state(false);
	/** compass needle angle, degrees clockwise from north: current flowing north over the needle pushes its N end west */
	const needle = $derived(!closed ? 0 : reversed ? 62 : -62);
	function flip() {
		reversed = !reversed;
		if (closed) reversedWhileOn = true;
	}

	// ── B. magnet and coil ─────────────────────────────────────────────
	const XC = 222; // middle of the coil
	const COIL = 46; // half-length of the coil
	const START = 62;
	let mx = $state(START); // middle of the magnet
	let kick = $state(0); // meter reading, −1…1
	let biggestKick = $state(0);
	let still = $state(false);
	const flux = (x: number) => 1 / (1 + ((x - XC) / 42) ** 2);
	const inside = $derived(Math.abs(mx - XC) < 26);

	let raf = 0;
	let lastX = START;
	let lastT = 0;
	let target: number | null = null;
	let idleSince = 0;
	function loop(now: number) {
		const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
		lastT = now;
		if (target !== null) {
			const stepPx = 230 * dt;
			mx = Math.abs(target - mx) <= stepPx ? target : mx + Math.sign(target - mx) * stepPx;
			if (mx === target) target = null;
		}
		const raw = dt > 0 ? (-(flux(mx) - flux(lastX)) / dt) * 0.32 : 0;
		lastX = mx;
		kick += (Math.max(-1.3, Math.min(1.3, raw)) - kick) * (1 - Math.exp(-dt / 0.12));
		if (Math.abs(kick) > Math.abs(biggestKick)) biggestKick = kick;
		if (Math.abs(kick) > 0.004 || target !== null) idleSince = now;
		if (now - idleSince > 400) {
			kick = 0;
			raf = 0;
			lastT = 0;
			return;
		}
		raf = requestAnimationFrame(loop);
	}
	function wake() {
		if (!raf) {
			idleSince = performance.now();
			raf = requestAnimationFrame(loop);
		}
	}
	function moveTo(x: number) {
		target = x;
		wake();
	}
	onDestroy(() => raf && cancelAnimationFrame(raf));

	// held still inside the coil for 2 s?
	let moved = $state(false);
	$effect(() => {
		void mx;
		still = false;
		if (!inside || !moved) return;
		const id = setTimeout(() => (still = true), 2000);
		return () => clearTimeout(id);
	});
	const meterAngle = $derived(Math.max(-1, Math.min(1, kick)) * 52);

	// ── missions ───────────────────────────────────────────────────────
	const MISSIONS = [
		{ id: 'dc', text: 'Close the switch so that DC flows through the wire.', aha: 'The needle swings: even a steady DC current has a magnetic field round it.', test: () => closed },
		{ id: 'rev', text: 'With the current flowing, reverse the battery.', aha: 'Reverse the current and the field reverses too, so the needle swings the other way.', test: () => reversedWhileOn && closed },
		{ id: 'kick', text: 'Push the magnet into the coil fast enough to make the meter kick.', aha: 'A changing magnetic field makes a voltage in the coil. That is induction, the idea behind every bike dynamo.', test: () => Math.abs(biggestKick) > 0.45 },
		{ id: 'still', text: 'Now hold the magnet still inside the coil for two seconds.', aha: 'A strong magnet right inside the coil, yet zero volts. A field that does not change passes on no energy.', test: () => still && inside }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const meterText = $derived(
		Math.abs(kick) > 0.08
			? `The meter kicks ${kick > 0 ? 'to +' : 'to −'}: the moving magnet is making a voltage.`
			: inside
				? 'The magnet is inside the coil, but the meter reads 0.'
				: 'Meter reads 0.'
	);
	const turns = Array.from({ length: 9 }, (_, k) => XC - COIL + (k * 2 * COIL) / 8);
</script>

<div class="fp">
	<section class="panel">
		<h4 class="ptitle">A · A wire over a compass <span class="tiny muted">seen from above</span></h4>
		<svg viewBox="0 0 300 270" role="img" aria-label="A straight wire runs north over a compass. {closed ? `A 2 ampere DC current flows ${reversed ? 'south' : 'north'} and the compass needle has swung ${reversed ? 'east' : 'west'}.` : 'No current flows and the needle points north.'}">
			<!-- circuit: main wire up the middle, return path far round the right -->
			<path d="M130 245 V18 H276 V245 H232" class={['wire', closed && 'live']} />
			<path d="M130 245 H160" class={['wire', closed && 'live']} />
			<!-- battery on the bottom wire -->
			<g transform="translate(176 245)">
				<line x1="-16" y1="0" x2="-6" y2="0" class="wire" />
				<!-- long thin plate = +, short thick plate = − -->
				<line x1={reversed ? 4 : -6} y1="-13" x2={reversed ? 4 : -6} y2="13" class="plate" />
				<line x1={reversed ? -6 : 4} y1="-7" x2={reversed ? -6 : 4} y2="7" class="plate thick" />
				<line x1="4" y1="0" x2="18" y2="0" class="wire" />
				<text x={reversed ? 14 : -16} y="-14" text-anchor="middle" class="pm">+</text>
				<text x={reversed ? -16 : 14} y="-12" text-anchor="middle" class="pm">−</text>
			</g>
			<line x1="194" y1="245" x2="208" y2="245" class="wire" />
			<!-- switch -->
			<circle cx="208" cy="245" r="2.5" class="post" />
			<circle cx="232" cy="245" r="2.5" class="post" />
			<line x1="208" y1="245" x2={closed ? 232 : 228} y2={closed ? 245 : 232} class="lever" />
			<text x="220" y="264" text-anchor="middle" class="lab">switch</text>
			<text x="176" y="268" text-anchor="middle" class="lab">battery</text>

			<!-- compass under the wire -->
			<circle cx="130" cy="125" r="56" class="dial" />
			{#each [0, 45, 90, 135, 180, 225, 270, 315] as a (a)}
				<line x1="130" y1="73" x2="130" y2={a % 90 ? 77 : 80} transform="rotate({a} 130 125)" class="tickline" />
			{/each}
			<text x="130" y="94" text-anchor="middle" class="cardinal">N</text>
			<text x="130" y="165" text-anchor="middle" class="cardinal">S</text>
			<text x="166" y="130" text-anchor="middle" class="cardinal">E</text>
			<text x="94" y="130" text-anchor="middle" class="cardinal">W</text>
			<g class="needle" style="transform: rotate({needle}deg)">
				<path d="M130 80 L137 125 L123 125 Z" class="north" />
				<path d="M130 170 L137 125 L123 125 Z" class="south" />
				<circle cx="130" cy="125" r="3.5" class="pivot" />
			</g>
			<!-- the wire passes over the needle -->
			<line x1="130" y1="60" x2="130" y2="190" class={['overwire', closed && 'live']} />
			{#if closed}
				{#each [40, 215] as y (y)}
					<path d={reversed ? `M124 ${y - 4} L130 ${y + 4} L136 ${y - 4}` : `M124 ${y + 4} L130 ${y - 4} L136 ${y + 4}`} class="chev" />
				{/each}
				<text x="118" y="44" text-anchor="end" class="lab strong">2 A</text>
			{/if}
			<!-- the wire seen end-on, from the south -->
			<g transform="translate(228 112)">
				<rect x="-38" y="-46" width="76" height="102" rx="6" class="insetbg" />
				{#if closed}
					{#each [17, 29] as r (r)}
						<circle {r} class="ring" />
						<!-- current going away (⊗): the field turns clockwise, so it points right across the top -->
						<path d={reversed ? `M${4} ${-r - 4} L${-4} ${-r} L${4} ${-r + 4}` : `M${-4} ${-r - 4} L${4} ${-r} L${-4} ${-r + 4}`} class="ringhead" />
					{/each}
				{/if}
				<circle r="7" class="xs" />
				{#if closed && !reversed}
					<path d="M-4 -4 L4 4 M4 -4 L-4 4" class="xsmark" />
				{:else if closed}
					<circle r="2" class="xsdot" />
				{/if}
				<text y="44" text-anchor="middle" class="lab">end-on view</text>
				<text y="54" text-anchor="middle" class="tiny-l">from the south</text>
			</g>
		</svg>
		<div class="row" style="--gap: 0.4rem">
			<button class="btn small primary" onclick={() => (closed = !closed)} aria-pressed={closed}>{closed ? 'Open the switch' : 'Close the switch'}</button>
			<button class="btn small" onclick={flip}>Reverse the battery</button>
		</div>
		<p class="small note" aria-live="polite">
			{#if closed}
				Current flows {reversed ? 'south' : 'north'} along the wire. The needle swings {reversed ? 'east' : 'west'}: the current’s magnetic field circles the wire
				{reversed ? '(⊙ in the end-on view: current coming towards you)' : '(⊗ in the end-on view: current going away from you)'}.
			{:else}
				No current: the needle points north, along the Earth’s own magnetic field.
			{/if}
		</p>
	</section>

	<section class="panel">
		<h4 class="ptitle">B · A magnet and a coil <span class="tiny muted">seen from the side</span></h4>
		<svg viewBox="0 0 340 270" role="img" aria-label="A bar magnet {inside ? 'inside' : 'outside'} a coil of wire. The meter connected to the coil reads {Math.round(kick * 100)} percent. {meterText}">
			<line x1="10" y1="112" x2="330" y2="112" class="track" />
			<!-- back halves of the coil turns -->
			{#each turns as x (x)}
				<path d="M{x} 76 A7 36 0 0 0 {x} 148" class="turn back" />
			{/each}
			<!-- the magnet -->
			<g transform="translate({mx} 112)">
				<rect x="-38" y="-13" width="38" height="26" rx="3" class="pole s" />
				<rect x="0" y="-13" width="38" height="26" rx="3" class="pole n" />
				<text x="-19" y="5" text-anchor="middle" class="poletext">S</text>
				<text x="19" y="5" text-anchor="middle" class="poletext">N</text>
			</g>
			<!-- front halves -->
			{#each turns as x (x)}
				<path d="M{x} 76 A7 36 0 0 1 {x} 148" class="turn" />
			{/each}
			<text x={XC} y="66" text-anchor="middle" class="lab">coil</text>
			<!-- leads to the meter -->
			<path d="M{XC - COIL} 148 V190 H{XC - 36}" class="lead" />
			<path d="M{XC + COIL} 148 V190 H{XC + 36}" class="lead" />
			<!-- centre-zero meter -->
			<g transform="translate({XC} 236)">
				<path d="M-40 0 A40 40 0 0 1 40 0 Z" class="meterbg" />
				<path d="M-40 0 A40 40 0 0 1 40 0" class="meterface" />
				{#each [-52, -26, 0, 26, 52] as a (a)}
					<line x1="0" y1="-40" x2="0" y2={a === 0 ? -31 : -35} transform="rotate({a})" class="tickline" />
				{/each}
				<text x="-38" y="-30" text-anchor="middle" class="pm">−</text>
				<text x="38" y="-30" text-anchor="middle" class="pm">+</text>
				<text x="0" y="-44" text-anchor="middle" class="lab">0</text>
				<line x1="0" y1="0" x2="0" y2="-34" transform="rotate({meterAngle})" class="mneedle" />
				<circle r="3" class="pivot" />
				<text y="16" text-anchor="middle" class="lab">voltage made in the coil</text>
			</g>
		</svg>
		<label class="slide">
			<span class="small">Magnet position</span>
			<input
				type="range"
				min="40"
				max="300"
				step="1"
				value={mx}
				oninput={(e) => {
					target = null;
					mx = Number(e.currentTarget.value);
					moved = true;
					wake();
				}}
				aria-label="Magnet position"
			/>
		</label>
		<div class="row" style="--gap: 0.4rem">
			<button
				class="btn small primary"
				disabled={mx === XC}
				onclick={() => {
					moved = true;
					moveTo(XC);
				}}>Push it in</button
			>
			<button
				class="btn small"
				disabled={mx === START}
				onclick={() => {
					moved = true;
					moveTo(START);
				}}>Pull it out</button
			>
		</div>
		<p class="small note" aria-live="polite">{meterText}</p>
	</section>
</div>

<ul class="missions">
	{#each MISSIONS as m (m.id)}
		<li class={{ done: achieved[m.id] }}>
			<span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span>
			<span><AbbrText text={m.text} />{#if achieved[m.id]}<span class="aha"><AbbrText text={m.aha} /></span>{/if}</span>
		</li>
	{/each}
</ul>

<style>
	.fp {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-width: 0;
	}
	.ptitle {
		margin: 0;
		font: 700 0.95rem var(--font-sans);
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.wire {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 3;
		stroke-linejoin: round;
	}
	.wire.live {
		stroke: var(--ink);
	}
	.overwire {
		stroke: var(--ink-2);
		stroke-width: 6;
		stroke-linecap: round;
		opacity: 0.8;
	}
	.overwire.live {
		stroke: var(--ink);
	}
	.plate {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.plate.thick {
		stroke-width: 5;
	}
	.pm {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.post {
		fill: var(--ink);
	}
	.lever {
		stroke: var(--ink);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.lab {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.lab.strong {
		font-size: 13px;
		fill: var(--ink);
		font-weight: 800;
	}
	.tiny-l {
		font: 500 9px var(--font-sans);
		fill: var(--muted);
	}
	.dial {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.tickline {
		stroke: var(--muted);
		stroke-width: 1.5;
	}
	.cardinal {
		font: 800 12px var(--font-sans);
		fill: var(--muted);
	}
	.needle {
		transform-origin: 130px 125px;
		transform-box: view-box;
		transition: transform 1.1s cubic-bezier(0.25, 1.7, 0.45, 0.85);
	}
	.north {
		fill: var(--bad);
	}
	.south {
		fill: var(--muted);
	}
	.pivot {
		fill: var(--ink);
	}
	.chev {
		fill: none;
		stroke: var(--surface);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.insetbg {
		fill: var(--surface);
		stroke: var(--line);
	}
	.ring {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.ringhead {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.xs {
		fill: var(--surface-3);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.xsmark {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.xsdot {
		fill: var(--ink);
	}
	.track {
		stroke: var(--line-strong);
		stroke-width: 2;
		stroke-dasharray: 2 4;
	}
	.turn {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.turn.back {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.pole {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.pole.n {
		fill: var(--bad-soft);
	}
	.pole.s {
		fill: var(--info-soft);
	}
	.poletext {
		font: 800 14px var(--font-sans);
		fill: var(--ink);
	}
	.lead {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.meterbg {
		fill: var(--surface);
	}
	.meterface {
		fill: none;
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.mneedle {
		stroke: var(--bad);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.slide {
		display: flex;
		flex-direction: column;
	}
	.note {
		margin: 0;
		background: var(--info-soft);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.7rem;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.9rem 0 0.25rem;
		display: grid;
		gap: 0.35rem;
	}
	.missions li {
		display: flex;
		gap: 0.45rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	.aha {
		display: block;
		font-weight: 400;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	@media (max-width: 640px) {
		.fp {
			grid-template-columns: 1fr;
		}
	}
</style>
