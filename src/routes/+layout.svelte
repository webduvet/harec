<script lang="ts">
	import '../app.css';
	import 'katex/dist/katex.min.css';
	import favicon from '#lib/assets/favicon.svg';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { student } from '#lib/state.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	// sync from the server only when the server value changes; client-side gains update `student` directly
	$effect.pre(() => {
		const xp = data.xp;
		untrack(() => student.setXp(xp));
	});

	const nav = [
		{ href: '/', label: 'Journey' },
		{ href: '/review', label: 'Review' },
		{ href: '/exam', label: 'Mock exam' },
		{ href: '/progress', label: 'Progress' },
		{ href: '/journal', label: 'Logbook' }
	];
	const isActive = (href: string) =>
		href === '/' ? page.url.pathname === '/' || page.url.pathname.startsWith('/learn') : page.url.pathname.startsWith(href);
	let menuOpen = $state(false);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>QRV · HAREC study journey</title>
	<meta name="description" content="An interactive, gamified study journey for the CEPT HAREC amateur radio licence exam." />
</svelte:head>

<header class="top">
	<div class="container bar">
		<a class="brand" href="/" aria-label="QRV home">
			<span class="logo mono">QRV</span>
			<span class="brand-text">
				<span class="brand-title">HAREC study journey</span>
				<span class="brand-sub">QRV = “I am ready”</span>
			</span>
		</a>
		<button class="menu btn ghost small" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>Menu</button>
		<nav class:open={menuOpen}>
			{#each nav as item (item.href)}
				<a href={item.href} class:active={isActive(item.href)} onclick={() => (menuOpen = false)}>
					{item.label}
					{#if item.href === '/review' && data.due > 0}<span class="due" title="Questions due for review">{data.due}</span>{/if}
				</a>
			{/each}
		</nav>
		<a class="xp" href="/progress" title="{student.xp} XP: {student.rank.title}{student.rank.next ? `, ${student.rank.toNext} XP to ${student.rank.next}` : ''}">
			<span class="rank">{student.rank.short}</span>
			<span class="xp-num mono">{student.xp} XP</span>
			<span class="xp-bar"><span style:width="{Math.round(student.rank.progress * 100)}%"></span></span>
		</a>
	</div>
</header>

<main>
	{@render children()}
</main>

<footer class="foot">
	<div class="container spread small muted">
		<span>
			Topics follow the CEPT HAREC syllabus and the chapter order of the
			<a href="https://www.irts.ie/guide" rel="noopener" target="_blank">IRTS HAREC Study Guide</a>. All explanations and
			questions here are original. Read the guide for full detail.
		</span>
		<span class="mono">73 de QRV</span>
	</div>
</footer>

<div class="toasts" aria-live="polite">
	{#each student.toasts as t (t.id)}
		<div class="toast {t.kind}">{t.text}</div>
	{/each}
</div>

<style>
	.top {
		position: sticky;
		top: 0;
		z-index: 50;
		background: color-mix(in srgb, var(--night) 94%, transparent);
		backdrop-filter: blur(8px);
		color: var(--night-ink);
		border-bottom: 1px solid #ffffff14;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		height: 64px;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		color: inherit;
		text-decoration: none;
	}
	.logo {
		font-weight: 800;
		font-size: 0.95rem;
		letter-spacing: 0.08em;
		padding: 0.3rem 0.5rem;
		border-radius: 7px;
		background: var(--glow);
		color: #2a1700;
		box-shadow: 0 0 18px #ffb54766;
	}
	.brand-text {
		display: flex;
		flex-direction: column;
		line-height: 1.15;
	}
	.brand-title {
		font-weight: 700;
		font-size: 0.95rem;
	}
	.brand-sub {
		font-size: 0.72rem;
		color: #9aa3b5;
	}
	nav {
		display: flex;
		gap: 0.25rem;
		margin-left: auto;
	}
	nav a {
		color: #c9cfdb;
		text-decoration: none;
		font-weight: 600;
		font-size: 0.92rem;
		padding: 0.4rem 0.75rem;
		border-radius: 999px;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	nav a:hover {
		background: #ffffff12;
		color: #fff;
	}
	nav a.active {
		background: #ffffff1c;
		color: #fff;
	}
	.due {
		background: var(--glow);
		color: #2a1700;
		font-size: 0.7rem;
		font-weight: 800;
		border-radius: 999px;
		padding: 0 0.4rem;
		line-height: 1.4;
	}
	.xp {
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 0.5rem;
		align-items: center;
		text-decoration: none;
		color: inherit;
		padding: 0.3rem 0.7rem;
		border: 1px solid #ffffff22;
		border-radius: 12px;
	}
	.rank {
		font-weight: 700;
		font-size: 0.8rem;
		color: var(--glow);
	}
	.xp-num {
		font-size: 0.78rem;
		color: #c9cfdb;
	}
	.xp-bar {
		grid-column: 1 / -1;
		height: 3px;
		background: #ffffff1f;
		border-radius: 2px;
		margin-top: 4px;
		overflow: hidden;
	}
	.xp-bar span {
		display: block;
		height: 100%;
		background: var(--glow);
		transition: width 0.4s ease;
	}
	.menu {
		display: none;
		color: #c9cfdb;
	}
	main {
		min-height: calc(100vh - 64px - 80px);
		padding-bottom: 4rem;
	}
	.foot {
		border-top: 1px solid var(--line);
		padding: 1.5rem 0;
	}
	.toasts {
		position: fixed;
		right: 1.25rem;
		bottom: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		z-index: 100;
		pointer-events: none;
	}
	.toast {
		background: var(--night);
		color: var(--night-ink);
		padding: 0.55rem 1rem;
		border-radius: 999px;
		font-weight: 700;
		font-size: 0.9rem;
		box-shadow: var(--shadow-lg);
		animation: pop 0.3s ease;
	}
	.toast.xp {
		color: var(--glow);
	}
	.toast.rank {
		background: var(--glow);
		color: #2a1700;
	}
	@keyframes pop {
		from {
			transform: translateY(8px) scale(0.96);
			opacity: 0;
		}
	}
	@media (max-width: 860px) {
		.menu {
			display: inline-flex;
			margin-left: auto;
		}
		.brand-sub {
			display: none;
		}
		nav {
			display: none;
			position: absolute;
			top: 64px;
			left: 0;
			right: 0;
			flex-direction: column;
			background: var(--night);
			padding: 0.75rem 1rem 1rem;
			border-bottom: 1px solid #ffffff14;
		}
		nav.open {
			display: flex;
		}
		.xp-num {
			display: none;
		}
	}
</style>
