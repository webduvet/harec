<script lang="ts">
	import ModuleCard from '#lib/components/ModuleCard.svelte';
	import SMeter from '#lib/components/SMeter.svelte';
	import { MODULES, MODULE_BY_SLUG, EXAM } from '#lib/content/modules';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const o = $derived(data.overview);
	const statusOf = (slug: string) => o.modules.find((m) => m.slug === slug)!;
	const partA = MODULES.filter((m) => m.part === 'A');
	const partB = MODULES.filter((m) => m.part === 'B');
	const nextSlug = $derived(o.continue?.slug);
	const cont = $derived(o.continue ? MODULE_BY_SLUG.get(o.continue.slug) : null);
	const hour = new Date().getHours();
	const greeting = hour < 5 ? 'Burning the midnight oil' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
	const name = $derived(data.user.callsign || data.user.nickname);
	const r = $derived(o.readiness);
	const meaningful = $derived(r.coverage >= 0.25);
</script>

<svelte:head><title>Your journey · QRV</title></svelte:head>

<div class="container">
	{#if !data.user.onboarded}
		<section class="hero panel-night">
			<div class="hero-text">
				<div class="eyebrow" style="color: var(--glow)">CEPT HAREC amateur radio licence</div>
				<h1>Get on the air, one QSO at a time.</h1>
				<p>
					An interactive study journey for the HAREC exam. Bite-sized lessons you can skim or dig into.
					Hands-on radio gadgets to play with. Quizzes that change every time. A logbook that remembers how far you've come.
				</p>
				<div class="row">
					<a class="btn primary" href="/welcome">Start the journey</a>
					<a class="btn ghost" style="color: var(--night-ink)" href="#journey">Just browse the modules</a>
				</div>
			</div>
			<div class="dial" aria-hidden="true">
				<div class="scale">
					{#each Array.from({ length: 41 }, (_, i) => i) as i (i)}
						<span class="tick" class:major={i % 5 === 0}></span>
					{/each}
				</div>
				<div class="needle"></div>
				<div class="bands mono"><span>160</span><span>80</span><span>40</span><span>20</span><span>15</span><span>10</span></div>
			</div>
		</section>
	{:else}
		<section class="welcome">
			<h1>{greeting}{name ? `, ${name}` : ''}.</h1>
			<p class="muted">Here is your station log at a glance.</p>
		</section>
	{/if}

	<section class="tiles">
		<div class="tile card">
			<div class="eyebrow">Rank</div>
			<div class="big">{o.rank.title}</div>
			<div class="xpbar"><span style:width="{o.rank.progress * 100}%"></span></div>
			<div class="small muted">{o.xp} XP{o.rank.next ? ` · ${o.rank.toNext} to ${o.rank.next}` : ''}</div>
		</div>
		<div class="tile card">
			<div class="eyebrow">Daily sked</div>
			<div class="big">{o.streak} <span class="unit">day{o.streak === 1 ? '' : 's'}</span></div>
			<div class="small muted">{o.streak ? 'Study streak: keep it going!' : 'Study today to start a streak.'}</div>
		</div>
		<a class="tile card link" href="/review">
			<div class="eyebrow">Due for review</div>
			<div class="big">{o.due} <span class="unit">question{o.due === 1 ? '' : 's'}</span></div>
			<div class="small muted">{o.due ? 'Spaced repetition: a short round keeps it fresh →' : 'Nothing due. Missed questions come back here.'}</div>
		</a>
		<a class="tile card link" href="/progress">
			<div class="eyebrow">Exam readiness</div>
			{#if meaningful}
				<div class="big">{Math.round(r.passChance * 100)}<span class="unit">% pass chance</span></div>
				<div class="small muted">Expected A {r.A.expected.toFixed(0)}/30 · B {r.B.expected.toFixed(0)}/30 (need {EXAM.passPerPart} in each)</div>
			{:else}
				<div class="big">–</div>
				<div class="small muted">Answer questions from more exam sections to unlock an estimate ({Math.round(r.coverage * 100)} % covered).</div>
			{/if}
		</a>
	</section>

	{#if cont}
		<section class="continue card">
			<div>
				<div class="eyebrow">{o.continue?.block ? 'Continue where you left off' : 'Next on your journey'}</div>
				<h2>{cont.title}</h2>
				<p class="muted">
					{#if o.continue?.block}Next topic: <b>{o.continue.block.title}</b>{:else}All topics studied. Time for the chapter quiz!{/if}
				</p>
			</div>
			<a
				class="btn primary"
				href={o.continue?.block ? `/learn/${cont.slug}#${o.continue.block.id}` : `/learn/${cont.slug}/quiz`}
			>
				{o.continue?.block ? 'Continue' : 'Take the quiz'} →
			</a>
		</section>
	{/if}

	{#if o.weakSections.length}
		<section class="weak card">
			<div class="eyebrow">Weak signals: work on these</div>
			<div class="weak-list">
				{#each o.weakSections as w (w.section)}
					<div class="weak-item">
						<span class="chip {w.section.startsWith('A') ? 'a' : 'b'}">{w.section}</span>
						<span>{w.title}</span>
						<SMeter mastery={w.mastery} compact />
					</div>
				{/each}
			</div>
			<a class="btn small" href="/review">Practise weak spots</a>
		</section>
	{/if}

	<section id="journey" class="journey">
		<div class="spread">
			<h2>The journey</h2>
			<p class="small muted">
				Go in any order. The <b>#</b> numbers suggest a path that alternates technical and rules topics, like a classroom course.
			</p>
		</div>
		<div class="lanes">
			<div class="lane">
				<div class="lane-head a">
					<span class="eyebrow">Part A · Technical</span>
					<span class="small muted">30 exam questions · need 18</span>
				</div>
				<div class="grid" style="--min: 250px">
					{#each partA as m (m.slug)}
						<ModuleCard meta={m} status={statusOf(m.slug)} next={m.slug === nextSlug} />
					{/each}
				</div>
			</div>
			<div class="lane">
				<div class="lane-head b">
					<span class="eyebrow">Part B · Rules, procedures & operating</span>
					<span class="small muted">30 exam questions · need 18</span>
				</div>
				<div class="grid" style="--min: 250px">
					{#each partB as m (m.slug)}
						<ModuleCard meta={m} status={statusOf(m.slug)} next={m.slug === nextSlug} />
					{/each}
				</div>
			</div>
		</div>
	</section>
</div>

<style>
	.hero {
		margin-top: 1.75rem;
		display: grid;
		grid-template-columns: 1.4fr 1fr;
		gap: 2rem;
		align-items: center;
		padding: 2.5rem;
	}
	.hero h1 {
		color: #fff;
		margin: 0.4rem 0 0.8rem;
	}
	.hero p {
		color: #c9cfdb;
		font-size: 1.08rem;
		max-width: 40rem;
	}
	.dial {
		position: relative;
		height: 150px;
		border-radius: 12px;
		background: linear-gradient(180deg, #2a2111, #1a150c);
		border: 1px solid #ffb54733;
		box-shadow:
			inset 0 0 40px #ffb5471f,
			0 0 40px #ffb54714;
		overflow: hidden;
	}
	.scale {
		position: absolute;
		inset: 24px 16px auto;
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		height: 40px;
	}
	.tick {
		width: 1px;
		height: 12px;
		background: #ffb54788;
	}
	.tick.major {
		height: 24px;
		background: var(--glow);
	}
	.bands {
		position: absolute;
		inset: 74px 16px auto;
		display: flex;
		justify-content: space-between;
		color: var(--glow);
		font-size: 0.8rem;
		text-shadow: 0 0 8px #ffb547aa;
	}
	.needle {
		position: absolute;
		top: 10px;
		bottom: 10px;
		width: 2px;
		background: #ff5a3c;
		box-shadow: 0 0 10px #ff5a3c;
		animation: tune 9s ease-in-out infinite alternate;
	}
	@keyframes tune {
		0% {
			left: 12%;
		}
		35% {
			left: 47%;
		}
		60% {
			left: 41%;
		}
		100% {
			left: 82%;
		}
	}
	.welcome {
		margin: 2rem 0 1rem;
	}
	.welcome h1 {
		margin-bottom: 0.2rem;
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1rem;
		margin: 1.5rem 0 1rem;
	}
	.tile {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 1rem 1.1rem;
	}
	.tile.link {
		color: inherit;
		text-decoration: none;
	}
	.tile.link:hover {
		border-color: var(--accent);
	}
	.big {
		font-family: var(--font-serif);
		font-weight: 700;
		font-size: 1.6rem;
		line-height: 1.2;
	}
	.unit {
		font-family: var(--font-sans);
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--muted);
	}
	.xpbar {
		height: 6px;
		background: var(--surface-3);
		border-radius: 3px;
		overflow: hidden;
		margin: 0.2rem 0;
	}
	.xpbar span {
		display: block;
		height: 100%;
		background: var(--accent);
	}
	.continue {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		border-left: 5px solid var(--accent);
		margin-bottom: 1rem;
	}
	.continue h2 {
		margin: 0.2rem 0;
	}
	.continue p {
		margin: 0;
	}
	.weak {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}
	.weak-list {
		display: flex;
		gap: 1.25rem;
		flex-wrap: wrap;
		flex: 1;
	}
	.weak-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.journey {
		margin-top: 2.5rem;
	}
	.lanes {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		margin-top: 0.5rem;
	}
	.lane-head {
		display: flex;
		align-items: baseline;
		gap: 1rem;
		padding-bottom: 0.5rem;
		margin-bottom: 1rem;
		border-bottom: 2px solid var(--part-a);
	}
	.lane-head.a .eyebrow {
		color: var(--part-a);
	}
	.lane-head.b {
		border-bottom-color: var(--part-b);
	}
	.lane-head.b .eyebrow {
		color: var(--part-b);
	}
	@media (max-width: 960px) {
		.tiles {
			grid-template-columns: repeat(2, 1fr);
		}
		.hero {
			grid-template-columns: 1fr;
			padding: 1.75rem;
		}
	}
	@media (max-width: 520px) {
		.tiles {
			grid-template-columns: 1fr;
		}
	}
</style>
