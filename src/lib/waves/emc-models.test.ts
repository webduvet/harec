import { describe, it, expect } from 'vitest';
import {
	siteReadings,
	cmLevels,
	cmSolved,
	cmApplies,
	CM_QUIET,
	signalWidth,
	reaches,
	NEIGHBOURS,
	RISES,
	spurs,
	TX_FREQS,
	type Antenna,
	type SpotId,
	type Heading,
	type CmFix,
	type CmSetup
} from './emc-models';

const ANTS: Antenna[] = ['dipole', 'loop', 'yagi'];
const SPOTS: SpotId[] = ['A', 'B', 'C'];
const POWERS = [10, 25, 100, 400];
const HEADINGS: Heading[] = ['neighbours', 'away'];
const allFine = (a: Antenna, s: SpotId, p: number, h: Heading) => siteReadings(a, s, p, h).every((r) => r.ok);

describe('station planner', () => {
	it('starts with the security light glitching (dipole, middle of the garden, 100 W)', () => {
		const r = siteReadings('dipole', 'B', 100, 'away');
		expect(r.find((d) => d.id === 'pir')!.ok).toBe(false);
		expect(r.filter((d) => !d.ok)).toHaveLength(1);
	});

	it('mission 1 has one answer: the dipole at 100 W only works at the far end', () => {
		expect(SPOTS.filter((s) => allFine('dipole', s, 100, 'away'))).toEqual(['C']);
	});

	it('mission 2 has one answer: 400 W on the beam only works at the far end, aimed away', () => {
		const ok = SPOTS.flatMap((s) => HEADINGS.filter((h) => allFine('yagi', s, 400, h)).map((h) => `${s}/${h}`));
		expect(ok).toEqual(['C/away']);
	});

	it('mission 3: the small loop beside the shack puts the PC in its near field even at 10 W', () => {
		const pc = siteReadings('loop', 'A', 10, 'away').find((d) => d.id === 'pc')!;
		expect(pc.near).toBe(true);
		expect(pc.ok).toBe(false);
	});

	it('halves the field when the distance doubles, and doubles it for four times the power', () => {
		const a = siteReadings('loop', 'C', 100, 'away').find((d) => d.id === 'tv')!;
		const b = siteReadings('loop', 'C', 400, 'away').find((d) => d.id === 'tv')!;
		expect(b.field / a.field).toBeCloseTo(2, 6);
	});

	it('the new CE-marked TV copes wherever a sensible station is', () => {
		for (const a of ANTS) for (const p of POWERS) expect(siteReadings(a, 'C', p, 'away').find((d) => d.id === 'tv')!.ok).toBe(true);
	});
});

describe('common-mode lab', () => {
	const FIXES: CmFix[] = ['balun', 'choke', 'braid', 'rfEarth', 'reroute', 'ferrites'];
	const combos = (setup: CmSetup) => {
		const out: CmFix[][] = [];
		for (let m = 0; m < 1 << FIXES.length; m++) out.push(FIXES.filter((_, i) => m & (1 << i)));
		return out.filter((c) => c.every((f) => cmApplies(f, setup)));
	};
	const solve = (setup: CmSetup, fixes: CmFix[]) => cmSolved(cmLevels(setup, Object.fromEntries(fixes.map((f) => [f, true]))));

	it('starts badly: PC freezing, speakers buzzing, the microphone bites', () => {
		const s = cmLevels('dipole', {});
		expect([s.pc, s.speakers, s.mic]).toEqual([false, false, false]);
	});

	it('each setup is solved only by fixing the cause at the antenna end', () => {
		for (const [setup, key] of [['dipole', 'balun'], ['efhw', 'rfEarth'], ['ladder', 'reroute']] as const) {
			const winners = combos(setup).filter((c) => solve(setup, c));
			expect(winners.length, setup).toBeGreaterThan(0);
			for (const c of winners) expect(c, setup).toContain(key);
		}
	});

	it('the antenna-end cure on its own is enough: both meters drop below the quiet mark', () => {
		for (const [setup, key] of [['dipole', 'balun'], ['efhw', 'rfEarth'], ['ladder', 'reroute']] as const) {
			const s = cmLevels(setup, { [key]: true });
			expect(s.out, setup).toBeLessThan(CM_QUIET);
			expect(s.in, setup).toBeLessThan(CM_QUIET);
			expect(cmSolved(s), setup).toBe(true);
		}
	});

	it('a choke at the house entry quiets the shack but leaves the feeder radiating', () => {
		const s = cmLevels('dipole', { choke: true });
		expect(s.in).toBeLessThan(1.5);
		expect(cmSolved(s)).toBe(false);
	});

	it('ferrites on the victims help them, but never stop the current or the RF bite', () => {
		const s = cmLevels('dipole', { ferrites: true });
		expect(s.pc).toBe(true);
		expect(s.mic).toBe(false);
		expect(cmSolved(s)).toBe(false);
	});

	it('fixes that do not apply change nothing', () => {
		expect(cmLevels('efhw', { balun: true })).toEqual(cmLevels('efhw', {}));
		expect(cmLevels('ladder', { braid: true })).toEqual(cmLevels('ladder', {}));
	});
});

