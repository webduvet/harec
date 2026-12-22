import { defineBank, choicesFrom } from './define';
import {
	IE_BANDS,
	ieBand,
	bandAtIE,
	powerRowAt,
	powerLimit,
	sidebandFor,
	inBeacon,
	mhz,
	khz,
	edges,
	PLAN_80_DETAILED,
	type IeBand,
	type Situation
} from '../../content/data/bandplans';
import { planTableHtml, type TableRow } from '../../content/data/bandplans-svg';

const SECONDARY_WHY = 'Amateurs are secondary on four bands: 60, 30, 6 and 4 m (5, 10, 50 and 70 MHz). Every other band in the table is primary.';

/** the nearest band to a frequency, and how it misses */
function miss(f: number): string {
	let best: IeBand = IE_BANDS[0];
	let d = Infinity;
	for (const b of IE_BANDS) {
		const dd = f < b.lo ? b.lo - f : f > b.hi ? f - b.hi : 0;
		if (dd < d) [d, best] = [dd, b];
	}
	return f < best.lo ? `below ${best.name}, which starts at ${mhz(best.lo)}` : `above ${best.name}, which ends at ${mhz(best.hi)}`;
}

/** the detailed 80 m plan below 3 600 kHz, as a question figure */
const PLAN_ROWS_LOW: TableRow[] = PLAN_80_DETAILED.filter((r) => r.hi <= 3600).map((r) => ({
	seg: `${r.lo}–${r.hi}`,
	bw: String(r.bw),
	mode: r.mode,
	usage: r.usage
}));
const PLAN_ROWS_COA: TableRow[] = [
	{ seg: '3510–3560', bw: '200', mode: 'CW', usage: 'contest preferred · 3555: CW QRS centre' },
	{ seg: '3560–3570', bw: '200', mode: 'CW', usage: '3560: CW QRP centre' },
	{ seg: '3650–3700', bw: '2700', mode: 'All modes', usage: '3690: SSB QRP centre' },
	{ seg: '3700–3775', bw: '2700', mode: 'All modes', usage: 'SSB contest · 3735: image centre' }
];
/** ascending options a·10^(i−p) for i = 0…3, so the right one (i = p) can land in any of the four slots */
const decades = (v: number, p: number) => [0, 1, 2, 3].map((i) => v * 10 ** (i - p));
/** plain digits, no grouping commas (a comma is a decimal point in band plans) */
const dec = (v: number) => String(+v.toPrecision(10));

