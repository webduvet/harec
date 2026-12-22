<script lang="ts">
	import type { IconName } from '#lib/content/modules';
	let { name, size = 24 }: { name: IconName; size?: number } = $props();

	const PATHS: Record<IconName, string> = {
		bolt: 'M13 2 4.5 13.5H11L10 22l8.5-11.5H12z',
		resistor: 'M2 12h4l1.5-4 3 8 3-8 3 8 1.5-4H22',
		sine: 'M2 12c2.2-7 4.8-7 7 0s4.8 7 7 0 2.8-4 6-3.5M2 12h20',
		chip: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
		wave: 'M12 13v8M9.2 10.2a4 4 0 0 1 5.6 0M6.3 7.3a8 8 0 0 1 11.4 0M3.5 4.5a12 12 0 0 1 17 0',
		coil: 'M2 14h3c0-5 4-5 4 0s4 5 4 0 4-5 4 0h5M7 18h10',
		db: 'M4 6v12h3a4 4 0 0 0 4-4v-4a4 4 0 0 0-4-4zM14 6v12h3.5a2.5 2.5 0 0 0 0-5H14h3a2.5 2.5 0 0 0 0-5z',
		transistor: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h6M9 7v10M9 10l6-4v-3M9 14l6 4v3',
		mod: 'M2 12h1c1-6 2-6 3 0s2 6 3 0 2-8 3 0 2 8 3 0 2-6 3 0 2 6 3 0h1',
		tx: 'M12 9v13M8 22l4-13 4 13M9 17h6M7.8 5.2a6 6 0 0 0 0 7.6M16.2 5.2a6 6 0 0 1 0 7.6M5 2.5a10 10 0 0 0 0 13M19 2.5a10 10 0 0 1 0 13',
		rx: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM20 15a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z',
		coax: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
		antenna: 'M12 22V8M3 8h18M5 4v8M9 5v6M15 5v6M19 6v4',
		globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c3 3 4 6.5 4 10s-1 7-4 10M12 2c-3 3-4 6.5-4 10s1 7 4 10',
		meter: 'M3 16a9 9 0 0 1 18 0M12 16l5-6M3 20h18M6.5 10.5l1 1M12 7v1.5M17.5 10.5l-1 1',
		shield: 'M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5zM9 12l2 2 4-4',
		safety: 'M12 3 2 21h20zM12.5 9 10 14h3.5L11 18',
		law: 'M12 3v18M7 21h10M4 7h16M4 7l-2.5 6a3 3 0 0 0 5 0zM20 7l-2.5 6a3 3 0 0 0 5 0z',
		licence: 'M3 5h18v14H3zM7 10a2 2 0 1 0 0 .1M5.5 15c.5-1.5 2.5-1.5 3 0M12 9h6M12 12h6M12 15h4',
		abc: 'M3 18l4-12 4 12M4.5 14h5M14 6h4a3 3 0 0 1 0 6h-4zM14 12h4.5a3 3 0 0 1 0 6H14z',
		band: 'M3 20V14M7 20V9M11 20V12M15 20V5M19 20V10M2 20h20',
		q: 'M12 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM14 15l5 6',
		sos: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM5 5l3.8 3.8M19 5l-3.8 3.8M5 19l3.8-3.8M19 19l-3.8-3.8',
		chat: 'M3 5h12v8H8l-3 3v-3H3zM15 9h6v8h-2v3l-3-3h-5v-4'
	};
</script>

<svg
	viewBox="0 0 24 24"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path d={PATHS[name]} />
</svg>
