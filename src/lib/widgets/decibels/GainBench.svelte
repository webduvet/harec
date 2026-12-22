<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { ratioOf, ratioText, recipe, wattsText } from '#lib/content/data/decibels';

	const w = useWidget();
	type Kind = 'gain' | 'output' | 'loss' | 'input';
	type Device = 'amp' | 'cable' | 'att';
	interface Item {
		kind: Kind;
		device: Device;
		pin: number;
		pout: number;
		/** gain in dB, or the loss in dB (positive number) for cables and attenuators */
		db: number;
	}
	const KINDS: { kind: Kind; label: string }[] = [
		{ kind: 'gain', label: 'Find the gain' },
		{ kind: 'output', label: 'Find the output' },
		{ kind: 'loss', label: 'Through a loss' },
		{ kind: 'input', label: 'Find the input' }
	];
	const tidy = (v: number) => Number(v.toPrecision(10));

	function make(kind: Kind, r: Rng): Item {
		if (kind === 'loss') {
			const pin = r.pick([10, 20, 50, 100, 400]);
			const db = r.pick([3, 6, 10, 20]);
			return { kind, device: r.chance(0.5) ? 'cable' : 'att', pin, pout: tidy(pin / ratioOf(db)), db };
		}
		if (kind === 'input') {
			for (;;) {
				const pout = r.pick([50, 100, 200, 400]);
				const db = r.pick([3, 6, 10, 13, 16, 20]);
				const pin = tidy(pout / ratioOf(db));
				if (pin >= 0.5) return { kind, device: 'amp', pin, pout, db };
			}
		}
		for (;;) {
			const pin = r.pick([1, 2, 4, 5, 10, 25]);
			const db = r.pick([3, 6, 7, 9, 10, 13, 14, 16, 20]);
			const pout = tidy(pin * ratioOf(db));
			if (pout <= 1000 && pout >= 2) return { kind, device: 'amp', pin, pout, db };
		}
	}

	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	// first bench is fixed so the server and the browser draw the same thing
	let item = $state<Item>({ kind: 'gain', device: 'amp', pin: 5, pout: 100, db: 13 });
	let answer = $state('');
	let phase = $state<'ask' | 'right' | 'wrong' | 'shown'>('ask');
	let feedback = $state('');
	let unread = $state(false); // the message is about reading the box, not about the answer
	let solved = $state<Partial<Record<Kind, boolean>>>({});

	const unit = $derived(item.kind === 'gain' ? 'dB' : 'W');
	const truth = $derived(item.kind === 'gain' ? item.db : item.kind === 'input' ? item.pin : item.pout);
	const ratio = $derived(ratioOf(item.db));

	const question = $derived.by(() => {
		const dev = item.device === 'amp' ? 'amplifier' : item.device === 'cable' ? 'cable' : 'attenuator';
		switch (item.kind) {
			case 'gain':
				return `${wattsText(item.pin)} goes in and ${wattsText(item.pout)} comes out. What is the amplifier’s gain in dB?`;
			case 'output':
				return `${wattsText(item.pin)} goes into an amplifier with ${item.db} dB of gain. How much power comes out?`;
			case 'loss':
				return `${wattsText(item.pin)} goes into ${dev === 'attenuator' ? 'an' : 'a'} ${dev} that loses ${item.db} dB. How much power comes out?`;
			case 'input':
				return `An amplifier with ${item.db} dB of gain delivers ${wattsText(item.pout)}. How much power is going in?`;
		}
	});

	const working = $derived.by(() => {
		const r = ratioText(ratio);
		const up = recipe(item.db);
		// "13 dB = 10 + 3 → ×10 ×2 = ×20", or just "10 dB is ×10" when it is a single hop
		const conv = up.dbs.includes(' ') ? `${item.db} dB = ${up.dbs} → ${up.times} = ${r}` : `${item.db} dB is ${r}`;
		switch (item.kind) {
			case 'gain':
				return up.dbs.includes(' ')
					? `${wattsText(item.pout)} ÷ ${wattsText(item.pin)} = ${r}. That is ${up.times}, so ${up.dbs} = ${item.db} dB.`
					: `${wattsText(item.pout)} ÷ ${wattsText(item.pin)} = ${r}, which is ${item.db} dB.`;
			case 'output':
				return `${conv}. ${wattsText(item.pin)} × ${ratio} = ${wattsText(item.pout)}.`;
			case 'loss': {
				const down = recipe(-item.db);
				const lossIs = down.dbs.includes(' ') ? `${down.dbs} dB → ${down.times} = ${ratioText(1 / ratio)}` : `${ratioText(1 / ratio)}`;
				return `A ${item.db} dB loss is ${lossIs}. ${wattsText(item.pin)} ÷ ${ratio} = ${wattsText(item.pout)}.`;
			}
			case 'input':
				return `${conv}. The input is smaller than the output: ${wattsText(item.pout)} ÷ ${ratio} = ${wattsText(item.pin)}.`;
		}
	});

	const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= Math.abs(b) * tol + 1e-9;
	function diagnose(v: number): string {
		const { pin, pout, db, kind } = item;
		if (kind === 'gain') {
			if (near(v, -db, 0.03)) return 'It got stronger, so the gain is positive. Divide OUT by IN.';
			if (near(v, ratio, 0.01)) return `That’s the ratio (${ratioText(ratio)}). Now turn it into decibels with 3s and 10s.`;
			if (near(v, pout - pin, 0.01)) return 'That’s the difference in watts. Decibels compare by dividing: out ÷ in.';
			if (near(v, 2 * db, 0.03)) return 'That’s double: doubling the decibels is the rule for voltages. For power, use the table as it is.';
			return `Divide out by in, then build that ratio from ×10s and ×2s.`;
		}
		if (kind === 'output') {
			if (near(v, pin + db, 0.01)) return 'You added decibels to watts. Turn the dB into a ratio first, then multiply.';
			if (near(v, pin * db, 0.01)) return `${db} dB is not ×${db}. Build the ratio from +10 dB (×10) and +3 dB (×2).`;
			if (near(v, pin / ratio, 0.03)) return 'It’s an amplifier: the power goes up, so multiply.';
			return `Turn ${db} dB into a ratio, then multiply the input by it.`;
		}
		if (kind === 'loss') {
			if (near(v, pin * ratio, 0.03)) return 'That’s a gain. A loss means less comes out: divide.';
			if (near(v, pin - db, 0.01)) return 'You took decibels away from watts. Turn the dB into a ratio first.';
			if (near(v, pin / db, 0.01)) return `${db} dB is not ÷${db}. Build the ratio from 10 dB (×10) and 3 dB (×2).`;
			return `Turn ${db} dB into a ratio, then divide the input by it.`;
		}
		if (near(v, pout * ratio, 0.03)) return 'The amplifier makes the power bigger, so the input must be smaller than the output: divide.';
		if (near(v, pout - db, 0.01)) return 'You took decibels away from watts. Turn the dB into a ratio first.';
		if (near(v, pout / db, 0.01)) return `${db} dB is not ×${db}. Build the ratio from ×10s and ×2s.`;
		return `Turn ${db} dB into a ratio, then divide the output by it.`;
	}

	function check() {
		if (phase === 'right' || phase === 'shown') return;
		const read = readNumber(answer, unit);
		unread = read.value === null;
		if (read.value === null) {
			phase = 'wrong';
			feedback = read.problem || `Type your answer in the box first, in ${unit}.`;
			return;
		}
		const v = read.value;
		const ok = item.kind === 'gain' ? Math.abs(v - truth) <= 0.3 : near(v, truth, 0.03);
		if (ok) {
			phase = 'right';
			feedback = `Right! ${working}`;
			solved[item.kind] = true;
			if (KINDS.every((k) => solved[k.kind])) w.complete();
		} else {
			phase = 'wrong';
			feedback = diagnose(v);
		}
	}
	function show() {
		if (phase === 'right') return;
		phase = 'shown';
		feedback = working;
	}
	function next() {
		// the next unsolved kind after the one on screen, so that every kind comes round; any kind once all are solved
		const at = KINDS.findIndex((k) => k.kind === item.kind);
		const ahead = [...KINDS.slice(at + 1), ...KINDS.slice(0, at + 1)];
		const kind = ahead.find((k) => !solved[k.kind])?.kind ?? random().pick(KINDS).kind;
		item = make(kind, random());
		answer = '';
		phase = 'ask';
		feedback = '';
		unread = false;
	}
	/** A message about what was in the box goes away once the box is edited; hints about a wrong answer stay. */
	function edited() {
		if (!unread || phase !== 'wrong') return;
		unread = false;
		phase = 'ask';
		feedback = '';
	}

	const known = (k: 'in' | 'out' | 'db') =>
		phase !== 'ask' && phase !== 'wrong' ? true : k === 'db' ? item.kind !== 'gain' : k === 'in' ? item.kind !== 'input' : item.kind === 'gain' || item.kind === 'input';
	const dbLabel = $derived(
		item.device === 'amp' ? (known('db') ? `+${item.db} dB` : '? dB') : `loses ${item.db} dB`
	);
	const name = $derived(item.device === 'amp' ? 'Amplifier' : item.device === 'cable' ? 'Cable' : 'Attenuator');
	const aria = $derived(
		`Test bench: ${known('in') ? wattsText(item.pin) : 'unknown power'} into ${name.toLowerCase()} ${dbLabel.replace('?', 'unknown')}, ${known('out') ? wattsText(item.pout) : 'unknown power'} out.`
	);