export default defineBank('bandplans', 'B5', [
	// ── who decides ───────────────────────────────────────────────────────
	{
		id: 'bp-who-wins',
		type: 'mc',
		difficulty: 1,
		block: 'who-decides',
		prompt: 'Your licence conditions and the IARU Region 1 band plan disagree about how a frequency may be used. Which must you follow?',
		choices: [
			'Your licence conditions',
			'The IARU band plan, because it is international and more up to date',
			'Whichever of the two gives you more freedom',
			'The band plan of the country you are talking to'
		],
		correct: 0,
		explain:
			'Your licence conditions are law; the band plan is a voluntary agreement between amateurs. When they clash, the regulator wins (in Ireland, ComReg’s guidelines). Being international or newer doesn’t make a band plan law, and you always follow the rules of the country you transmit from, never the one you are talking to.'
	},
	{
		id: 'bp-plan-status',
		type: 'mc',
		difficulty: 2,
		block: 'who-decides',
		prompt: 'Which statement about the IARU band plans is true?',
		choices: [
			'They are voluntary, but regulators encourage everyone to follow them',
			'They are part of the ITU Radio Regulations, so they bind every country',
			'Every regulator copies them word for word into its own law',
			'They apply only during contests and special-event weekends'
		],
		correct: 0,
		explain:
			'Band plans are amateurs organising themselves (self-regulation): voluntary, but strongly encouraged by regulators such as ComReg. They are not ITU law, regulators don’t simply copy them into law (that is why a plan can change every few years), and they apply all the time, not just in contests.'
	},
	{
		id: 'bp-freq-plan-doc',
		type: 'mc',
		difficulty: 1,
		block: 'who-decides',
		prompt: 'What does a national radio frequency plan (in Ireland, ComReg’s <i>Radio Frequency Plan for Ireland</i>) describe?',
		choices: [
			'Which services may use which frequencies, across the whole spectrum',
			'Where Morse, data and voice signals go inside each amateur band',
			'The call sign and address of every licensed amateur station',
			'Which bands are open for long-distance contacts on each day of the year'
		],
		correct: 0,
		explain:
			'A national frequency plan shares the entire spectrum out between services: broadcasting, aviation, mobile phones, amateurs and so on. Where Morse, data and voice go inside an amateur band is the job of the band plan, not the frequency plan.'
	},
	{
		id: 'bp-ie-licence-doc',
		type: 'mc',
		difficulty: 1,
		block: 'who-decides',
		prompt: 'In Ireland, which document lists the amateur bands, their power limits and, for some Irish-only frequencies, the permitted signal types?',
		choices: [
			'ComReg’s Amateur Station Licence Guidelines (09/45)',
			'The IARU Region 1 band plans for HF and VHF',
			'The ITU Radio Regulations, the worldwide rulebook',
			'CEPT Recommendation T/R 61-01, the CEPT licence'
		],
		correct: 0,
		explain:
			'ComReg’s licence guidelines (09/45) are the Irish rulebook: bands, power limits and some signal types. The IARU plan is the voluntary agreement on top, the ITU Radio Regulations are worldwide, and T/R 61-01 is about operating in other CEPT countries.'
	},

	// ── band plans ────────────────────────────────────────────────────────
	{
		id: 'bp-regions',
		type: 'mc',
		difficulty: 1,
		block: 'band-plans',
		prompt: 'The IARU publishes band plans region by region. How many regions are there, and which one covers Europe?',
		choices: ['Three: Europe is in Region 1', 'Three: Europe is in Region 2', 'One: a single worldwide plan', 'Six: one for each continent'],
		correct: 0,
		explain:
			'There are three IARU regions, matching the three ITU regions. Europe (with Ireland), Africa and the Middle East are Region 1; the Americas are Region 2; most of Asia and the Pacific are Region 3. The exam uses the Region 1 plans.'
	},
	{
		id: 'bp-mode-order',
		type: 'order',
		difficulty: 1,
		block: 'band-plans',
		prompt: 'Going up through a typical HF band from its lowest frequency, put these in the order a band plan usually places them.',
		items: ['CW (Morse)', 'Narrow data modes', 'Wide modes such as SSB voice'],
		explain: 'Rule of thumb: CW at the bottom of the band, narrow data signals in the middle, and wide modes such as SSB (and FM higher up the spectrum) at the top.'
	},
	{
		id: 'bp-why-plans',
		type: 'mc',
		difficulty: 1,
		block: 'band-plans',
		prompt: 'What is the main purpose of a band plan?',
		choices: [
			'To keep different kinds of signal apart and share each band fairly',
			'To set the legal power limit for each band and each mode',
			'To give each country its own private frequencies inside every band',
			'To reserve most of every band for contests and special events'
		],
		correct: 0,
		explain:
			'A wide voice signal on top of narrow Morse signals wipes them out. Grouping signals by mode and width cuts interference and shares the band fairly. Power limits come from your licence, not the band plan.'
	},
	{
		id: 'bp-too-wide',
		type: 'gen',
		difficulty: 2,
		block: 'band-plans',
		generate: (r) => {
			if (r.chance(0.5)) {
				return {
					type: 'mc',
					prompt: 'A band-plan segment allows a maximum bandwidth of <b>500 Hz</b>. Which of these signals is too wide for it?',
					choices: [
						'An SSB voice signal, about 2.7 kHz wide',
						'A CW (Morse) signal, about 150 Hz wide',
						'A data signal (FT8), about 50 Hz wide',
						'A data signal (PSK31), about 60 Hz wide'
					],
					correct: 0,
					explain:
						'Watch the units: 2.7 kHz is 2 700 Hz, more than five times the 500 Hz allowed. The CW and data signals are only 50–150 Hz wide, so they fit easily.'
				};
			}
			return {
				type: 'mc',
				prompt: 'A band-plan segment allows a maximum bandwidth of <b>2 700 Hz</b>. Which of these signals is too wide for it?',
				choices: [
					'An FM voice signal, about 11 kHz wide',
					'An SSB voice signal, about 2.7 kHz wide',
					'A CW (Morse) signal, about 150 Hz wide',
					'A data signal (RTTY), about 300 Hz wide'
				],
				correct: 0,
				explain:
					'2 700 Hz = 2.7 kHz: just right for SSB voice, and plenty for CW and data. FM voice needs about 11 kHz (11 000 Hz), far too wide. That is why FM lives on the VHF and UHF bands.'
			};
		}
	},

	// ── reading a plan ────────────────────────────────────────────────────
	{
		id: 'bp-comma-decimal',
		type: 'mc',
		difficulty: 1,
		block: 'reading-plan',
		prompt: 'The “Band” column of a band plan says <b>3,5 MHz</b>. What does it mean?',
		choices: ['3.5 MHz: the whole 80 m band', 'Every frequency from 3 MHz to 5 MHz', '35 MHz (the comma just separates digits)', '3 500 MHz (the comma marks thousands)'],
		correct: 0,
		explain:
			'Much of Europe writes decimals with a comma, so 3,5 means 3.5. The 3.5 MHz band is the 80 m band (3 500–3 800 kHz). It isn’t a range from 3 to 5, and the comma isn’t a thousands separator.'
	},
	{
		id: 'bp-khz-mhz',
		type: 'gen',
		difficulty: 1,
		block: 'reading-plan',
		generate: (r) => {
			// the right answer may sit in any slot of an ascending ×10 scale
			const p = r.int(0, 3);
			if (r.chance(0.5)) {
				const k = r.pick([3555, 3603, 3735, 3775, 3690]);
				const m = k / 1000;
				return {
					type: 'mc',
					prompt: `A band plan mentions <b>${khz(k)} kHz</b>. What is that in MHz?`,
					choices: decades(m, p).map((v) => `${dec(v)} MHz`),
					correct: p,
					keepOrder: true,
					explain: `1 MHz = 1 000 kHz, so divide by 1 000: move the decimal point three places to the left. ${khz(k)} kHz = ${m.toFixed(3)} MHz. Writing ${k} MHz forgets to convert at all; the others move the point the wrong number of places.`
				};
			}
			const m = r.pick([7.115, 3.66, 14.3, 1.85, 3.8, 18.16]);
			const k = Math.round(m * 1000);
			return {
				type: 'mc',
				prompt: `A table gives <b>${mhz(m)} MHz</b>. What is that in kHz?`,
				choices: decades(k, p).map((v) => `${khz(v, Number.isInteger(v) ? 0 : String(dec(v)).split('.')[1].length)} kHz`),
				correct: p,
				keepOrder: true,
				explain: `1 MHz = 1 000 kHz, so multiply by 1 000: move the decimal point three places to the right. ${mhz(m)} MHz = ${khz(k)} kHz.`
			};
		}
	},
	{
		id: 'bp-max-bw-fit',
		type: 'gen',
		difficulty: 3,
		block: 'reading-plan',
		generate: (r) => {
			const width = r.pick([300, 400, 500]);
			const ok = r.pick([3582, 3585, 3588, 3592, 3595]);
			const narrow = r.pick([3572, 3575, 3578]);
			const [cw1, cw2] = r.sample([3505, 3520, 3530, 3545, 3565], 2);
			const opts = [ok, narrow, cw1, cw2];
			return {
				type: 'mc',
				prompt: `Using this extract of the 80 m band plan, at which frequency may you transmit a data signal ${width} Hz wide?`,
				figure: planTableHtml(PLAN_ROWS_LOW),
				choices: opts.map((k) => `${khz(k)} kHz`),
				correct: 0,
				explain: `A ${width} Hz signal needs a segment whose max bandwidth is at least ${width} Hz, in a part that allows data. ${khz(ok)} kHz is in a narrow-band-modes row with a 500 Hz limit: it fits. ${khz(narrow)} kHz allows data but only 200 Hz wide, and ${khz(cw1)} and ${khz(cw2)} kHz are in the CW-only rows.`
			};
		}
	},
	{
		id: 'bp-coa-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'reading-plan',
		prompt: 'In a band plan, what is a <b>centre of activity</b>?',
		choices: [
			'A frequency where one kind of activity gathers',
			'A frequency reserved by law for one activity only',
			'The exact middle frequency of the band',
			'The frequency of the band’s propagation beacon'
		],
		correct: 0,
		explain:
			'It is a meeting point: if you want that activity (slow Morse, pictures, low-power voice…), that is where you’ll find it. Nobody owns it and it isn’t reserved, but it makes sense to leave it for that activity when it is busy.'
	},
	{
		id: 'bp-coa-read',
		type: 'mc',
		difficulty: 2,
		block: 'reading-plan',
		prompt: 'A new operator wants to practise <b>slow Morse</b> with others. Using this band-plan extract, which frequency should they head for?',
		figure: planTableHtml(PLAN_ROWS_COA),
		choices: [`${khz(3555)} kHz`, `${khz(3560)} kHz`, `${khz(3690)} kHz`, `${khz(3735)} kHz`],
		correct: 0,
		explain:
			'QRS means “send more slowly”, so the CW QRS centre at 3 555 kHz is where slow Morse gathers. 3 560 kHz is the QRP (low-power) Morse centre, 3 690 kHz is for low-power voice, and 3 735 kHz is for pictures.'
	},

	// ── the 80 m plan ─────────────────────────────────────────────────────
	{
		id: 'bp-80-mode-at',
		type: 'gen',
		difficulty: 2,
		block: 'eighty-metres',
		generate: (r) => {
			const k = r.pick([3505, 3520, 3545, 3565, 3575, 3585, 3595, 3610, 3640, 3680, 3720, 3790]);
			const choices = ['CW only', 'CW and narrow data modes, but no voice', 'All modes: CW, data and voice', 'Voice only'];
			const correct = k < 3570 ? 0 : k < 3600 ? 1 : 2;
			const why = [
				`${khz(k)} kHz is in 3 500–3 570 kHz, the CW-only part. No data or voice here.`,
				`${khz(k)} kHz is in 3 570–3 600 kHz: narrow band modes and digimodes. CW is fine too (CW is allowed everywhere), but no voice.`,
				`${khz(k)} kHz is in the all-modes part, 3 600–3 800 kHz. All modes means all: voice, data and CW. It does not mean voice only.`
			][correct];
			return {
				type: 'mc',
				prompt: `On the simplified IARU Region 1 80 m band plan, what may you use at <b>${khz(k)} kHz</b>?`,
				choices,
				correct,
				keepOrder: true,
				explain: `${why} Remember: CW to 3 570, data to 3 600, all modes to 3 800.`
			};
		}
	},
	{
		id: 'bp-80-order',
		type: 'order',
		difficulty: 2,
		block: 'eighty-metres',
		prompt: 'Put these parts of the simplified 80 m band plan in order, from 3 500 kHz upwards.',
		items: [
			'CW, priority for intercontinental operation',
			'CW, contest preferred',
			'Narrow band modes / digimodes',
			'All modes, SSB contest preferred',
			'All modes, SSB contest preferred, priority for intercontinental operation'
		],
		explain:
			'3 500–3 510 CW for long-distance contacts, 3 510–3 560 CW contests, then (after 3 560–3 570 plain CW) 3 570–3 600 data, 3 600–3 650 all modes with SSB contests, and right at the top 3 775–3 800 all modes with intercontinental priority. The two “intercontinental” strips sit at the two ends.'
	},
	{
		id: 'bp-80-cw-anywhere',
		type: 'mc',
		difficulty: 2,
		block: 'eighty-metres',
		prompt: 'You want to send CW at 3 720 kHz, in the all-modes part of the 80 m band. Is that in line with the band plan?',
		choices: [
			'Yes: “all modes” includes CW',
			'No: CW must stay below 3 570 kHz on 80 m',
			'Only while a CW contest is running',
			'Only at low power, 10 W or less'
		],
		correct: 0,
		explain:
			'All modes means CW, data and voice. The bottom of the band is reserved for CW, but CW itself is welcome everywhere. The only places even CW must avoid are beacon frequencies and emergency centres during an emergency.'
	},
	{
		id: 'bp-80-intercont',
		type: 'mc',
		difficulty: 1,
		block: 'eighty-metres',
		prompt: 'On 80 m, which segment has priority for intercontinental (long-distance) voice contacts?',
		choices: [`${khz(3775)}–${khz(3800)} kHz`, `${khz(3500)}–${khz(3510)} kHz`, `${khz(3600)}–${khz(3650)} kHz`, `${khz(3570)}–${khz(3600)} kHz`],
		correct: 0,
		explain:
			'The top 25 kHz, 3 775–3 800 kHz, is all modes with priority for intercontinental operation. 3 500–3 510 kHz also has that priority, but it is CW only. 3 600–3 650 kHz is where SSB contests are preferred, and 3 570–3 600 kHz is for data.'
	},

	// ── sidebands ─────────────────────────────────────────────────────────
	{
		id: 'bp-sideband-band',
		type: 'gen',
		difficulty: 2,
		block: 'sidebands',
		generate: (r) => {
			const name = r.pick(['160 m', '80 m', '60 m', '60 m', '40 m', '30 m', '30 m', '20 m', '17 m', '15 m', '12 m', '10 m', '6 m', '2 m']);
			const sb = sidebandFor(name);
			const b = ieBand(name);
			const correct = sb === 'LSB' ? 0 : sb === 'USB' ? 1 : 2;
			const why =
				name === '60 m'
					? '60 m is the exception: it is below 10 MHz, yet it uses USB.'
					: name === '30 m'
						? 'No SSB voice is allowed on 30 m at all: it is for CW and narrow data only.'
						: sb === 'LSB'
							? `${name} is below 10 MHz, so voice uses LSB.`
							: `${name} is above 10 MHz, so voice uses USB.`;
			return {
				type: 'mc',
				prompt: `Which sideband do amateurs normally use for SSB voice on the <b>${name}</b> band (${mhz(b.lo)}–${mhz(b.hi)} MHz)?`,
				choices: ['LSB', 'USB', 'None: no SSB voice on this band', 'Either: there is no convention'],
				correct,
				keepOrder: true,
				explain: `${why} The rule: LSB below 10 MHz, USB above, with 60 m the rebel and 30 m silent.`
			};
		}
	},
	{
		id: 'bp-60m-usb',
		type: 'mc',
		difficulty: 2,
		block: 'sidebands',
		prompt: 'The 60 m band (around 5.36 MHz) is below 10 MHz. Which sideband is used there for SSB voice?',
		choices: ['USB: 60 m is the exception to the rule', 'LSB, like every other band below 10 MHz', 'None: voice is not allowed on 60 m', 'FM only, as on the VHF bands'],
		correct: 0,
		explain:
			'Normally voice uses LSB below 10 MHz and USB above, but 60 m is the exception: USB. Voice is allowed there (it is 30 m that has no voice).'
	},
	{
		id: 'bp-30m-nossb',
		type: 'mc',
		difficulty: 1,
		block: 'sidebands',
		prompt: 'On which band does the IARU Region 1 plan allow no SSB voice at all?',
		choices: ['30 m', '17 m', '12 m', '60 m'],
		correct: 0,
		explain:
			'30 m (10.100–10.150 MHz) is only 50 kHz wide and is kept for CW and narrow data. 17 and 12 m are narrow too, and have no contests, but voice is fine there; 60 m allows voice on USB.'
	},
	{
		id: 'bp-lsb-dial-80',
		type: 'gen',
		difficulty: 2,
		block: 'sidebands',
		generate: (r) => {
			// ascending dial settings; which three wrong ones appear varies, so 3 603 moves between slots
			const opts = [3603, ...r.sample([3597, 3600, 3602.7, 3606, 3630], 3)].sort((a, b) => a - b);
			return {
				type: 'mc',
				prompt: `On 80 m, voice is allowed from ${khz(3600)} kHz up. What is the lowest dial setting you should use for LSB voice?`,
				choices: opts.map((k) => `${khz(k, Number.isInteger(k) ? 0 : 1)} kHz`),
				correct: opts.indexOf(3603),
				keepOrder: true,
				explain: `On LSB your voice reaches down to 3 kHz below the dial (speech runs from about 0.3 to 3 kHz). With the dial at ${khz(3603)} kHz the whole signal stays above ${khz(3600)}: ${khz(3600)} + 3 = ${khz(3603)} kHz. At ${khz(3600)} kHz all of it would be below the line, and at ${khz(3602.7, 1)} kHz the bottom 0.3 kHz would still spill over. ${khz(3597)} kHz is the wrong direction; ${khz(3606)} and ${khz(3630)} kHz are legal but waste room.`
			};
		}
	},
	{
		id: 'bp-dial-edge',
		type: 'gen',
		difficulty: 3,
		block: 'sidebands',
		generate: (r) => {
			const fmt = (k: number) => `${khz(k, Number.isInteger(k) ? 0 : 1)} kHz`;
			/** the right offset plus three wrong ones, ascending, so the answer's slot varies */
			const pickOpts = (right: number, wrong: number[]) => {
				const opts = [right, ...r.sample(wrong, 3)].sort((a, b) => a - b);
				return { choices: opts.map(fmt), correct: opts.indexOf(right), keepOrder: true as const };
			};
			const v = r.int(1, 10);
			if (v <= 2) {
				const edge = 1840;
				return {
					type: 'mc',
					prompt: `On LSB your voice reaches down to 3 kHz <i>below</i> the dial. Suppose a band plan allows voice on 160 m only from ${khz(edge)} kHz up. What is the lowest dial setting that keeps your whole signal in the voice part?`,
					...pickOpts(edge + 3, [edge - 3, edge, edge + 2.7, edge + 30]),
					explain: `The signal hangs below the dial, so the dial must be 3 kHz above the line: ${khz(edge)} + 3 = ${khz(edge + 3)} kHz. At ${khz(edge)} kHz the signal would be entirely below it. ${fmt(edge + 2.7)} uses the 2.7 kHz width, but speech starts 0.3 kHz from the dial, so the far edge is 3 kHz away and 0.3 kHz would still spill over. ${khz(edge + 30)} kHz is legal but wastes 27 kHz.`
				};
			}
			const name = r.pick(['20 m', '17 m', '15 m', '12 m']);
			const edge = Math.round(ieBand(name).hi * 1000);
			if (v <= 6) {
				return {
					type: 'mc',
					prompt: `On USB your voice reaches up to 3 kHz <i>above</i> the dial. The ${name} band ends at ${khz(edge)} kHz. What is the highest dial setting that keeps your whole signal inside the band?`,
					...pickOpts(edge - 3, [edge - 30, edge - 2.7, edge, edge + 3]),
					explain: `The signal sits above the dial, so the dial must stay 3 kHz below the edge: ${khz(edge)} − 3 = ${khz(edge - 3)} kHz. At ${khz(edge)} kHz the whole signal would be outside the band. ${fmt(edge - 2.7)} uses the 2.7 kHz width, but speech starts 0.3 kHz above the dial, so the top of the signal is 3 kHz up and would poke 0.3 kHz out. ${khz(edge - 30)} kHz is legal but gives away 27 kHz (a slip of ×10).`
				};
			}
			// the other way round: which dial setting is already too close?
			const bad = edge - r.pick([1, 2]);
			const safe = r.sample([edge - 3, edge - 5, edge - 10, edge - 50], 3);
			return {
				type: 'mc',
				prompt: `Your USB voice signal occupies from 0.3 kHz to 3 kHz above the dial frequency. The ${name} band ends at ${khz(edge)} kHz. Which dial setting puts part of your signal <b>outside</b> the band?`,
				choices: [bad, ...safe].map(fmt),
				correct: 0,
				explain: `The top of the signal is the dial + 3 kHz. ${khz(bad)} + 3 = ${khz(bad + 3)} kHz, which is above the ${khz(edge)} kHz band edge. The others stay inside: the highest safe dial is ${khz(edge)} − 3 = ${khz(edge - 3)} kHz.`
			};
		}
	},
	{
		id: 'bp-sideband-convention',
		type: 'mc',
		difficulty: 2,
		block: 'sidebands',
		prompt: 'A station uses LSB for voice on the 20 m band. Which statement is correct?',
		choices: [
			'Legal, but most listeners won’t understand it',
			'Illegal: it breaks the licence conditions',
			'Required for SSB contacts during contests',
			'Allowed, but only at reduced power'
		],
		correct: 0,
		explain:
			'“USB above 10 MHz” is a convention (good practice), not a law. Using LSB on 20 m breaks no rule, but receivers set to USB hear only garbled sound, so nobody will answer.'
	},
	{
		id: 'bp-data-sideband',
		type: 'mc',
		difficulty: 2,
		block: 'sidebands',
		prompt: 'The “LSB below 10 MHz, USB above” convention is for SSB voice. Which statement about other modes is right?',
		choices: [
			'RTTY normally uses LSB, FT8 uses USB, and CW uses neither',
			'Every data mode follows the voice rule: LSB below 10 MHz, USB above',
			'CW uses USB on every band, like most data modes',
			'Data modes must always use the opposite sideband to voice'
		],
		correct: 0,
		explain:
			'The sideband rule is a voice habit. Data modes have their own: RTTY is normally sent on LSB, while FT8 and most other data modes use USB, even on 80 and 40 m. CW is just a carrier switched on and off, so it has no sideband at all.'
	},

	// ── band edges and status ─────────────────────────────────────────────
	{
		id: 'bp-edge-pick',
		type: 'gen',
		difficulty: 2,
		block: 'band-table',
		generate: (r) => {
			const WRONG: Record<string, string[]> = {
				'160 m': ['1.800–2.000', '1.810–1.850', '1.850–2.000'],
				'80 m': ['3.500–4.000', '3.500–3.600', '3.600–3.800'],
				'60 m': ['5.250–5.450', '5.300–5.400', '5.3515–5.4000'],
				'40 m': ['7.000–7.300', '7.000–7.100', '7.100–7.300'],
				'30 m': ['10.000–10.150', '10.100–10.200', '10.120–10.150'],
				'20 m': ['14.000–14.400', '14.000–14.250', '14.100–14.350'],
				'17 m': ['18.000–18.168', '18.068–18.200', '18.100–18.200'],
				'15 m': ['21.000–21.500', '21.000–21.350', '21.150–21.450'],
				'12 m': ['24.900–25.000', '24.890–25.090', '24.800–24.990'],
				'10 m': ['28.000–30.000', '26.965–29.700', '28.000–29.000'],
				'6 m': ['50.000–54.000', '50.000–51.000', '51.000–52.000'],
				'4 m': ['70.000–70.500', '69.900–71.000', '70.000–70.450'],
				'2 m': ['144.000–148.000', '144.500–146.000', '145.000–146.000'],
				'70 cm': ['430.000–432.000', '432.000–440.000', '420.000–450.000']
			};
			const name = r.pick(Object.keys(WRONG));
			const b = ieBand(name);
			const right = edges(b);
			return {
				type: 'mc',
				prompt: `Under Irish (ComReg) rules, what are the edges of the <b>${name}</b> band?`,
				choices: [right, ...WRONG[name]].map((s) => `${s} MHz`),
				correct: 0,
				explain: `${name}: ${right} MHz. Even 1 kHz outside that is illegal. Watch for rounded edges, ranges from other regions (Region 2 has wider 80, 40, 6 and 2 m bands), and a power split (160 m, 70 cm) taken as the whole band.`
			};
		}
	},
	{
		id: 'bp-in-band',
		type: 'gen',
		difficulty: 3,
		block: 'band-table',
		generate: (r) => {
			const inside = r.pick([1.83, 3.65, 5.36, 7.15, 10.12, 14.25, 18.1, 21.3, 24.95, 28.5, 50.2, 69.95, 145, 435]);
			// not 5.400 (a ComReg 60 m spot frequency) nor just below 69.900 (ComReg also allocates 54.000–69.900 MHz)
			const outs = r.sample([1.8, 3.85, 5.37, 7.25, 10.2, 14.38, 18.2, 21.47, 25.0, 29.8, 52.5, 70.55, 146.5, 441], 3);
			const b = bandAtIE(inside)!;
			return {
				type: 'mc',
				prompt: 'Under Irish rules, which one of these frequencies is inside an amateur band?',
				choices: [inside, ...outs].map((f) => `${mhz(f)} MHz`),
				correct: 0,
				explain: `${mhz(inside)} MHz is in ${b.name} (${edges(b)} MHz). The others just miss: ${outs.map((f) => `${mhz(f)} MHz is ${miss(f)}`).join('; ')}.`
			};
		}
	},
	{
		id: 'bp-secondary-which',
		type: 'gen',
		difficulty: 1,
		block: 'band-table',
		generate: (r) => {
			const right = r.pick(['60 m', '30 m', '6 m', '4 m']);
			return {
				type: 'mc',
				prompt: 'Which of these bands do amateurs in Ireland use on a <b>secondary</b> basis?',
				...choicesFrom(r, right, ['17 m', '12 m', '160 m', '70 cm', '2 m', '20 m']),
				explain: `${right} is secondary. ${SECONDARY_WHY} Narrow bands such as 17 and 12 m, and low-power parts such as the top of 160 m, are still primary.`
			};
		}
	},
	{
		id: 'bp-secondary-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'band-table',
		prompt: 'On a band where amateurs have <b>secondary</b> status, they must:',
		choices: [
			'not disturb primary users, and accept interference from them',
			'share the band equally with the primary users, taking turns',
			'use the band only during declared emergencies',
			'be given priority over the other services on it'
		],
		correct: 0,
		explain:
			'Secondary users are like lodgers: they may use the band, but must not disturb the primary users and can’t complain when the primary users disturb them. It isn’t equal sharing, and it’s the primary service that has priority.'
	},
	{
		id: 'bp-itu-name',
		type: 'gen',
		difficulty: 1,
		block: 'band-table',
		generate: (r) => {
			const name = r.pick(['160 m', '160 m', '160 m', '10 m', '10 m', '6 m', '6 m', '80 m', '20 m', '4 m', '2 m', '70 cm']);
			const b = ieBand(name);
			const order = ['MF', 'HF', 'VHF', 'UHF'];
			const trap =
				name === '160 m'
					? ' Careful: 160 m is often loosely called an HF band, but 1.8 MHz is below 3 MHz, so it is MF.'
					: name === '10 m'
						? ' 29.7 MHz is still just below 30 MHz, so 10 m is HF.'
						: name === '6 m'
							? ' 50 MHz is above 30 MHz, so 6 m is VHF.'
							: '';
			return {
				type: 'mc',
				prompt: `In which ITU frequency range is the <b>${name}</b> band (${mhz(b.lo)}–${mhz(b.hi)} MHz)?`,
				choices: order,
				correct: order.indexOf(b.itu),
				keepOrder: true,
				explain: `MF is 0.3–3 MHz, HF 3–30 MHz, VHF 30–300 MHz and UHF 300–3 000 MHz. ${name} is ${b.itu}.${trap}`
			};
		}
	},

	// ── contests and maritime mobile ──────────────────────────────────────
	{
		id: 'bp-contest-which',
		type: 'gen',
		difficulty: 1,
		block: 'contests-mm',
		generate: (r) => {
			const right = r.pick(['60 m', '30 m', '17 m', '12 m']);
			return {
				type: 'mc',
				prompt: 'On which of these bands does the IARU Region 1 band plan say there must be <b>no contests</b>?',
				...choicesFrom(r, right, ['6 m', '4 m', '15 m', '10 m', '160 m', '40 m']),
				explain: `${right}. No contests on the narrow WARC bands (30, 17 and 12 m) or on 60 m. Secondary status doesn’t matter here: 6 m and 4 m are secondary, yet contests are fine on them.`
			};
		}
	},
	{
		id: 'bp-warc',
		type: 'mc',
		difficulty: 1,
		block: 'contests-mm',
		prompt: 'Which three bands are known as the WARC bands?',
		choices: ['30 m, 17 m and 12 m', '160 m, 80 m and 40 m', '60 m, 30 m and 6 m', '17 m, 15 m and 10 m'],
		correct: 0,
		explain:
			'The 1979 World Administrative Radio Conference (WARC) gave amateurs 30, 17 and 12 m. They are small bands, so the band plan keeps contests off them.'
	},
	{
		id: 'bp-contest-why',
		type: 'mc',
		difficulty: 2,
		block: 'contests-mm',
		prompt: 'Why does the IARU Region 1 band plan keep contests off the 30, 17 and 12 m bands?',
		choices: [
			'They are narrow, so a contest would crowd everyone out',
			'They are secondary bands, so amateurs must keep a low profile',
			'Long-distance contacts are impossible on them',
			'Only CW and data are allowed on all three of them'
		],
		correct: 0,
		explain:
			'A contest fills a band from edge to edge. On a band only 50 or 100 kHz wide that would crowd everybody else out. It’s about width, not status: 17 and 12 m are primary bands.'
	},
	{
		id: 'bp-mm-which',
		type: 'gen',
		difficulty: 2,
		block: 'contests-mm',
		generate: (r) => {
			const right = r.pick(['80 m', '40 m', '20 m', '17 m', '15 m', '12 m', '10 m', '2 m']);
			return {
				type: 'mc',
				prompt: 'You are on a boat, operating maritime mobile (/MM) under an Irish licence. On which of these bands may you transmit?',
				...choicesFrom(r, right, ['160 m', '60 m', '30 m', '6 m', '4 m', '70 cm']),
				explain: `${right}. Maritime mobile is not allowed on 160, 60, 30, 6 or 4 m, nor on 70 cm: all four secondary bands plus the two ends of the table.`
			};
		}
	},

	// ── power limits ──────────────────────────────────────────────────────
	{
		id: 'bp-power-at',
		type: 'gen',
		difficulty: 2,
		block: 'power-limits',
		generate: (r) => {
			const f = r.pick([1.83, 1.9, 3.7, 14.2, 50.15, 70.2, 145, 431, 434]);
			const b = bandAtIE(f)!;
			const l = powerLimit(b, powerRowAt(f)!, 'home')!;
			const split =
				b.name === '160 m'
					? ' 160 m is split: 400 W up to 1.850 MHz, only 10 W above.'
					: b.name === '70 cm'
						? ' 70 cm is split: 50 W from 430 to 432 MHz, 400 W from 432 to 440 MHz.'
						: '';
			return {
				type: 'numeric',
				prompt: `What is the maximum power for a home station in Ireland at <b>${mhz(f)} MHz</b>? Answer in W.`,
				answer: l.w,
				unit: 'W',
				distractors: [400, 100, 50, 10, 25].filter((x) => x !== l.w),
				explain: `${mhz(f)} MHz is in the ${b.name} band: ${l.w} W PEP (${l.dbw} dBW).${split} The odd ones out at home: 160 m top 10 W, 60 m 15 W EIRP, 6 m 100 W, 4 m 50 W, 430–432 MHz 50 W; everything else 400 W.`
			};
		}
	},
	{
		id: 'bp-dbw-match',
		type: 'match',
		difficulty: 2,
		block: 'power-limits',
		prompt: 'Match each power in dBW with the same power in watts.',
		pairs: [
			['10 dBW', '10 W'],
			['12 dBW', '15 W'],
			['14 dBW', '25 W'],
			['17 dBW', '50 W'],
			['20 dBW', '100 W'],
			['26 dBW', '400 W']
		],
		explain:
			'Every +10 dBW is ×10 watts (10 dBW = 10 W, 20 dBW = 100 W), and every +3 dB roughly doubles the power: 17 dBW ≈ 50 W, 26 dBW ≈ 400 W.'
	},
	{
		id: 'bp-mobile-limit',
		type: 'gen',
		difficulty: 3,
		block: 'power-limits',
		generate: (r) => {
			const CAR = 'land mobile (/M), from your car';
			const BOAT = 'maritime mobile (/MM), from a boat';
			const cases: { on: string; f: number; s: Situation; where: string }[] = [
				{ on: 'the <b>20 m</b> band', f: 14.2, s: 'M', where: CAR },
				{ on: 'the <b>2 m</b> band', f: 145, s: 'M', where: CAR },
				{ on: 'the <b>6 m</b> band', f: 50.2, s: 'M', where: CAR },
				{ on: 'the <b>80 m</b> band', f: 3.7, s: 'M', where: CAR },
				{ on: 'the <b>4 m</b> band', f: 70.2, s: 'M', where: CAR },
				{ on: 'the <b>4 m</b> band', f: 70.2, s: 'M', where: CAR },
				{ on: '<b>160 m, above 1.850 MHz</b>', f: 1.9, s: 'M', where: CAR },
				{ on: 'the <b>20 m</b> band', f: 14.2, s: 'MM', where: BOAT },
				{ on: 'the <b>40 m</b> band', f: 7.1, s: 'MM', where: BOAT },
				{ on: 'the <b>2 m</b> band', f: 145, s: 'MM', where: BOAT }
			];
			const c = r.pick(cases);
			const b = bandAtIE(c.f)!;
			const row = powerRowAt(c.f)!;
			const l = powerLimit(b, row, c.s)!;
			const home = row.w;
			return {
				type: 'numeric',
				prompt: `You operate ${c.where} on ${c.on} in Ireland. What is your power limit? Answer in W.`,
				answer: l.w,
				unit: 'W',
				distractors: [home, 50, 25, 10, 100].filter((x) => x !== l.w),
				explain: `${l.rule} (${l.w} W = ${l.dbw} dBW.) The pattern: at sea 10 W wherever /MM is allowed; in a car 50 W, except 4 m (25 W), and the lower 160 m-top (10 W) and 60 m (15 W EIRP) limits still apply. The home limit here would be ${home} W.`
			};
		}
	},
	{
		id: 'bp-4m-mobile',
		type: 'gen',
		difficulty: 2,
		block: 'power-limits',
		generate: (r) => {
			// every set is an ascending scale of tempting values; the 25 W answer lands in a different slot
			const opts = r.pick([
				[10, 25, 50, 100],
				[25, 50, 100, 400],
				[10, 15, 25, 50],
				[10, 14, 15, 25]
			]);
			return {
				type: 'mc',
				prompt: 'What is the land mobile (/M) power limit on the 4 m band in Ireland?',
				choices: opts.map((w) => `${w} W PEP`),
				correct: opts.indexOf(25),
				keepOrder: true,
				explain:
					'4 m is the one band with its own mobile limit: 25 W PEP (14 dBW). 50 W is the general /M limit (and the 4 m home limit), 10 W the maritime mobile limit, 15 W the 60 m limit, 100 W the 6 m home limit and 400 W the usual home limit. 14 W mixes up the 14 dBW with watts.'
			};
		}
	},
	{
		id: 'bp-pep-where',
		type: 'mc',
		difficulty: 2,
		block: 'power-limits',
		prompt: 'On every band except 60 m, the Irish power limits are given as PEP. Where is that power measured?',
		choices: [
			'At the transmitter (or amplifier) output',
			'At the antenna, including the antenna’s gain',
			'At the mains plug that feeds the transmitter',
			'At the antenna of the station receiving you'
		],
		correct: 0,
		explain:
			'PEP is measured at the output socket of the transmitter (or of the amplifier after it). Counting the antenna’s focusing effect is EIRP, which is how the 60 m limit is given. The mains plug measures what the radio draws, not what it sends out.'
	},
	{
		id: 'bp-60m-power',
		type: 'mc',
		difficulty: 3,
		block: 'power-limits',
		prompt: 'In Ireland, where on 60 m may you use up to 200 W PEP?',
		choices: [
			'Only on ComReg’s six spot frequencies',
			'Anywhere in the 5.3515–5.3665 MHz range',
			'Nowhere: 15 W EIRP is the limit everywhere on 60 m',
			'Anywhere on 60 m, when operating land mobile'
		],
		correct: 0,
		explain:
			'Ireland has two kinds of 60 m access: the 5.3515–5.3665 MHz range at 15 W EIRP, and six ComReg spot frequencies (outside that range) at up to 200 W PEP. The higher power never applies in the range itself.'
	},
	{
		id: 'bp-oddities',
		type: 'match',
		difficulty: 3,
		block: 'power-limits',
		prompt: 'Match each band with what makes it special in Ireland (in the licence or in the band plan).',
		pairs: [
			['60 m', 'Limit given as EIRP, not PEP'],
			['30 m', 'No SSB voice at all'],
			['4 m', '25 W when land mobile'],
			['6 m', '100 W at home'],
			['160 m above 1.850 MHz', 'Only 10 W']
		],
		explain:
			'60 m: 15 W EIRP. 30 m: CW and narrow data only (that one comes from the band plan, not the licence). 4 m: 50 W at home but 25 W in a car. 6 m: 100 W at home. 160 m: 400 W up to 1.850 MHz, then only 10 W.'
	},
	{
		id: 'bp-yacht',
		type: 'mc',
		difficulty: 3,
		block: 'power-limits',
		prompt: 'You are on a yacht off the Irish coast, operating /MM. Which of these is allowed?',
		choices: ['20 m, SSB voice, 10 W', '30 m, CW, 10 W', '20 m, SSB voice, 50 W', '70 cm, FM voice, 10 W'],
		correct: 0,
		explain:
			'At sea you may use the /MM bands (80, 40, 20, 17, 15, 12, 10 and 2 m) at up to 10 W. 30 m and 70 cm are not /MM bands, and 50 W is the land mobile (car) limit, not the maritime one.'
	},

	// ── beacons ───────────────────────────────────────────────────────────
	{
		id: 'bp-beacon-what',
		type: 'mc',
		difficulty: 1,
		block: 'beacons',
		prompt: 'What are amateur propagation beacons used for?',
		choices: [
			'Checking which paths a band is open on right now',
			'Marking the upper and lower edges of each band',
			'Broadcasting weather and emergency messages',
			'Acting as meeting points where contest stations call CQ'
		],
		correct: 0,
		explain:
			'A beacon sends its call sign over and over from a known place. If you can hear it, the band is open on that path right now: a live propagation check.'
	},
	{
		id: 'bp-beacon-freq',
		type: 'gen',
		difficulty: 2,
		block: 'beacons',
		generate: (r) => {
			const right = r.pick([14.1, 18.11, 21.15, 24.93, 28.2, 28.22, 144.42, 144.47]);
			const pool = [14.11, 14.2, 14.09, 18.15, 21.2, 24.95, 28.3, 144.3, 144.6].filter((f) => !inBeacon(f));
			return {
				type: 'mc',
				prompt: 'Which of these frequencies is inside a <b>beacon-exclusive</b> segment, where you must not transmit?',
				...choicesFrom(
					r,
					`${mhz(right)} MHz`,
					pool.map((f) => `${mhz(f)} MHz`)
				),
				explain: `${mhz(right)} MHz. The beacon segments: 14.099–14.101, 18.109–18.111, 21.149–21.151, 24.929–24.931, 28.190–28.225 and 144.400–144.490 MHz. The HF ones are only 2 kHz wide, except the wider 10 m zone.`
			};
		}
	},
	{
		id: 'bp-beacon-cq',
		type: 'mc',
		difficulty: 3,
		block: 'beacons',
		prompt: 'Late at night, 14.100 MHz sounds completely quiet. May you call CQ there in CW?',
		choices: [
			'No: it is a beacon frequency, so move away from it',
			'Yes: CW is allowed anywhere in a band',
			'Yes, if you first ask whether the frequency is in use and nobody answers',
			'Yes, as long as you use low power (QRP)'
		],
		correct: 0,
		explain:
			'14.099–14.101 MHz is reserved for beacons. “CW anywhere” has exceptions, and beacon segments are one. A quiet beacon frequency just means the band is closed on that path, which is exactly what beacon listeners want to find out. Low power doesn’t make it OK.'
	},
	{
		id: 'bp-beacon-who',
		type: 'mc',
		difficulty: 2,
		block: 'beacons',
		prompt: 'Who may transmit on a beacon frequency?',
		choices: [
			'Only authorised beacons of a recognised beacon group',
			'Any licensed amateur, as long as they send only CW at low power',
			'Any station taking part in a contest that weekend',
			'Anyone, for no more than ten minutes at a time'
		],
		correct: 0,
		explain:
			'You need special authorisation (in Ireland from ComReg) and membership of a recognised beacon group such as the International Beacon Project. Everyone else keeps off.'
	},

	// ── emergency centres of activity (section B3) ────────────────────────
	{
		id: 'bp-emerg-80',
		type: 'mc',
		difficulty: 1,
		block: 'emergency',
		section: 'B3',
		prompt: 'Which frequency is used in Ireland as the emergency centre of activity on 80 m?',
		choices: ['3.660 MHz', '3.690 MHz', '3.735 MHz', '3.760 MHz'],
		correct: 0,
		explain:
			'In Ireland it is 3.660 MHz. The IARU Region 1 plan lists 3.760 MHz, but Ireland uses its own value. 3.690 MHz is the SSB QRP centre and 3.735 MHz the image centre.'
	},
	{
		id: 'bp-emerg-match',
		type: 'match',
		difficulty: 2,
		block: 'emergency',
		section: 'B3',
		prompt: 'Match each band with the emergency centre of activity used in Ireland.',
		pairs: [
			['80 m', '3.660 MHz'],
			['40 m', '7.115 MHz'],
			['20 m', '14.300 MHz'],
			['17 m', '18.160 MHz'],
			['15 m', '21.360 MHz']
		],
		explain: 'The three to know by heart: 3.660 (80 m) and 7.115 (40 m), both Irish choices, and 14.300 (20 m). 18.160 and 21.360 MHz come from the IARU Region 1 plan.'
	},
	{
		id: 'bp-emerg-use',
		type: 'mc',
		difficulty: 2,
		block: 'emergency',
		section: 'B3',
		prompt: 'May you use an emergency centre of activity for an ordinary contact?',
		choices: [
			'Yes, if you listen first and no emergency is in the news',
			'Never: they are reserved for emergency traffic only',
			'Only after asking the national emergency network for permission',
			'Yes, at any time: no special care is needed there'
		],
		correct: 0,
		explain:
			'Emergency centres are not reserved. Listen carefully before you transmit, and if a well-publicised emergency is in progress, keep off them completely. If in doubt, avoid them.'
	},
	{
		id: 'bp-emerg-range',
		type: 'gen',
		difficulty: 2,
		block: 'emergency',
		section: 'B3',
		generate: (r) => {
			const c = r.pick([3.66, 7.115, 14.3]);
			const range = (a: number, b: number) => `${mhz(a)}–${mhz(b)} MHz`;
			return {
				type: 'mc',
				prompt: `Emergency traffic may be found near, not exactly on, a centre of activity. Around <b>${mhz(c)} MHz</b>, which range should you treat as the emergency zone?`,
				choices: [range(c - 0.02, c + 0.02), range(c - 0.002, c + 0.002), range(c - 0.2, c + 0.2), range(c, c + 0.02)],
				correct: 0,
				explain: `±20 kHz = ±0.020 MHz: ${mhz(c)} − 0.020 = ${mhz(c - 0.02)} and ${mhz(c)} + 0.020 = ${mhz(c + 0.02)} MHz. ±0.002 MHz is only ±2 kHz and ±0.2 MHz would be ±200 kHz (decimal slips), and the zone stretches both ways, not just upwards.`
			};
		}
	},
	{
		id: 'bp-emerg-bands',
		type: 'gen',
		difficulty: 2,
		block: 'emergency',
		section: 'B3',
		generate: (r) => {
			const right = r.pick(['80 m', '40 m', '20 m', '17 m', '15 m', '4 m', '2 m', '70 cm']);
			return {
				type: 'mc',
				prompt: 'In Ireland, which of these bands contains an emergency centre of activity?',
				...choicesFrom(r, right, ['160 m', '60 m', '30 m', '12 m', '10 m', '6 m']),
				explain: `${right}. Bands with emergency centres: 80, 40, 20, 17 and 15 m on HF, plus 4 m, 2 m and 70 cm. None on 160, 60, 30, 12, 10 or 6 m.`
			};
		}
	},
	{
		id: 'bp-emerg-publicised',
		type: 'mc',
		difficulty: 3,
		block: 'emergency',
		section: 'B3',
		prompt: 'A major flood is in the news and emergency nets are running on 40 m. You had planned a chat on 7.120 MHz. What should you do?',
		choices: [
			'Move so that your whole signal is outside 7.095–7.135 MHz',
			'Go ahead if 7.120 MHz sounds quiet',
			'Go ahead, but with low power',
			'Move up to 7.125 MHz, which is clear of the emergency frequency'
		],
		correct: 0,
		explain:
			'During a well-publicised emergency, keep the whole zone clear: 7.115 MHz ± 20 kHz is 7.095–7.135 MHz. 7.120 and 7.125 MHz are both inside it. Your whole signal must be outside, not just the dial: on LSB a dial at 7.137 MHz would still put voice down to 7.134 MHz. Quiet doesn’t mean unused, and low power still interferes.'
	}
]);
