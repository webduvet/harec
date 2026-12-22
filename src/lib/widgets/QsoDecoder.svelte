<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';

	const w = useWidget();
	const rng = makeRng(randomSeed());

	/** Tokens worth decoding, with their meaning in this context. */
	const MEANINGS: Record<string, string> = {
		'QRL?': 'Is this frequency in use?',
		CQ: 'Calling any station',
		DE: 'From (this is)',
		K: 'Over: go ahead',
		KN: 'Over: only the station I called may reply',
		R: 'Received, all copied',
		UR: 'Your',
		RST: 'Signal report (readability, strength, tone)',
		QTH: 'My location is',
		QSB: 'Your signal is fading',
		PSE: 'Please',
		QRS: 'Send more slowly',
		QRM: 'I am getting interference',
		QSY: 'Change frequency to',
		'QSL?': 'Can you confirm receipt?',
		QSL: 'I confirm receipt',
		QSO: 'Contact',
		'73': 'Best regards',
		QRT: 'I am closing down'
	};
	const ALL = Object.values(MEANINGS);
	/** Near-synonyms: never offer one as a wrong option for the other (R = received/confirmed, like QSL). */
	const CLASH: Record<string, string[]> = { R: ['QSL'], QSL: ['R'] };

	const LINES: { from: string; text: string; plain: string }[] = [
		{ from: 'EI9QRV', text: 'QRL?', plain: 'Is anybody using this frequency?' },
		{ from: 'EI9QRV', text: 'QRL?', plain: 'Nobody answered. Asking once more, to be sure.' },
		{ from: 'EI9QRV', text: 'CQ CQ CQ DE EI9QRV EI9QRV EI9QRV K', plain: 'Calling anyone, this is EI9QRV, over.' },
		{ from: 'F5XYZ', text: 'EI9QRV DE F5XYZ KN', plain: 'EI9QRV, this is F5XYZ calling you. Over, to you only.' },
		{
			from: 'EI9QRV',
			text: 'F5XYZ DE EI9QRV GM UR RST 579 QTH DUBLIN NAME ANDY K',
			plain: 'Good morning. Your report is 579. I am in Dublin, my name is Andy. Over.'
		},
		{
			from: 'F5XYZ',
			text: 'EI9QRV DE F5XYZ R UR RST 559 QSB QTH LYON PSE QRS K',
			plain: 'Received all. Your report is 559, with fading. I am in Lyon. Please send slower. Over.'
		},
		{ from: 'EI9QRV', text: 'R QRS. QRM HR PSE QSY 7025 K', plain: 'OK, slowing down. I have interference here, please move to 7.025 MHz. Over.' },
		{ from: 'F5XYZ', text: 'QSL? TNX QSO 73 K', plain: 'Did you get that? Thanks for the contact, best regards. Over.' },
		{ from: 'EI9QRV', text: 'QSL TNX 73 QRT', plain: 'Confirmed, thanks, best regards. I am closing down.' }
	];

	type Tok = { word: string; key: string | null; id: string };
	const lines = LINES.map((l, li) => ({
		...l,
		tokens: l.text.split(' ').map((raw, ti): Tok => {
			const word = raw.replace(/\.$/, '');
			return { word: raw, key: word in MEANINGS ? word : null, id: `${li}-${ti}` };
		})
	}));
	// once a code is decoded, every occurrence of it counts as decoded
	const decodable = [...new Set(lines.flatMap((l) => l.tokens.map((t) => t.key).filter((k): k is string => !!k)))];

	let solved = $state<Record<string, boolean>>({});
	let mistakes = $state(0);
	let open = $state<{ tok: Tok; options: string[] } | null>(null);
	let wrongPick = $state<string | null>(null);

	function ask(tok: Tok) {
		if (!tok.key || solved[tok.key]) return;
		const correct = MEANINGS[tok.key];
		const clash = (CLASH[tok.key] ?? []).map((k) => MEANINGS[k]);
		const opts = rng.shuffle([correct, ...rng.sample(ALL.filter((m) => m !== correct && !clash.includes(m)), 2)]);
		open = { tok, options: opts };
		wrongPick = null;
	}

	function choose(opt: string) {
		if (!open || !open.tok.key) return;
		if (opt === MEANINGS[open.tok.key]) {
			solved[open.tok.key] = true;
			open = null;
			const done = decodable.every((k) => solved[k]);
			if (done && mistakes <= 3) w.complete();
		} else {
			mistakes++;
			wrongPick = opt;
		}
	}
	const solvedCount = $derived(decodable.filter((k) => solved[k]).length);
	const lineDone = (l: (typeof lines)[number]) => l.tokens.every((t) => !t.key || solved[t.key]);
</script>

<div class="qso">
	<div class="spread small">
		<span>Click a highlighted code to decode it (decoding one decodes every copy). A finished line shows its plain-language translation.</span>
		<span class="mono">{solvedCount}/{decodable.length} · mistakes {mistakes}</span>
	</div>
	<ol class="log">
		{#each lines as l, li (li)}
			<li>
				<span class={['who mono', { me: l.from === 'EI9QRV' }]}>{l.from}</span>
				<span class="text mono">
					{#each l.tokens as t (t.id)}
						{#if t.key}
							<button class={['tok', { solved: solved[t.key], active: open?.tok.id === t.id }]} onclick={() => ask(t)} title={solved[t.key] ? MEANINGS[t.key] : 'Decode'}>
								{t.word}
							</button>
						{:else}
							<span class="plain">{t.word}</span>
						{/if}
						{' '}
					{/each}
				</span>
				{#if lineDone(l)}<span class="translation small">{l.plain}</span>{/if}
			</li>
		{/each}
	</ol>

	{#if open}
		<div class="pop">
			<div class="small">What does <b class="mono">{open.tok.word}</b> mean here?</div>
			<div class="row" style="--gap: 0.4rem">
				{#each open.options as o (o)}
					<button class={['btn small', { wrong: wrongPick === o }]} onclick={() => choose(o)}>{o}</button>
				{/each}
				<button class="btn small ghost" onclick={() => (open = null)}>Close</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.log {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0;
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.75rem 1rem;
	}
	.log li {
		display: grid;
		grid-template-columns: 5.5rem 1fr;
		gap: 0.2rem 0.75rem;
		padding: 0.3rem 0;
		border-bottom: 1px solid #ffffff12;
	}
	.who {
		color: #9aa3b5;
		font-size: 0.8rem;
		padding-top: 0.15rem;
	}
	.who.me {
		color: var(--glow);
	}
	.text {
		font-size: 0.95rem;
		line-height: 1.9;
	}
	.tok {
		font: inherit;
		border: 1px dashed var(--glow);
		background: #ffb5471a;
		color: var(--glow);
		border-radius: 4px;
		padding: 0 0.3rem;
		cursor: pointer;
	}
	.tok.active {
		background: var(--glow);
		color: #2a1700;
	}
	.tok.solved {
		border: 1px solid transparent;
		background: #3cc48826;
		color: #7fe0b2;
		cursor: default;
	}
	.translation {
		grid-column: 2;
		color: #b9c2d2;
		font-style: italic;
	}
	.pop {
		background: var(--accent-soft);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
		text-decoration: line-through;
	}
</style>