</script>

<div class="gb">
	<svg viewBox="0 0 600 176" role="img" aria-label={aria}>
		<defs>
			<marker id="gb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" class="ahead" />
			</marker>
		</defs>
		<!-- IN meter -->
		<rect x="10" y="38" width="140" height="84" rx="10" class="meter" />
		<text x="80" y="60" class="mlab" text-anchor="middle">IN</text>
		<text x="80" y="102" class={['mval', !known('in') && 'ask']} text-anchor="middle">{known('in') ? wattsText(item.pin) : '? W'}</text>
		<!-- OUT meter -->
		<rect x="450" y="38" width="140" height="84" rx="10" class="meter" />
		<text x="520" y="60" class="mlab" text-anchor="middle">OUT</text>
		<text x="520" y="102" class={['mval', !known('out') && 'ask']} text-anchor="middle">{known('out') ? wattsText(item.pout) : '? W'}</text>
		<!-- arrows -->
		<line x1="152" y1="80" x2="222" y2="80" class="flow" marker-end="url(#gb-arrow)" />
		<line x1="378" y1="80" x2="448" y2="80" class="flow" marker-end="url(#gb-arrow)" />
		<!-- device -->
		{#if item.device === 'amp'}
			<path d="M236 40 L236 120 L366 80 Z" class="amp" />
		{:else if item.device === 'cable'}
			<path
				d="M226 80 C246 80 246 52 262 52 C278 52 278 108 294 108 C310 108 310 52 326 52 C342 52 342 108 358 108 C366 108 370 92 374 80"
				class="cable"
			/>
		{:else}
			<line x1="226" y1="80" x2="254" y2="80" class="wire" />
			<rect x="254" y="62" width="92" height="36" rx="3" class="att" />
			<line x1="346" y1="80" x2="374" y2="80" class="wire" />
		{/if}
		<text x="300" y="26" class={['dlab', item.device !== 'amp' && 'loss', !known('db') && 'ask']} text-anchor="middle">{dbLabel}</text>
		<text x="300" y="150" class="dname" text-anchor="middle">{name}</text>
	</svg>

	<p class="q"><AbbrText text={question} /></p>
	<form
		class="row ans"
		style="--gap: 0.5rem"
		onsubmit={(e) => {
			e.preventDefault();
			check();
		}}
	>
		<label class="row" style="--gap: 0.35rem">
			<input class="mono" bind:value={answer} oninput={edited} inputmode="text" autocomplete="off" aria-label="Your answer in {unit}" disabled={phase === 'right' || phase === 'shown'} />
			<span class="mono">{unit}</span>
		</label>
		<button class="btn small primary" disabled={phase === 'right' || phase === 'shown'}>Check</button>
		<button type="button" class="btn small ghost" onclick={show} disabled={phase === 'right' || phase === 'shown'}>Show me</button>
		<button type="button" class="btn small" onclick={next}>New bench test</button>
		<!-- the live note steps aside while the message below is already about reading the box -->
		{#if phase !== 'right' && phase !== 'shown' && !unread}<NumberNote text={answer} {unit} />{/if}
	</form>
	<p class={['small', 'fb', phase]} aria-live="polite">
		{#if feedback}<AbbrText text={feedback} />{#if phase === 'shown'}
				<span class="muted"> (Shown, so this one doesn’t count. Try a new one.)</span>{/if}{:else}<span class="muted"
				>Tip: did the power go up or down? Then build the ratio from ×10 (10 dB) and ×2 (3 dB).</span
			>{/if}
	</p>
	<div class="chips" aria-label="Bench tests solved on your own">
		{#each KINDS as k (k.kind)}
			<span class={['chip', solved[k.kind] && 'ok', item.kind === k.kind && !solved[k.kind] && 'accent']}>{solved[k.kind] ? '✓' : '○'} {k.label}</span>
		{/each}
	</div>
</div>

<style>
	svg {
		width: 100%;
		max-width: 620px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.meter {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.mlab {
		font: 800 14px var(--font-sans);
		letter-spacing: 0.1em;
		fill: var(--muted);
	}
	.mval {
		font: 800 28px var(--font-mono);
		fill: var(--ink);
	}
	.mval.ask,
	.dlab.ask {
		fill: var(--accent);
	}
	.flow {
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.ahead {
		fill: var(--ink-2);
	}
	.amp {
		fill: var(--series-soft);
		stroke: var(--series);
		stroke-width: 3;
		stroke-linejoin: round;
	}
	.cable {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 4;
		stroke-dasharray: 9 5;
		stroke-linecap: round;
	}
	.wire {
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.att {
		fill: var(--surface);
		stroke: var(--series-2);
		stroke-width: 3;
		stroke-dasharray: 8 4;
	}
	.dlab {
		font: 800 20px var(--font-mono);
		fill: var(--series);
	}
	.dlab.loss {
		fill: var(--series-2);
	}
	.dname {
		font: 700 16px var(--font-sans);
		fill: var(--ink);
	}
	.q {
		margin: 0.75rem 0 0.4rem;
		font-weight: 600;
	}
	.ans {
		flex-wrap: wrap;
		align-items: center;
	}
	.ans input {
		width: 7rem;
	}
	.fb {
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		margin: 0.6rem 0;
	}
	.fb.right {
		background: var(--ok-soft);
	}
	.fb.wrong {
		background: var(--bad-soft);
	}
	.fb.shown {
		background: var(--info-soft);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	@media (max-width: 640px) {
		.mval {
			font-size: 34px;
		}
		.mlab,
		.dname {
			font-size: 22px;
		}
		.dlab {
			font-size: 26px;
		}
	}
</style>
