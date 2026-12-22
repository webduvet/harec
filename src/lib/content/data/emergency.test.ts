import { describe, it, expect } from 'vitest';
import { HF_CENTRES, COA_BANDS, NO_COA_BANDS, R1_80M, ZONE_KHZ, zoneOf, inZone, zoneText, centreOf, AGENCIES, PES, PRA, VES } from './emergency';
import { DISTRESS_CARDS, SIGNAL_BUTTONS, signalHint, LISTENING_WATCH, STORM_SHIFT, MEASURES, DUTY_CARDS, BADGES, SORT_CHIPS, type Story } from './emergency-stories';

describe('emergency centres of activity (guide Table 25-C, 25-E)', () => {
	it('lists the five Irish HF centres, with the three to memorise', () => {
		expect(HF_CENTRES.map((c) => [c.band, c.f])).toEqual([
			['80 m', 3.66],
			['40 m', 7.115],
			['20 m', 14.3],
			['17 m', 18.16],
			['15 m', 21.36]
		]);
		expect(HF_CENTRES.filter((c) => c.key).map((c) => c.f)).toEqual([3.66, 7.115, 14.3]);
		expect(HF_CENTRES.filter((c) => c.irish).map((c) => c.band)).toEqual(['80 m', '40 m']);
	});

	it('knows which bands have a centre and which do not', () => {
		expect(COA_BANDS).toEqual(['80 m', '40 m', '20 m', '17 m', '15 m', '4 m', '2 m', '70 cm']);
		expect(NO_COA_BANDS).toEqual(['160 m', '60 m', '30 m', '12 m', '10 m', '6 m']);
	});

	it('has the IARU Region 1 80 m centre at 3.760 MHz and a ±20 kHz zone', () => {
		expect(R1_80M).toBe(3.76);
		expect(ZONE_KHZ).toBe(20);
	});

	it('clips a zone at the band edge', () => {
		expect(zoneOf(centreOf('40 m'))).toEqual({ lo: 7.095, hi: 7.135 });
		expect(zoneOf(centreOf('17 m'))).toEqual({ lo: 18.14, hi: 18.168 });
		expect(zoneText(centreOf('80 m'))).toBe('3.640–3.680 MHz');
		for (const c of HF_CENTRES) {
			const z = zoneOf(c);
			expect(z.lo).toBeGreaterThanOrEqual(c.lo);
			expect(z.hi).toBeLessThanOrEqual(c.hi);
		}
	});

	it('treats the zone edges as inside', () => {
		expect(inZone(7.135, 7.115)).toBe(true);
		expect(inZone(7.095, 7.115)).toBe(true);
		expect(inZone(7.136, 7.115)).toBe(false);
		expect(inZone(14.279, 14.3)).toBe(false);
	});
});

describe('Irish served agencies (§27.4.2)', () => {
	it('puts the Garda in both PES and PRA, and the Fire Service in PES only', () => {
		expect(PES).toContain('An Garda Síochána');
		expect(PRA).toContain('An Garda Síochána');
		expect(PES).toContain('Fire Service');
		expect(PRA).not.toContain('Fire Service');
	});
	it('has four PES, three PRA and the volunteer services', () => {
		expect([...PES].sort()).toEqual(['Ambulance Service', 'An Garda Síochána', 'Fire Service', 'Irish Coast Guard']);
		expect([...PRA].sort()).toEqual(['An Garda Síochána', 'HSE', 'Local Authorities']);
		expect(VES).toEqual(expect.arrayContaining(['Civil Defence', 'Irish Red Cross', 'RNLI']));
		expect(new Set(AGENCIES.map((a) => a.id)).size).toBe(AGENCIES.length);
	});
});

