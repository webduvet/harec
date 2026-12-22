<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { spellWords } from '#lib/content/data/phonetic';

	const w = useWidget();

	const ME = 'EI7GT';
	const FRIEND = 'SP2KVM';
	type Scene = { who: 'me' | 'friend'; text: string; front: string; call: string; end: string; why: string };
	const SCENES: Scene[] = [
		{ who: 'me', text: 'At home in Athlone, on your usual radio.', front: '', call: ME, end: '', why: 'At home: your call sign, exactly as issued.' },
		{ who: 'me', text: 'A radio fitted in your car, driving to Sligo.', front: '', call: ME, end: '/M', why: 'A station installed in a land vehicle adds /M (“slash mobile”).' },
		{ who: 'me', text: 'Hiking in the Wicklow Mountains with a handheld radio.', front: '', call: ME, end: '', why: 'Walking is not a vehicle, and /P isn’t allowed: plain call sign.' },
		{ who: 'me', text: 'Sailing on Lough Derg (a lake), with the boat owner’s OK.', front: '', call: ME, end: '/MM', why: 'Any water counts, lakes and rivers too: /MM (“slash maritime mobile”).' },
		{ who: 'me', text: 'A week in a holiday cottage on Arranmore, an island off the Donegal coast.', front: '', call: 'EJ7GT', end: '', why: 'On an Irish offshore island, swap EI for EJ. No slash, no application.' },
		{ who: 'me', text: 'A summer holiday in Split, Croatia.', front: '9A/', call: ME, end: '', why: 'Abroad: the host prefix and a slash go in front of your own call.' },
		{ who: 'me', text: 'Visiting your cousins in Belfast, Northern Ireland.', front: 'MI/', call: ME, end: '', why: 'Northern Ireland is in the UK, so you’re abroad. The UK wants visitors to use the M form: MI/.' },
		{ who: 'friend', text: 'Your Polish friend Kasia comes to stay with you in Westport, County Mayo.', front: 'EI/', call: FRIEND, end: '', why: 'A visitor to Ireland puts EI/ in front of her own call sign.' },
		{ who: 'friend', text: 'On a day trip to Clare Island, off the Mayo coast, Kasia sets up her radio in a field on the island.', front: 'EJ/', call: FRIEND, end: '', why: 'On an Irish offshore island, visitors use EJ/ instead of EI/.' }
	];
	const FRONTS = ['', 'EI/', 'EJ/', '9A/', 'MI/', 'GI/'];
	const ENDS = ['', '/M', '/MM', '/P', '/QRP', '/9A'];
	/** what each prefix in front means, for "not where you are now" feedback */
	const NAMES: Record<string, string> = {
		'EI/': 'Ireland',
		'EJ/': 'the Irish offshore islands',
		'9A/': 'Croatia',
		'MI/': 'Northern Ireland (UK)',
		'GI/': 'Northern Ireland (UK)'
	};

	let i = $state(0);
	// every scene starts with nothing picked, so each answer has to be built ("nothing" is a real choice)
	let front = $state<string | null>(null);
	let mine = $state<string | null>(null);
	let end = $state<string | null>(null);
	let fb = $state<{ ok: boolean; text: string } | null>(null);
	let results = $state<('first' | 'retry' | null)[]>(SCENES.map(() => null));
	// remembered per situation, so leaving and coming back doesn't turn a miss into a "first try"
	let missed = $state<boolean[]>(SCENES.map(() => false));

	const scene = $derived(SCENES[i]);
	const calls = $derived(scene.who === 'me' ? [ME, 'EJ7GT'] : [FRIEND, 'EI2KVM']);
	const ready = $derived(front !== null && mine !== null && end !== null);
	const built = $derived(`${front ?? ''}${mine ?? '?'}${end ?? ''}`);
	const spoken = $derived.by(() => {
		if (!ready) return '';
		const parts: string[] = [];
		if (front) parts.push(spellWords(front.slice(0, -1)).join(' '), 'slash');
		parts.push(spellWords(mine!).join(' '));
		if (end === '/M') parts.push('slash mobile');
		else if (end === '/MM') parts.push('slash maritime mobile');
		else if (end) parts.push('slash', spellWords(end.slice(1)).join(' '));
		return parts.join(' ');
	});
	const firstTry = $derived(results.filter((r) => r === 'first').length);
	const allDone = $derived(results.every(Boolean));

	function reason(): string {
		const s = scene;
		if ((end === '/P' || end === '/QRP') && (s.front === '9A/' || s.front === 'MI/'))
			return `Abroad, the host country’s rules apply, and nothing here calls for ${end}. You need the host prefix in front of your own call sign, with nothing on the end.`;
		if (end === '/P') return '/P isn’t allowed under Irish rules. You may say “operating portable” in words, but don’t add it to your call sign.';
		if (end === '/QRP') return '/QRP isn’t allowed under Irish rules. Say “low power” in words if you like.';
		if (end === '/9A') {
			if (s.front === '9A/') return 'Right country, wrong end: the host country’s prefix goes in front of your call, not after it.';
			if (s.who === 'friend') return '9A is Croatia’s prefix, and Kasia is in Ireland. A visitor’s host prefix goes in front anyway: EI/ or EJ/.';
			return '9A is Croatia’s prefix, and you’re not in Croatia. (Abroad, the host prefix goes in front of your call, not after it.)';
		}
		if (s.who === 'me' && (front === 'EI/' || front === 'EJ/'))
			return `EI/ and EJ/ with a slash are for visitors from other countries, never in front of an Irish call sign.${s.call === 'EJ7GT' ? ' On an island, an Irish licensee just changes EI to EJ.' : ''}`;
		if (mine !== s.call) {
			if (s.who === 'friend') return 'A visitor keeps her own call sign. She doesn’t swap her prefix for EI: she puts EI/ or EJ/ in front.';
			if (mine === 'EJ7GT') return 'EJ is only for Irish offshore islands.';
			return 'On an Irish offshore island you change EI to EJ.';
		}
		if (front !== s.front) {
			if (front === 'GI/' && s.front === 'MI/') return 'Northern Ireland is right, but the UK asks visitors to use the M form: MI/, not GI/.';
			if (!front && s.front === 'MI/') return 'Belfast is in Northern Ireland, which is part of the UK: you’re abroad, so a prefix goes in front.';
			if (!front && s.front) return 'You’re a visitor here: the host’s prefix goes in front of the call sign.';
			if (front === 'EJ/' && s.front === 'EI/') return 'EJ/ is only for Irish offshore islands. Westport is on the mainland.';
			if (front === 'EI/' && s.front === 'EJ/') return 'On an Irish offshore island, visitors use EJ/, not EI/.';
			return front ? `${front} is the prefix for ${NAMES[front]}, not for where you are now.` : 'You’re abroad: put the host prefix in front.';
		}
		if (end !== s.end) {
			if (s.end === '/M' && !end) return 'Your radio is fitted in the car, so add /M.';
			if (s.end === '/M' && end === '/MM') return '/MM is for water. On the road it’s /M.';
			if (s.end === '/MM' && end === '/M') return '/M is for land vehicles. On any water, a lake included, it’s /MM.';
			if (s.end === '/MM' && !end) return 'You’re on water: add /MM.';
			if (end === '/M') return '/M is only for a station installed in a land vehicle, not for walking, a tent or another house.';
			if (end === '/MM') return '/MM is only for operating on water.';
		}
		return 'Not quite.';
	}

	function check() {
		if (!ready) return;
		const s = scene;
		if (front === s.front && mine === s.call && end === s.end) {
			results[i] = missed[i] ? 'retry' : 'first';
			fb = { ok: true, text: `✓ ${built}. ${s.why}` };
			if (results.every(Boolean)) w.complete();
		} else {
			missed[i] = true;
			fb = { ok: false, text: `✗ ${reason()}` };
		}
	}
	function go(k: number) {
		i = k;
		// a solved scene shows its answer; an open one starts empty
		const s = SCENES[k];
		const solved = !!results[k];
		front = solved ? s.front : null;
		mine = solved ? s.call : null;
		end = solved ? s.end : null;
		fb = solved ? { ok: true, text: `✓ ${s.front}${s.call}${s.end}. ${s.why}` } : null;
	}
	function nextOpen() {
		const k = SCENES.findIndex((_, j) => j > i && !results[j]);
		const any = k >= 0 ? k : SCENES.findIndex((_, j) => !results[j]);
		if (any >= 0) go(any);
	}
