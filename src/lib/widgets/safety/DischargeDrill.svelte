<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';

	const w = useWidget();
	const HV = 2500;
	const SAFE_V = 10;
	/** bleeder time constant, seconds: one minute takes the voltage down by e⁻⁴ ≈ 1.8 % */
	const TAU = 15;
	const ROUNDS = [
		{ bleeder: true, meterOk: true, intro: 'A valve linear amplifier needs a repair inside. Make it safe, then start work.', done: 'Everything worked as it should this time. The routine is what kept you safe, not luck.' },
		{ bleeder: false, meterOk: true, intro: 'Another amplifier, another repair.', done: 'This amplifier’s bleeder resistor had failed: waiting would never have drained the capacitor. The shorting stick did.' },
		{ bleeder: true, meterOk: false, intro: 'One more amplifier. Same job.', done: 'Your first meter was broken and read 0 V on everything. Checking it on a known live source first is what caught it.' }
	];

	let roundIdx = $state(0);
	let passed = $state<boolean[]>([false, false, false]);
	let switchedOn = $state(true);
	let plugged = $state(true);
	let coverOn = $state(true);
	let capV = $state(HV);
	let swapped = $state(false);
	let proven = $state(false);
	let changeStep = $state(0);
	let reading = $state<{ v: number; proven: boolean; step: number } | null>(null);
	let display = $state('— V');
	let stickUsed = $state(false);
	let spark = $state(false);
	let failedProof = $state(false);
	/** the cover came off while the plug was still in: the round can't be passed */
	let openedLive = $state(false);
	let log = $state<{ text: string; kind?: 'bad' | 'good' | 'warn' }[]>([]);
	let result = $state<{ kind: 'zap' | 'lucky' | 'pass'; text: string } | null>(null);

	const R = $derived(ROUNDS[roundIdx]);
	const meterWorks = $derived(R.meterOk || swapped);
	const supplyRunning = $derived(switchedOn && plugged && coverOn);
	const showCharge = $derived(reading !== null && reading.proven && reading.v >= SAFE_V && reading.step === changeStep);
	const allDone = $derived(passed.every(Boolean));
	const fmtV = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-GB').replace(/,/g, ' ') : v >= 10 ? Math.round(v).toString() : v.toFixed(1));

	function say(text: string, kind?: 'bad' | 'good' | 'warn') {
		log.push({ text, kind });
	}
	function reset(keepLog = false) {
		switchedOn = true;
		plugged = true;
		coverOn = true;
		capV = HV;
		swapped = false;
		proven = false;
		changeStep = 0;
		reading = null;
		display = '— V';
		stickUsed = false;
		spark = false;
		failedProof = false;
		openedLive = false;
		if (!keepLog) log = [];
	}
	const busy = $derived(result !== null);

	function switchOff() {
		if (!switchedOn) return say('It is already switched off.');
		switchedOn = false;
		say(plugged ? 'Switched off at the front panel. The plug is still in the wall.' : 'Switched off at the front panel.');
	}
	function unplug() {
		if (!plugged) return say('It is already unplugged.');
		plugged = false;
		say('Unplugged from the mains socket.');
	}
	function removeCover() {
		if (!coverOn) return say('The cover is already off.');
		const wasRunning = supplyRunning;
		coverOn = false;
		if (plugged) {
			openedLive = true;
			say(
				wasRunning
					? 'Cover off while it was running and plugged in! The interlock switch opened and cut the high-voltage supply this time, but interlocks fail. The capacitor is still charged.'
					: 'Cover off while it was still plugged in! Parts of the mains wiring inside are live even with the front switch off.',
				'bad'
			);
		} else say('Cover off. You can reach the high-voltage section now.');
	}
	function wait() {
		if (supplyRunning) return say('Waited a minute, but the supply is still running and keeps the capacitor charged.');
		capV = R.bleeder ? capV * Math.exp(-60 / TAU) : capV * 0.992;
		if (capV < 0.05) capV = 0;
		changeStep++;
		say('Waited one minute.');
	}
	function prove() {
		if (meterWorks) {
			proven = true;
			display = '230 V';
			say('Meter checked on a known live 230 V test source: it reads 230 V. The meter works.', 'good');
		} else {
			proven = false;
			failedProof = true;
			display = '0 V';
			say('Meter checked on a known live 230 V test source: it reads 0 V! This meter is faulty.', 'bad');
		}
	}
	function swap() {
		swapped = true;
		proven = false;
		display = '— V';
		say('Swapped in a different meter (not checked yet).');
	}
	function measure() {
		if (coverOn) return say('You can’t reach the capacitor with the cover on.');
		const v = meterWorks ? capV : 0;
		reading = { v, proven, step: changeStep };
		display = `${fmtV(v)} V`;
		say(`Meter across the capacitor reads ${fmtV(v)} V${proven ? '' : ' (this meter has not been checked)'}.`, v >= SAFE_V && proven ? 'bad' : undefined);
	}
	function stick() {
		if (coverOn) return say('Take the cover off to reach the capacitor with the shorting stick.');
		if (plugged) return say('Unplug first. With the plug in, a faulty interlock could keep feeding the capacitor.', 'warn');
		if (switchedOn) say('(The front panel switch is still on, but the plug is out, so there is no supply.)');
		stickUsed = true;
		if (capV >= SAFE_V) {
			spark = true;
			setTimeout(() => (spark = false), 900);
			say(`CRACK! A fat spark as the shorting stick connects the capacitor to the chassis. It is discharged now.`, 'warn');
		} else say('Shorting stick on the capacitor: no spark. There was little or no charge left.');
		capV = 0;
		changeStep++;
	}
	function startWork() {
		if (coverOn) return say('You can’t work on the inside with the cover on.');
		if (plugged) {
			result = { kind: 'zap', text: 'ZAP! It was still plugged in. Parts of the mains wiring inside can be live even when the front switch is off.' };
			return;
		}
		if (capV >= SAFE_V) {
			result = {
				kind: 'zap',
				text: `ZAP! The capacitor still held ${fmtV(capV)} V.${!R.bleeder ? ' The bleeder resistor in this amplifier had failed, so waiting did nothing.' : ''}${!R.meterOk && !swapped ? ' Your meter was broken and read 0 V on everything.' : ''}`
			};
			return;
		}
		if (openedLive) {
			result = {
				kind: 'lucky',
				text: 'Lucky! You opened it while it was still plugged in. The interlock saved you this time, but never rely on it: switch off and unplug before you take the cover off.'
			};
			return;
		}
		const missing: string[] = [];
		if (switchedOn) missing.push('switch it off');
		if (!stickUsed) missing.push('use the shorting stick');
		if (!proven || !reading?.proven) missing.push('check the meter on a known live source before measuring');
		if (!reading || reading.step !== changeStep || reading.v >= SAFE_V) missing.push('measure the capacitor (after your last change) and see a safe reading');
		if (missing.length) {
			const blind = missing.some((m) => m !== 'switch it off');
			result = {
				kind: 'lucky',
				text: `Lucky! It happened to be safe, but you didn’t ${missing.join(', or ')}. ${blind ? 'You had no way of knowing.' : 'Make the whole routine a habit: switch off, then unplug, every time.'}`
			};
			return;
		}
		passed[roundIdx] = true;
		result = { kind: 'pass', text: `Safe, and proven safe. ${R.done}` };
		if (passed.every(Boolean)) w.complete();
	}
	function again() {
		result = null;
		reset();
		say('Round restarted: plugged in, switched on, cover on.');
	}
	function nextRound() {
		result = null;
		const n = passed.findIndex((p) => !p);
		roundIdx = n === -1 ? roundIdx : n;
		reset();
	}

	const ACTIONS = [
		{ label: 'Switch off', fn: switchOff },
		{ label: 'Unplug', fn: unplug },
		{ label: 'Remove the cover', fn: removeCover },
		{ label: 'Wait 1 minute', fn: wait },
		{ label: 'Check the meter on a known live source', fn: prove },
		{ label: 'Measure the capacitor', fn: measure },
		{ label: 'Use the shorting stick', fn: stick },
		{ label: 'Start work inside', fn: startWork, primary: true }
	];
	const label = $derived(
		`Amplifier: ${plugged ? 'plugged in' : 'unplugged'}, ${switchedOn ? 'switched on' : 'switched off'}, cover ${coverOn ? 'on' : 'off'}. Meter shows ${display}.`
	);
