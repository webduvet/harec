<script lang="ts">
	import ModuleIcon from './ModuleIcon.svelte';
	import SMeter from './SMeter.svelte';
	import type { ModuleMeta } from '#lib/content/modules';
	import type { ModuleStatus } from '#lib/server/stats';

	let { meta, status, next = false }: { meta: ModuleMeta; status: ModuleStatus; next?: boolean } = $props();
	const read = $derived(status.blocks ? (status.blocksDone + status.blocksSkipped) / status.blocks : 0);
</script>

<a class="mod {meta.part === 'A' ? 'pa' : 'pb'}" class:soon={!status.ready} class:next href="/learn/{meta.slug}">
	<div class="head">
		<span class="icon"><ModuleIcon name={meta.icon} size={22} /></span>
		<span class="ch mono">Ch {meta.chapters}</span>
		<span class="step" title="Step {meta.step} on the suggested journey">#{meta.step}</span>
	</div>
	<h3>{meta.title}</h3>
	<p class="blurb small">{meta.blurb}</p>
	<div class="foot">
		{#if status.ready}
			<div class="read" title="{Math.round(read * 100)} % of topics studied or skipped">
				<span class="track"><span style:width="{read * 100}%"></span></span>
				<span class="tiny muted">{status.blocksDone + status.blocksSkipped}/{status.blocks} topics</span>
			</div>
			<div class="row" style="--gap: 0.6rem">
				<SMeter mastery={status.mastery} compact />
				{#if status.bestQuiz !== null}<span class="chip {status.bestQuiz >= 0.6 ? 'ok' : 'bad'}">best {Math.round(status.bestQuiz * 100)}%</span>{/if}
			</div>
		{:else}
			<span class="chip">In preparation</span>
		{/if}
		<span class="secs">
			{#each meta.sections as s (s)}<span class="chip {meta.part === 'A' ? 'a' : 'b'}">{s}</span>{/each}
		</span>
	</div>
	{#if next}<span class="next-flag">Next up</span>{/if}
</a>

<style>
	.mod {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 1rem 1.1rem;
		border-radius: var(--radius);
		background: var(--surface);
		border: 1px solid var(--line);
		box-shadow: var(--shadow);
		color: inherit;
		text-decoration: none;
		transition:
			transform 0.15s ease,
			box-shadow 0.15s ease,
			border-color 0.15s;
		--c: var(--part-a);
		--cs: var(--part-a-soft);
	}
	.mod.pb {
		--c: var(--part-b);
		--cs: var(--part-b-soft);
	}
	.mod:hover {
		transform: translateY(-2px);
		box-shadow: var(--shadow-lg);
		border-color: var(--c);
	}
	.mod.soon {
		opacity: 0.62;
		box-shadow: none;
		background: var(--surface-2);
	}
	.mod.next {
		border: 2px solid var(--accent);
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.icon {
		width: 36px;
		height: 36px;
		border-radius: 10px;
		display: grid;
		place-items: center;
		background: var(--cs);
		color: var(--c);
	}
	.ch {
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--c);
	}
	.step {
		margin-left: auto;
		font-size: 0.72rem;
		color: var(--muted);
		font-weight: 700;
	}
	h3 {
		margin: 0.2rem 0 0;
		font-size: 1.05rem;
	}
	.blurb {
		color: var(--ink-2);
		margin: 0;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.foot {
		margin-top: auto;
		padding-top: 0.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}
	.read {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.track {
		flex: 1;
		height: 6px;
		border-radius: 3px;
		background: var(--surface-3);
		overflow: hidden;
	}
	.track span {
		display: block;
		height: 100%;
		background: var(--c);
	}
	.secs {
		display: flex;
		gap: 0.3rem;
	}
	.next-flag {
		position: absolute;
		top: -0.65rem;
		right: 1rem;
		background: var(--accent);
		color: #fff;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		padding: 0.1rem 0.55rem;
		border-radius: 999px;
	}
</style>
