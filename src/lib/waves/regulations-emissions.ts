/**
 * Sketches of what an emission designator means on the air: a message lane (voice, bits, tones, Morse) and an
 * "on the air" lane (the carrier changed in the way the first character says). Not to scale: a real carrier has
 * millions of cycles for every cycle of the voice.
 */

const TAU = Math.PI * 2;

/** A short Morse letter (C: dah dit dah dit) as on/off intervals on a 0–1 timeline, 13 units with a margin each side. */
const MORSE_ON: [number, number][] = [
	[1, 4],
	[5, 6],
	[7, 10],
	[11, 12]
].map(([a, b]) => [a / 13, b / 13]);

const BITS = [1, 0, 1, 1, 0, 1];

const morseKey = (t: number) => MORSE_ON.some(([a, b]) => t >= a && t < b);
const bitAt = (t: number) => BITS[Math.min(BITS.length - 1, Math.floor(t * BITS.length))] === 1;

const SYLLABLES: [number, number][] = [
	[0.05, 0.3],
	[0.4, 0.6],
	[0.7, 0.95]
];

/** How loud the voice is: three syllables with silent gaps. */
export function voiceEnv(t: number): number {
	for (const [a, b] of SYLLABLES) if (t > a && t < b) return Math.pow(Math.sin((Math.PI * (t - a)) / (b - a)), 0.6);
	return 0;
}

/** A voice-like analogue signal, −1…1. */
export const voice = (t: number) => voiceEnv(t) * (0.75 * Math.sin(TAU * 14 * t) + 0.25 * Math.sin(TAU * 23 * t + 0.8));

export interface SketchBox {
	x0: number;
	x1: number;
	/** centre line of the message lane and of the on-air lane */
	msgY: number;
	airY: number;
	/** half-height of each lane in pixels */
	amp: number;
	samples?: number;
	/** carrier cycles across the width (default: chosen per type of modulation, scaled to the width) */
	cycles?: number;
	/** use a slow, steady tone as the analogue message instead of a voice (clearer in small pictures) */
	hum?: number;
}

export interface Sketch {
	message: string;
	air: string;
	/** dashed outline showing the strength (amplitude) of the on-air signal, when it changes */
	envelope: string | null;
	/** x positions where the phase jumps */
	flips: number[];
	messageText: string;
	airText: string;
}

const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