</script>

<div class="dd">
	<div class="head">
		<ol class="rounds" aria-label="Rounds">
			{#each ROUNDS as _, i (i)}
				<li class={[i === roundIdx && 'now', passed[i] && 'done']}><span aria-hidden="true">{passed[i] ? '✓' : i + 1}</span><span class="sr-only">Round {i + 1}{passed[i] ? ', done' : ''}</span></li>
			{/each}
		</ol>
		<p class="small intro"><b>Round {roundIdx + 1} of 3.</b> {R.intro}</p>
	</div>

	<div class="grid">
		<svg viewBox="0 0 440 230" role="img" aria-label={label}>
			<!-- wall socket and plug -->
			<rect x="8" y="120" width="44" height="54" rx="6" class="socket" />
			<text x="30" y="190" class="t" text-anchor="middle">socket</text>
			<rect x={plugged ? 40 : 66} y="134" width="28" height="26" rx="4" class="plug" />
			<path d="M{plugged ? 68 : 94} 147 C 92 147, 96 170, 118 170" class="lead" />
			{#if !plugged}<text x="84" y="118" class="t ok-t" text-anchor="middle">unplugged</text>{/if}

			<!-- case -->
			<rect x="118" y="30" width="310" height="180" rx="10" class="case" />
			<circle cx="148" cy="190" r="7" class={['lamp', supplyRunning && 'on']} />
			<text x="162" y="194" class="t">power {switchedOn ? 'ON' : 'OFF'}</text>

			<!-- inside: capacitor with bleeder across it -->
			<line x1="260" y1="70" x2="260" y2="96" class="w" />
			<line x1="260" y1="126" x2="260" y2="160" class="w" />
			<line x1="236" y1="96" x2="284" y2="96" class="plate" />
			<line x1="236" y1="106" x2="284" y2="106" class="plate" />
			<line x1="260" y1="106" x2="260" y2="126" class="w" />
			<line x1="260" y1="70" x2="340" y2="70" class="w" />
			<line x1="260" y1="160" x2="340" y2="160" class="w" />
			<path d="M340 70 v14 l-7 4 l14 6 l-14 6 l14 6 l-14 6 l14 6 l-7 4 v28" class="w" />
			<text x="232" y="88" class="t" text-anchor="end">smoothing</text>
			<text x="232" y="100" class="t" text-anchor="end">capacitor</text>
			<text x="352" y="112" class="t">bleeder</text>
			<text x="352" y="124" class="t">resistor</text>
			<text x="230" y="180" class="t">chassis</text>
			<line x1="260" y1="160" x2="260" y2="170" class="w" />
			<line x1="248" y1="170" x2="272" y2="170" class="w" />
			{#if showCharge}
				<rect x="226" y="112" width="68" height="16" rx="4" class="charged" />
				<text x="260" y="124" class="t bad-t" text-anchor="middle">{display}!</text>
			{/if}

			<!-- shorting stick -->
			{#if stickUsed || spark}
				<line x1="420" y1="20" x2="290" y2="92" class="stick" />
				<line x1="420" y1="20" x2="372" y2="46" class="handle" />
				<text x="408" y="14" class="t" text-anchor="end">shorting stick</text>
			{/if}
			{#if spark}
				<path d="M286 92 l-8 -6 l4 10 l-10 -4 l6 10" class="spark" />
				<circle cx="284" cy="94" r="12" class="flash" />
			{/if}

			<!-- cover and interlock -->
			<rect x="196" y="24" width="14" height="10" rx="2" class={['switch', !coverOn && 'open']} />
			<text x="203" y="20" class="t" text-anchor="middle">interlock</text>
			{#if coverOn}
				<rect x="118" y="38" width="310" height="143" rx="8" class="cover" />
				<text x="273" y="108" class="t cover-t" text-anchor="middle">cover on: the inside is hidden</text>
			{/if}
		</svg>

		<div class="side">
			<div class="meter" aria-live="polite">
				<span class="ml">METER</span>
				<span class="mv mono">{display}</span>
				<span class="ms">{proven ? 'checked ✓' : 'not checked'}</span>
			</div>
			{#if failedProof && !swapped}
				<button class="btn small" onclick={swap} disabled={busy}>Swap the meter</button>
			{/if}
			<div class="actions">
				{#each ACTIONS as a (a.label)}
					<button class={['btn', 'small', a.primary && 'primary']} onclick={a.fn} disabled={busy}>{a.label}</button>
				{/each}
			</div>
		</div>
	</div>

	{#if result}
		<div class={['result', result.kind]} aria-live="assertive">
			<p><b>{result.kind === 'zap' ? '⚡ ' : ''}{result.text}</b></p>
			{#if result.kind === 'pass'}
				{#if allDone}
					<p class="small">All three amplifiers done safely. The routine: switch off, unplug, cover off, shorting stick, check the meter, measure, then touch.</p>
				{:else}
					<button class="btn small primary" onclick={nextRound}>Next amplifier →</button>
				{/if}
			{:else}
				<button class="btn small primary" onclick={again}>Try this round again</button>
			{/if}
		</div>
	{/if}

	<ol class="log small" aria-label="What you did">
		{#each log as l, i (i)}
			<li class={l.kind}>{l.text}</li>
		{:else}
			<li class="muted">Your steps will be listed here. The meter is the only way to know the voltage.</li>
		{/each}
	</ol>
</div>

<style>
	.head {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 0.5rem;
	}
	.intro {
		margin: 0;
	}
	.rounds {
		list-style: none;
		display: flex;
		gap: 0.3rem;
		padding: 0;
		margin: 0;
	}
	.rounds li {
		margin: 0;
	}
	.rounds li {
		width: 1.8rem;
		height: 1.8rem;
		border-radius: 50%;
		display: grid;
		place-items: center;
		border: 1px solid var(--line-strong);
		font: 700 0.8rem var(--font-sans);
	}
	.rounds li.now {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.rounds li.done {
		background: var(--ok-soft);
		color: var(--ok);
		border-color: transparent;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: 1rem;
		align-items: start;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.t {
		font: 600 10.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.ok-t {
		fill: var(--ok);
	}
	.bad-t {
		fill: var(--bad);
		font-weight: 800;
	}
	.socket {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.plug {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.lead {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 4;
	}
	.case {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.cover {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.cover-t {
		fill: var(--muted);
	}
	.lamp {
		fill: var(--surface-3);
		stroke: var(--line-strong);
	}
	.lamp.on {
		fill: var(--accent);
	}
	.w {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}
	.plate {
		stroke: var(--ink);
		stroke-width: 4;
	}
	.charged {
		fill: var(--bad-soft);
		stroke: var(--bad);
	}
	.stick {
		stroke: var(--ink-2);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.handle {
		stroke: var(--accent);
		stroke-width: 8;
		stroke-linecap: round;
	}
	.spark {
		fill: none;
		stroke: var(--accent);
		stroke-width: 3;
	}
	.flash {
		fill: var(--accent);
		opacity: 0.35;
	}
	.switch {
		fill: var(--surface-3);
		stroke: var(--ink-2);
	}
	.switch.open {
		fill: var(--accent-soft);
		stroke: var(--accent);
	}
	.side {
		display: grid;
		gap: 0.5rem;
	}
	.meter {
		display: grid;
		grid-template-columns: auto 1fr;
		grid-template-rows: auto auto;
		gap: 0 0.6rem;
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		align-items: center;
	}
	.ml {
		font: 800 0.65rem var(--font-sans);
		letter-spacing: 0.12em;
		color: var(--glow);
	}
	.mv {
		grid-row: span 2;
		font-size: 1.6rem;
		font-weight: 700;
		text-align: right;
		color: var(--glow);
	}
	.ms {
		font-size: 0.72rem;
		color: var(--night-ink);
		opacity: 0.75;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.actions .btn {
		white-space: normal;
		text-align: left;
	}
	.result {
		margin: 0.75rem 0 0.25rem;
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
	}
	.result p {
		margin: 0 0 0.4rem;
	}
	.result.zap {
		background: var(--bad-soft);
	}
	.result.lucky {
		background: var(--accent-soft);
	}
	.result.pass {
		background: var(--ok-soft);
	}
	.log {
		margin: 0.6rem 0 0;
		padding-left: 1.4rem;
		max-height: 12rem;
		overflow-y: auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding-top: 0.4rem;
		padding-bottom: 0.4rem;
	}
	.log li {
		margin: 0.1rem 0;
	}
	.log li.bad {
		color: var(--bad);
		font-weight: 600;
	}
	.log li.good {
		color: var(--ok);
	}
	.log li.warn {
		color: var(--accent-ink);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
