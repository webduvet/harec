<script lang="ts">
	import { enhance } from '$app/forms';
	import { BLUEPRINT, EXAM } from '#lib/content/modules';
	import { SECTIONS } from '#lib/quiz/types';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const partA = SECTIONS.filter((s) => s.startsWith('A'));
	const partB = SECTIONS.filter((s) => s.startsWith('B'));
</script>

<svelte:head><title>Welcome · QRV</title></svelte:head>

<div class="narrow welcome">
	<div class="eyebrow">Before we start · chapters 1–2</div>
	<h1>Welcome to amateur radio</h1>

	<div class="prose">
		<p>
			Amateur (“ham”) radio is a hobby, a science lab and a worldwide club rolled into one. Licensed amateurs build and
			operate their own stations. They talk across town through a hilltop repeater, or across the planet by bouncing signals off
			the ionosphere. Some bounce signals off the Moon, off meteor trails, or through satellites built by other amateurs.
			In an emergency they can also keep messages flowing when other networks fail.
		</p>
		<p>
			To transmit you need a licence, and for that you pass an exam. In Europe it is the <b>HAREC</b>, the Harmonised Amateur Radio
			Examination Certificate defined by CEPT. Because it is harmonised, a HAREC-based licence is recognised in many countries.
			You can operate on holiday abroad without sitting another exam.
		</p>

		<h2>The exam</h2>
		<p>
			The Irish paper this journey follows has <b>60 multiple-choice questions</b> in two sections of 30, and you have
			<b>{EXAM.minutes / 60} hours</b>. You need <b>{EXAM.passPerPart} of 30 (60 %) in each section</b>. A brilliant Part A
			cannot rescue a weak Part B, so the journey alternates between the two. Other countries set different numbers of
			questions, but the syllabus is the same CEPT one.
		</p>
		<div class="blueprint">
			<div>
				<div class="eyebrow" style="color: var(--part-a)">Part A · Technical</div>
				<ul>
					{#each partA as s (s)}<li><span class="mono">{s}</span> {BLUEPRINT[s].title} <span class="n">{BLUEPRINT[s].count}</span></li>{/each}
				</ul>
			</div>
			<div>
				<div class="eyebrow" style="color: var(--part-b)">Part B · Rules & operating</div>
				<ul>
					{#each partB as s (s)}<li><span class="mono">{s}</span> {BLUEPRINT[s].title} <span class="n">{BLUEPRINT[s].count}</span></li>{/each}
				</ul>
			</div>
		</div>

		<h2>How this journey works</h2>
		<ul>
			<li>
				<b>Modules</b> follow the chapters of the IRTS HAREC Study Guide (loosely). Open any one, in any order. The
				suggested path mixes technical and rules topics.
			</li>
			<li>
				<b>Layers.</b> Each topic shows a one-line gist first. Open it for the core explanation, then use
				<i>Dig deeper</i> and <i>Rabbit hole</i> if you are curious. Already know it? Hit <i>skip</i>.
			</li>
			<li><b>Interactive gadgets</b> come with small challenges. Beat them for XP.</li>
			<li>
				<b>Chapter quizzes</b> change every time. They mix in questions from modules you studied earlier. Calculation questions
				use new numbers on every attempt.
			</li>
			<li>
				<b>Missed questions come back</b> in the Review tab (spaced repetition) until they stick.
			</li>
			<li>
				The <b>S-meter</b> on each module and section shows your mastery, from S1 (barely audible) to S9+20 (armchair copy). The
				<b>Logbook</b> records your milestones and your own notes.
			</li>
		</ul>
	</div>

	<form method="POST" class="card setup" use:enhance>
		<h2>Open your logbook</h2>
		<div class="fields">
			<label>
				Your name or nickname
				<input name="nickname" required maxlength="40" value={form?.nickname ?? data.user.nickname ?? ''} placeholder="e.g. Andy" />
			</label>
			<label>
				Dream call sign <span class="muted small">(optional, just for fun)</span>
				<input name="callsign" maxlength="12" value={form?.callsign ?? data.user.callsign ?? ''} placeholder="e.g. EI9XYZ" class="mono" />
			</label>
		</div>
		{#if form?.error}<p class="error">{form.error}</p>{/if}
		<p class="small muted">
			Progress is stored on this server against an anonymous profile in your browser. Accounts (Google sign-in) will come later.
		</p>
		<button class="btn primary">Let’s go: QRV!</button>
	</form>
</div>

<style>
	.welcome {
		padding-top: 2rem;
	}
	.blueprint {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 1rem 1.25rem;
		margin-bottom: 1.5rem;
	}
	.blueprint ul {
		list-style: none;
		padding: 0;
		margin: 0.4rem 0 0;
		font-size: 0.92rem;
	}
	.blueprint li {
		display: flex;
		gap: 0.5rem;
		padding: 0.15rem 0;
		border-bottom: 1px dotted var(--line);
	}
	.blueprint .mono {
		width: 2.4rem;
		color: var(--muted);
	}
	.n {
		margin-left: auto;
		font-weight: 700;
	}
	.setup {
		margin-top: 2rem;
		padding: 1.5rem;
	}
	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}
	.fields label {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.error {
		color: var(--bad);
	}
	@media (max-width: 640px) {
		.blueprint,
		.fields {
			grid-template-columns: 1fr;
		}
	}
</style>