</script>

<div class="wc">
	<div class="dots" role="group" aria-label="Situations">
		{#each SCENES as _, k (k)}
			<button
				class={['dot', k === i && 'cur', results[k] && 'ok']}
				aria-label="Situation {k + 1}{results[k] ? ', done' : ''}"
				aria-current={k === i ? 'step' : undefined}
				onclick={() => go(k)}>{results[k] ? '✓' : k + 1}</button
			>
		{/each}
		<span class="tiny muted">first try: {firstTry}/{SCENES.length}</span>
	</div>

	<div class="scene">
		<span class={['who', scene.who === 'friend' && 'friend']}
			>{#if scene.who === 'me'}You: {ME}, Irish licence{:else}Kasia: {FRIEND}, Polish licence (<Abbr t="CEPT" />){/if}</span
		>
		<p>{scene.text}</p>
	</div>

	<div class="builder">
		<fieldset disabled={!!results[i]}>
			<legend>In front</legend>
			{#each FRONTS as f (f)}
				<label class={['opt', front === f && 'on']}><input type="radio" name="wc-front" value={f} bind:group={front} onchange={() => (fb = null)} />{f || 'nothing'}</label>
			{/each}
		</fieldset>
		<fieldset disabled={!!results[i]}>
			<legend>Call sign</legend>
			{#each calls as c (c)}
				<label class={['opt', mine === c && 'on']}><input type="radio" name="wc-call" value={c} bind:group={mine} onchange={() => (fb = null)} />{c}</label>
			{/each}
		</fieldset>
		<fieldset disabled={!!results[i]}>
			<legend>At the end</legend>
			{#each ENDS as e (e)}
				<label class={['opt', end === e && 'on']}><input type="radio" name="wc-end" value={e} bind:group={end} onchange={() => (fb = null)} /><span><AbbrText text={e || 'nothing'} interactive={false} /></span></label>
			{/each}
		</fieldset>
	</div>

	<div class="preview">
		<span class="built mono">{built}</span>
		<span class="small muted">{ready ? `said: “${spoken}”` : 'Pick one option in each box. “nothing” counts as a choice.'}</span>
	</div>

	<div class="row" style="--gap: 0.4rem">
		{#if results[i]}
			{#if !allDone}<button class="btn small primary" onclick={nextOpen}>Next situation →</button>{/if}
		{:else}
			<button class="btn small primary" onclick={check} disabled={!ready}>Check</button>
		{/if}
	</div>
	<div aria-live="polite">
		{#if fb}<p class={['small', 'fb', fb.ok ? 'ok' : 'bad']}><AbbrText text={fb.text} /></p>{/if}
		{#if allDone}<p class="small good">All 9 situations right. You can sign on in Ireland and abroad!</p>{/if}
	</div>
</div>

<style>
	.dots {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		margin-bottom: 0.6rem;
	}
	.dot {
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		font: 700 0.8rem var(--font-sans);
		cursor: pointer;
	}
	.dot.cur {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.dot.ok {
		background: var(--ok-soft);
		border-color: var(--ok);
		color: var(--ok);
	}
	.dots .muted {
		margin-left: 0.4rem;
	}
	.scene {
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border-left: 4px solid var(--accent);
	}
	.scene p {
		margin: 0.25rem 0 0;
		font-weight: 600;
	}
	.who {
		display: inline-block;
		font-size: 0.75rem;
		font-weight: 700;
		padding: 0.05rem 0.5rem;
		border-radius: 999px;
		background: var(--info-soft);
		color: var(--info);
	}
	.who.friend {
		background: var(--accent-soft);
		color: var(--accent-ink);
	}
	.builder {
		display: grid;
		grid-template-columns: 1.2fr 0.8fr 1.2fr;
		gap: 0.6rem;
		margin: 0.7rem 0;
	}
	fieldset {
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.3rem 0.5rem 0.5rem;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-content: flex-start;
	}
	legend {
		font-size: 0.75rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
		padding: 0 0.25rem;
	}
	.opt {
		position: relative;
		display: inline-flex;
		align-items: center;
		font: 600 0.85rem var(--font-mono);
		padding: 0.2rem 0.55rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 999px;
		cursor: pointer;
		background: var(--surface);
	}
	.opt input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.opt.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	fieldset:disabled .opt {
		cursor: default;
	}
	fieldset:disabled .opt:not(.on) {
		opacity: 0.45;
	}
	.opt:focus-within {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
	.preview {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
		padding: 0.6rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--line);
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		margin-bottom: 0.6rem;
		text-align: center;
	}
	.preview .muted {
		color: #aab3c4;
	}
	.built {
		font-size: 1.7rem;
		font-weight: 800;
		letter-spacing: 0.05em;
	}
	.fb {
		margin: 0.6rem 0 0;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.fb.ok {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.builder {
			grid-template-columns: 1fr;
		}
	}
</style>
