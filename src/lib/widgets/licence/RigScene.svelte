<script lang="ts">
	import type { SceneKind } from '#lib/content/data/licence-ie';

	/** A small flat drawing of where the operator is. Shapes only; the story text carries the facts. */
	let { kind, label }: { kind: SceneKind; label: string } = $props();
</script>

<svg viewBox="0 0 280 150" role="img" aria-label={label}>
	<rect x="0" y="0" width="280" height="150" class="sky" />
	{#if kind === 'car' || kind === 'quay'}
		{#if kind === 'quay'}
			<!-- harbour: water, quay wall, crane, moored boat -->
			<rect x="0" y="112" width="280" height="38" class="water" />
			<path d="M0 112 H180 V150 H0 Z" class="quay" />
			<line x1="0" y1="112" x2="180" y2="112" class="edge" />
			<g class="crane">
				<line x1="220" y1="112" x2="220" y2="30" />
				<line x1="200" y1="34" x2="268" y2="34" />
				<line x1="220" y1="50" x2="246" y2="34" />
				<line x1="262" y1="34" x2="262" y2="60" class="thin" />
			</g>
			<path d="M196 116 h64 l-8 14 h-50 z" class="hull2" />
			<rect x="214" y="104" width="22" height="12" class="cabin" />
			<text x="250" y="146" class="lbl" text-anchor="middle">harbour</text>
		{:else}
			<rect x="0" y="118" width="280" height="32" class="road" />
			<line x1="0" y1="134" x2="280" y2="134" class="lane" />
		{/if}
		<!-- car with a whip antenna -->
		<g transform={kind === 'quay' ? 'translate(-30,-6)' : 'translate(0,0)'}>
			<path d="M70 112 v-18 q0 -6 6 -6 h22 l14 -16 h46 l16 16 h20 q8 0 8 8 v16 z" class="car" />
			<path d="M116 86 l10 -12 h30 l12 12 z" class="win" />
			<circle cx="96" cy="114" r="9" class="wheel" />
			<circle cx="176" cy="114" r="9" class="wheel" />
			<line x1="150" y1="72" x2="150" y2="22" class="whip" />
			<circle cx="150" cy="21" r="2.5" class="tip" />
			<text x="156" y="30" class="lbl">antenna</text>
		</g>
	{:else if kind === 'hill'}
		<path d="M0 150 L0 120 Q70 60 140 52 Q210 60 280 118 L280 150 Z" class="land" />
		<!-- cairn -->
		<path d="M168 56 l8 -14 l8 14 z" class="cairn" />
		<!-- walker with a handheld -->
		<g class="person">
			<circle cx="134" cy="22" r="6" />
			<line x1="134" y1="28" x2="134" y2="44" />
			<line x1="134" y1="44" x2="128" y2="54" />
			<line x1="134" y1="44" x2="140" y2="54" />
			<line x1="134" y1="33" x2="124" y2="38" />
			<line x1="134" y1="33" x2="143" y2="27" />
		</g>
		<rect x="142" y="18" width="5" height="10" rx="1" class="radio" />
		<line x1="145" y1="18" x2="145" y2="8" class="whip" />
		<text x="154" y="14" class="lbl">5 W handheld</text>
		<text x="20" y="140" class="lbl">no vehicle</text>
	{:else if kind === 'house'}
		<rect x="0" y="128" width="280" height="22" class="land" />
		<path d="M70 128 V70 L140 30 L210 70 V128 Z" class="wall" />
		<path d="M60 74 L140 26 L220 74" class="roof" />
		<rect x="88" y="84" width="40" height="30" class="win" />
		<rect x="152" y="92" width="26" height="36" class="door" />
		<!-- the radio, seen through the window -->
		<rect x="96" y="100" width="24" height="10" rx="1.5" class="radio" />
		<line x1="196" y1="40" x2="196" y2="10" class="whip" />
		<line x1="196" y1="12" x2="250" y2="20" class="wire" />
		<text x="140" y="146" class="lbl" text-anchor="middle">a friend’s house, not your station address</text>
	{:else}
		<!-- on the water -->
		{#if kind === 'barge'}
			<rect x="0" y="96" width="280" height="54" class="land" />
			<rect x="0" y="106" width="280" height="32" class="water" />
			<line x1="0" y1="106" x2="280" y2="106" class="edge" />
			<line x1="0" y1="138" x2="280" y2="138" class="edge" />
			<path d="M40 120 h190 l-10 14 h-174 z" class="hull2" />
			<rect x="60" y="104" width="150" height="16" rx="2" class="cabin" />
			{#each [76, 100, 124, 148, 172] as x (x)}<rect x={x} y="108" width="12" height="7" class="win" />{/each}
			<line x1="200" y1="104" x2="200" y2="70" class="whip" />
			<text x="140" y="150" class="lbl" text-anchor="middle">canal</text>
		{:else if kind === 'ferry'}
			<rect x="0" y="104" width="280" height="46" class="water" />
			<path d="M24 92 h228 l-18 30 h-196 z" class="hull" />
			<rect x="56" y="62" width="160" height="30" class="cabin" />
			<rect x="90" y="44" width="96" height="18" class="cabin" />
			<path d="M196 44 l4 -18 h18 l-2 18 z" class="funnel" />
			{#each [66, 88, 110, 132, 154, 176, 198] as x (x)}<rect x={x} y="70" width="12" height="8" class="win" />{/each}
			<line x1="100" y1="44" x2="100" y2="20" class="whip" />
			<text x="104" y="22" class="lbl">your antenna</text>
			<text x="140" y="144" class="lbl" text-anchor="middle">sea</text>
		{:else}
			<!-- lake or harbour water -->
			<rect x="0" y="100" width="280" height="50" class="water" />
			{#if kind === 'harbour-boat'}
				<path d="M0 100 H70 V150 H0 Z" class="quay" />
				<line x1="0" y1="100" x2="70" y2="100" class="edge" />
				<rect x="56" y="92" width="8" height="8" class="bollard" />
				<path d="M60 94 Q90 110 112 104" class="rope" />
				<path d="M100 102 h140 l-14 22 h-116 z" class="hull" />
				<rect x="138" y="80" width="56" height="22" rx="3" class="cabin" />
				<rect x="146" y="86" width="16" height="8" class="win" />
				<rect x="168" y="86" width="16" height="8" class="win" />
				<line x1="186" y1="80" x2="186" y2="46" class="whip" />
				<text x="34" y="144" class="lbl" text-anchor="middle">harbour</text>
			{:else}
				<!-- far shore with trees -->
				<rect x="0" y="86" width="280" height="14" class="land" />
				{#each [20, 44, 210, 236, 258] as x (x)}<circle cx={x} cy="82" r="9" class="tree" />{/each}
				{#if kind === 'yacht'}
					<path d="M84 114 h112 l-14 18 h-84 z" class="hull" />
					<line x1="140" y1="114" x2="140" y2="20" class="mast" />
					<path d="M143 24 L143 110 L196 110 Z" class="sail" />
					<path d="M137 30 L137 110 L96 110 Z" class="sail" />
					<text x="140" y="146" class="lbl" text-anchor="middle">lake</text>
				{:else}
					<!-- fishing boat: its own marine radio sits in the cabin, and crackles whenever you transmit -->
					<path d="M70 116 h120 l-12 18 h-96 z" class="hull2" />
					<rect x="86" y="92" width="52" height="24" rx="2" class="cabin" />
					<rect x="90" y="97" width="26" height="14" class="win" />
					<rect x="93" y="100" width="20" height="8" rx="1" class="radio" />
					<rect x="95" y="102" width="9" height="4" class="mdisp" />
					<line x1="132" y1="92" x2="132" y2="52" class="whip" />
					<text x="137" y="58" class="lbl">your antenna</text>
					<line x1="160" y1="116" x2="196" y2="64" class="rod" />
					<line x1="196" y1="64" x2="206" y2="120" class="thin" />
					<path d="M88 104 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 l-4 4" class="crackle" />
					<text x="6" y="118" class="lbl warnlbl">marine radio:</text>
					<text x="6" y="130" class="lbl warnlbl">“kzzzt!”</text>
					<text x="140" y="146" class="lbl" text-anchor="middle">lake</text>
				{/if}
			{/if}
		{/if}
	{/if}
</svg>

<style>
	svg {
		width: 100%;
		display: block;
		border-radius: var(--radius-sm);
	}
	.sky {
		fill: var(--surface-2);
	}
	.land {
		fill: var(--surface-3);
	}
	.water {
		fill: var(--info-soft);
	}
	.road {
		fill: var(--line-strong);
	}
	.lane {
		stroke: var(--surface);
		stroke-width: 2;
		stroke-dasharray: 14 10;
	}
	.quay {
		fill: var(--surface-3);
	}
	.edge {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.car {
		fill: var(--series);
	}
	.win {
		fill: var(--series-soft);
		stroke: var(--ink-2);
		stroke-width: 0.8;
	}
	.wheel {
		fill: var(--ink);
		stroke: var(--surface-2);
		stroke-width: 3;
	}
	.whip {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.tip {
		fill: var(--ink);
	}
	.wire,
	.thin {
		stroke: var(--ink-2);
		stroke-width: 1;
		fill: none;
	}
	.crane line {
		stroke: var(--series-2);
		stroke-width: 4;
	}
	.crane line.thin {
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.hull {
		fill: var(--series);
	}
	.hull2 {
		fill: var(--series-2);
	}
	.cabin {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.funnel {
		fill: var(--series-2);
	}
	.mast {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.sail {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.tree {
		fill: var(--series-3);
		opacity: 0.75;
	}
	.cairn {
		fill: var(--ink-2);
	}
	.person line,
	.person circle {
		stroke: var(--ink);
		stroke-width: 2.5;
		fill: var(--surface-2);
		stroke-linecap: round;
	}
	.radio {
		fill: var(--ink);
	}
	.mdisp {
		fill: var(--glow);
	}
	.wall {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.roof {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 6;
		stroke-linejoin: round;
	}
	.door {
		fill: var(--series-soft);
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.bollard {
		fill: var(--ink-2);
	}
	.rope {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.rod {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.crackle {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2;
	}
	.lbl {
		font: 600 9.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.warnlbl {
		fill: var(--bad);
	}
</style>