describe('distress sorter cards', () => {
	it('has a right answer on each card, never “SOS” on voice', () => {
		for (const c of DISTRESS_CARDS) {
			expect(['mayday', 'sos', 'none']).toContain(c.answer);
			// SOS only when the key is all you have; MAYDAY whenever you can talk
			if (c.answer === 'sos') expect([c.key, c.mic], c.id).toEqual([true, false]);
			if (c.answer === 'mayday') expect(c.mic, c.id).toBe(true);
		}
		expect(DISTRESS_CARDS.filter((c) => c.answer === 'none').length).toBeGreaterThanOrEqual(2);
	});
	it('has a hint for every wrong pick', () => {
		for (const c of DISTRESS_CARDS)
			for (const b of SIGNAL_BUTTONS) if (b.pick !== c.answer) expect(signalHint(c, b.pick).length, `${c.id}/${b.pick}`).toBeGreaterThan(20);
	});
	it('never points a student with no microphone towards MAYDAY', () => {
		for (const c of DISTRESS_CARDS.filter((x) => x.answer === 'sos'))
			for (const b of SIGNAL_BUTTONS) if (b.pick !== 'sos') expect(signalHint(c, b.pick), `${c.id}/${b.pick}`).not.toContain('MAYDAY');
	});
});

function checkStory(s: Story) {
	for (const scene of s.scenes) {
		const filled = new Set<string>();
		const slotIds = new Set((scene.slots ?? []).map((x) => x.id));
		for (const step of scene.steps) {
			if (step.kind === 'line') for (const m of step.text.matchAll(/\[\[(\w+)\|([^\]]+)\]\]/g)) {
				expect(slotIds.has(m[1]), `${scene.id}: slot ${m[1]}`).toBe(true);
				filled.add(m[1]);
			}
			if (step.kind === 'capture') for (const id of step.slots) expect(filled.has(id), `${scene.id}: capture ${id} before it is said`).toBe(true);
			if (step.kind === 'decide') {
				expect(step.options.filter((o) => o.ok).length, `${scene.id}: ${step.prompt}`).toBe(1);
				expect(new Set(step.options.map((o) => o.text)).size).toBe(step.options.length);
				for (const o of step.options) expect(o.why.length).toBeGreaterThan(15);
			}
		}
	}
}

describe('radio stories', () => {
	it('are well formed', () => {
		checkStory(LISTENING_WATCH);
		checkStory(STORM_SHIFT);
	});
	it('tick every measure in the listening watch', () => {
		const ticked = new Set(
			LISTENING_WATCH.scenes.flatMap((sc) => sc.steps.flatMap((st) => (st.kind === 'decide' || st.kind === 'capture' ? (st.rules ?? []) : [])))
		);
		expect([...ticked].sort()).toEqual(MEASURES.map((m) => m.id).sort());
	});
	it('has eight storm-shift decisions with a reachable goal', () => {
		const n = STORM_SHIFT.scenes.flatMap((sc) => sc.steps).filter((st) => st.kind === 'decide').length;
		expect(n).toBe(8);
		expect(STORM_SHIFT.need).toBeLessThanOrEqual(n);
	});
	it('never puts the right answer in the same place every time', () => {
		const at = [LISTENING_WATCH, STORM_SHIFT].flatMap((s) =>
			s.scenes.flatMap((sc) => sc.steps.flatMap((st) => (st.kind === 'decide' ? [st.options.findIndex((o) => o.ok)] : [])))
		);
		expect(new Set(at).size).toBeGreaterThanOrEqual(3);
	});
});

describe('duty cards and sort chips', () => {
	it('light every badge and have one right option each', () => {
		expect(new Set(DUTY_CARDS.map((c) => c.badge))).toEqual(new Set(BADGES.map((b) => b.id)));
		for (const c of DUTY_CARDS) expect(c.options.filter((o) => o.ok).length, c.id).toBe(1);
	});
	it('sort five chips to each side', () => {
		expect(SORT_CHIPS.filter((c) => c.side === 'everyday').length).toBe(5);
		expect(SORT_CHIPS.filter((c) => c.side === 'emergency').length).toBe(5);
	});
});