/** Draw a three-character designator such as "J3E". Unknown characters fall back to A, 3 and E. */
export function emissionSketch(code: string, box: SketchBox): Sketch {
	const m = 'AJFG'.includes(code[0]) ? code[0] : 'A';
	const nat = '123'.includes(code[1]) ? code[1] : '3';
	const info = 'ABDE'.includes(code[2]) ? code[2] : 'E';
	const morse = info === 'A';
	const n = box.samples ?? 1400;
	// amplitude modes look clearest with a dense carrier (the outline shows); frequency and phase need room to see the spacing
	const N = box.cycles ?? ({ A: 110, J: nat === '3' || nat === '1' ? 110 : 70, F: 90, G: 80 }[m] ?? 80) * ((box.x1 - box.x0) / 560);
	const X = (t: number) => box.x0 + (box.x1 - box.x0) * t;
	const key = (t: number) => (morse ? morseKey(t) : bitAt(t));

	const msg: [number, number][] = [];
	const air: [number, number][] = [];
	const up: [number, number][] = [];
	const down: [number, number][] = [];
	const flips: number[] = [];
	let tonePh = 0;
	let rfPh = 0;
	let lastBit = key(0);
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const dt = 1 / n;
		const k = key(t);
		// the message, −1…1
		let mv: number;
		if (nat === '3') mv = box.hum ? Math.sin(TAU * box.hum * t) : voice(t);
		else if (nat === '1') mv = k ? 1 : -1;
		else {
			tonePh += TAU * (morse ? 12 : k ? 14 : 7) * dt;
			mv = morse && !k ? 0 : Math.sin(tonePh);
		}
		msg.push([X(t), box.msgY - mv * box.amp * 0.9]);

		// what that does to the carrier
		let a = 0.9;
		let f = N;
		let ph = 0;
		if (m === 'A') a = nat === '1' ? (k ? 0.95 : 0) : 0.55 + 0.4 * mv;
		else if (m === 'J') {
			if (nat === '3') a = 0.95 * voiceEnv(t);
			else if (nat === '1' || morse) a = k ? 0.9 : 0;
			else f = N * (k ? 1.3 : 0.7); // a single audio tone, shifted up to radio: steady strength, frequency set by the tone
		} else if (m === 'F') f = N * (1 + 0.4 * (nat === '1' ? (k ? 1 : -1) : mv));
		else if (m === 'G') ph = nat === '1' ? (k ? Math.PI : 0) : 1.6 * mv;
		rfPh += TAU * f * dt;
		air.push([X(t), box.airY - a * box.amp * Math.sin(rfPh + ph)]);
		up.push([X(t), box.airY - a * box.amp]);
		down.push([X(t), box.airY + a * box.amp]);
		if (m === 'G' && nat === '1' && i > 0 && k !== lastBit) flips.push(X(t));
		lastBit = k;
	}

	const changesStrength = m === 'A' || (m === 'J' && !(nat === '2' && !morse));
	const messageText =
		nat === '3'
			? 'an analogue signal, such as a voice'
			: nat === '1'
				? morse
					? 'a Morse key: on, off'
					: 'bits: 1s and 0s'
				: morse
					? 'a tone switched on and off'
					: 'bits turned into two audio tones (a subcarrier)';
	let airText: string;
	if (m === 'A') airText = nat === '1' ? 'the carrier is switched on and off' : 'strength follows the message; the carrier stays on in the gaps';
	else if (m === 'J')
		airText =
			nat === '2' && !morse ? 'one sideband, no carrier: steady strength, the frequency shifts with each tone' : 'one sideband, no carrier: nothing at all is sent in the gaps';
	else if (m === 'F') airText = 'strength stays the same; the cycles squeeze and stretch';
	else airText = nat === '1' ? 'strength and spacing stay the same; the wave jumps by half a cycle at each bit change' : 'strength and spacing stay the same; the wave is nudged early or late';

	return {
		message: path(msg),
		air: path(air),
		envelope: changesStrength ? path(up) + path(down) : null,
		flips,
		messageText,
		airText
	};
}

/**
 * Four small panels: the four ways to put a message on a carrier. Two by two on wide screens; `narrow` stacks them in
 * one column for phones, where the 2×2 version would shrink its labels below a readable size.
 */
export function waysSvg(narrow = false): string {
	const panels = [
		{ code: 'A1A', title: 'Switch it on and off' },
		{ code: 'A3E', title: 'Vary its strength (amplitude)', hum: 3, cycles: 60 },
		{ code: 'F3E', title: 'Vary its frequency', hum: 2, cycles: 34 },
		{ code: 'G1B', title: 'Shift its phase (timing)' }
	];
	const W = 300;
	const H = 130;
	const cols = narrow ? 1 : 2;
	const rows = 4 / cols;
	const width = cols * W + (cols - 1) * 20;
	const parts: string[] = [];
	panels.forEach((p, i) => {
		const ox = (i % cols) * (W + 20);
		const oy = Math.floor(i / cols) * (H + 14);
		const s = emissionSketch(p.code, { x0: ox + 12, x1: ox + W - 12, msgY: oy + 44, airY: oy + 96, amp: 20, samples: 900, hum: p.hum, cycles: p.cycles });
		parts.push(`<rect x="${ox}" y="${oy}" width="${W}" height="${H}" rx="8" fill="var(--surface)" stroke="var(--line)"/>`);
		parts.push(`<text x="${ox + 12}" y="${oy + 17}" font-size="13" font-weight="700" fill="var(--ink)" font-family="var(--font-sans)">${p.title}</text>`);
		parts.push(`<path d="${s.message}" fill="none" stroke="var(--series-2)" stroke-width="1.6"/>`);
		parts.push(`<path d="${s.air}" fill="none" stroke="var(--series)" stroke-width="1.1"/>`);
		for (const x of s.flips) parts.push(`<path d="M${x.toFixed(1)} ${oy + 70}l-4 -6h8z" fill="var(--ink-2)"/>`);
	});
	const legendY = rows * (H + 14) - 8;
	const legend = narrow ? ['orange: the message · blue: the carrier', 'on the air · not to scale'] : ['orange: the message · blue: the carrier on the air · not to scale'];
	legend.forEach((line, i) =>
		parts.push(`<text x="${width / 2}" y="${legendY + 14 + i * 16}" text-anchor="middle" font-size="12" fill="var(--muted)" font-family="var(--font-sans)">${line}</text>`)
	);
	const height = legendY + 6 + legend.length * 16;
	return `<svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${narrow ? 420 : 640}px;display:block" role="img" aria-label="Four ways to put a message on a carrier: switching it on and off, varying its strength, varying its frequency, and shifting its phase">${parts.join('')}</svg>`;
}