describe('signal widths', () => {
	const w = (mode: 'ssb' | 'cw' | 'fsk', o: Partial<{ rise: number; shaped: boolean; overdriven: boolean }> = {}) =>
		signalWidth({ mode, rise: 6, shaped: true, overdriven: false, ...o });
	const both = (mode: 'ssb' | 'cw' | 'fsk', width: number) => NEIGHBOURS[mode].every((n) => reaches(width, n));
	const none = (mode: 'ssb' | 'cw' | 'fsk', width: number) => NEIGHBOURS[mode].every((n) => !reaches(width, n));

	it('uses the guide’s figures', () => {
		expect(w('ssb')).toBe(2700);
		expect(w('ssb', { overdriven: true })).toBeGreaterThan(7000);
		expect(w('cw', { rise: 6 })).toBeLessThanOrEqual(150);
		expect(w('cw', { rise: 2 })).toBe(400);
		expect(w('cw', { rise: 0.5 })).toBe(1500);
		expect(w('cw', { rise: 0 })).toBeGreaterThan(2000);
		expect(w('fsk')).toBe(300);
		expect(w('fsk', { shaped: false })).toBeGreaterThan(3000);
	});

	it('clean signals leave the neighbours alone; dirty ones splash both', () => {
		expect(none('ssb', w('ssb'))).toBe(true);
		expect(both('ssb', w('ssb', { overdriven: true }))).toBe(true);
		expect(none('fsk', w('fsk'))).toBe(true);
		expect(both('fsk', w('fsk', { shaped: false }))).toBe(true);
		for (const r of RISES) {
			const width = w('cw', { rise: r });
			if (width <= 200) expect(none('cw', width)).toBe(true);
		}
		expect(both('cw', w('cw', { rise: 0.5 }))).toBe(true);
	});

	it('starts at 2 ms: too wide for the limit, but no neighbour splashed yet', () => {
		const width = w('cw', { rise: 2 });
		expect(width).toBeGreaterThan(200);
		expect(none('cw', width)).toBe(true);
	});

	it('overdrive widens even a well-shaped signal', () => {
		expect(w('cw', { rise: 6, overdriven: true })).toBeGreaterThan(200);
		expect(none('fsk', w('fsk', { overdriven: true }))).toBe(false);
	});
});

describe('spur spotter', () => {
	it('harmonics move n times, the mixing product 1:1, the parasitic not at all', () => {
		const [a, b] = [spurs(TX_FREQS[0]), spurs(TX_FREQS[2])];
		const df = TX_FREQS[2] - TX_FREQS[0];
		const at = (s: typeof a, id: string) => s.find((x) => x.id === id)!.f;
		expect(at(b, 'h2') - at(a, 'h2')).toBeCloseTo(2 * df, 6);
		expect(at(b, 'h3') - at(a, 'h3')).toBeCloseTo(3 * df, 6);
		expect(at(b, 'mix') - at(a, 'mix')).toBeCloseTo(df, 6);
		expect(at(b, 'par')).toBe(at(a, 'par'));
	});

	it('never puts two main-screen spurs closer than 2 MHz, or off the 0–60 MHz screen', () => {
		for (const f of TX_FREQS) {
			const fs = [f, ...spurs(f).filter((s) => !s.zoom).map((s) => s.f)].sort((x, y) => x - y);
			for (let i = 1; i < fs.length; i++) expect(fs[i] - fs[i - 1], `${f} MHz`).toBeGreaterThanOrEqual(2);
			expect(fs.at(-1)).toBeLessThan(60);
		}
	});
});