/**
 * A frequency strip: AM sends a carrier plus two copies of the voice; SSB sends one copy and no carrier. `narrow` draws
 * a slimmer strip with the titles on their own line, so the labels stay readable on a phone.
 */
export function sidebandSvg(narrow = false): string {
	const W = narrow ? 300 : 600;
	const c = W / 2;
	const reach = narrow ? 130 : 150;
	const rowH = narrow ? 125 : 105;
	const hump = (x0: number, x1: number, base: number, h: number) =>
		`M${x0} ${base}C${x0 + (x1 - x0) * 0.25} ${base - h} ${x0 + (x1 - x0) * 0.75} ${base - h} ${x1} ${base}Z`;
	const font = 'font-family="var(--font-sans)"';
	const row = (y: number, am: boolean) => {
		const base = y + (narrow ? 100 : 70);
		const top = y + (narrow ? 34 : 6);
		const mid = (reach + 12) / 2;
		const out = [
			`<line x1="${narrow ? 10 : 40}" y1="${base}" x2="${W - (narrow ? 10 : 20)}" y2="${base}" stroke="var(--line-strong)" stroke-width="1.5"/>`,
			`<text x="${narrow ? 8 : 20}" y="${y + 18}" font-size="14" font-weight="700" fill="var(--ink)" ${font}>${am ? 'AM (A3E)' : 'SSB (J3E)'}</text>`
		];
		if (am) {
			out.push(`<path d="${hump(c - reach, c - 12, base, 70)}" fill="var(--series-soft)" stroke="var(--series)" stroke-width="2"/>`);
			out.push(`<text x="${c - mid}" y="${base - 22}" text-anchor="middle" font-size="12" fill="var(--ink)" ${font}>lower sideband</text>`);
			out.push(`<line x1="${c}" y1="${base}" x2="${c}" y2="${top}" stroke="var(--series-2)" stroke-width="4"/>`);
			out.push(`<text x="${c + 8}" y="${top + 10}" font-size="12" font-weight="700" fill="var(--ink)" ${font}>carrier</text>`);
		} else {
			out.push(`<line x1="${c}" y1="${base}" x2="${c}" y2="${top}" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 4"/>`);
			out.push(`<text x="${c - 8}" y="${top + 10}" text-anchor="end" font-size="12" fill="var(--muted)" ${font}>carrier removed</text>`);
		}
		out.push(`<path d="${hump(c + 12, c + reach, base, 70)}" fill="var(--series-soft)" stroke="var(--series)" stroke-width="2"/>`);
		out.push(`<text x="${c + mid}" y="${base - 22}" text-anchor="middle" font-size="12" fill="var(--ink)" ${font}>upper sideband</text>`);
		return out.join('');
	};
	const height = 2 * rowH + 5;
	return `<svg viewBox="0 0 ${W} ${height}" width="100%" style="max-width:${W}px;display:block" role="img" aria-label="Frequency picture. AM sends a carrier with a lower and an upper sideband, each a copy of the voice. SSB sends only the upper sideband and no carrier.">${row(0, true)}${row(rowH, false)}<text x="${W - (narrow ? 10 : 20)}" y="${height - 5}" text-anchor="end" font-size="12" fill="var(--muted)" ${font}>frequency →</text></svg>`;
}
