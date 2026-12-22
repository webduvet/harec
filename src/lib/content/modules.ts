import type { Section } from '#lib/quiz/types';

export type Part = 'A' | 'B';

export interface ModuleMeta {
	slug: string;
	/** chapter(s) of the IRTS HAREC Study Guide (4th ed.) this module covers */
	chapters: string;
	title: string;
	part: Part;
	sections: Section[];
	/** step in the suggested journey (interleaves technical and rules, like a classroom course) */
	step: number;
	/** modules whose knowledge this one leans on: earlier questions may come back in its quiz */
	buildsOn: string[];
	icon: IconName;
	blurb: string;
	/** topics covered, shown on the card before the module is written */
	topics: string[];
	ready: boolean;
}

export type IconName =
	| 'bolt'
	| 'resistor'
	| 'sine'
	| 'chip'
	| 'wave'
	| 'coil'
	| 'db'
	| 'transistor'
	| 'mod'
	| 'tx'
	| 'rx'
	| 'coax'
	| 'antenna'
	| 'globe'
	| 'meter'
	| 'shield'
	| 'safety'
	| 'law'
	| 'licence'
	| 'abc'
	| 'band'
	| 'q'
	| 'sos'
	| 'chat';

export const MODULES: ModuleMeta[] = [
	// ── Part A · Technical ─────────────────────────────────────────────
	{
		slug: 'electricity',
		chapters: '3',
		title: 'Electricity: Current, Voltage & Power',
		part: 'A',
		sections: ['A3'],
		step: 1,
		buildsOn: [],
		icon: 'bolt',
		blurb: 'Electrons on the move: units and prefixes, Ohm’s law, power, and how long your battery will last.',
		topics: ['Charge & current', 'Units & metric prefixes', 'emf & voltage', 'Series & parallel', 'Resistance', 'Ohm’s law', 'Power & energy'],
		ready: true
	},
	{
		slug: 'resistors',
		chapters: '4',
		title: 'Resistors in Circuits',
		part: 'A',
		sections: ['A4'],
		step: 4,
		buildsOn: ['electricity'],
		icon: 'resistor',
		blurb: 'Read circuit diagrams, pick a safe power rating, and tame series, parallel and mixed networks. Plus the voltage divider.',
		topics: ['Tolerance & values', 'Symbols', 'Power rating', 'Series', 'Parallel', 'Networks', 'Voltage divider', 'Solving a circuit'],
		ready: true
	},
	{
		slug: 'ac-signals',
		chapters: '5',
		title: 'AC & Sine Waves',
		part: 'A',
		sections: ['A3'],
		step: 6,
		buildsOn: ['electricity'],
		icon: 'sine',
		blurb: 'Where the sine wave comes from, frequency and wavelength, peak vs rms, phase, harmonics, and the carrier.',
		topics: ['The sine wave', 'Period & frequency', 'Wavelength', 'Peak, rms, peak-to-peak', 'Mains', 'Phase', 'Harmonics', 'The carrier'],
		ready: true
	},
	{
		slug: 'dsp-sdr',
		chapters: '6',
		title: 'Digital Signals & SDR',
		part: 'A',
		sections: ['A3', 'A4'],
		step: 7,
		buildsOn: ['ac-signals'],
		icon: 'chip',
		blurb: 'Waves built from harmonics, time vs frequency domain and the FFT, sampling and aliasing, bits and levels, DDS, and software-defined radio.',
		topics: ['Non-sinusoidal signals', 'Time & frequency domain', 'FFT', 'DSP', 'Sampling & Nyquist', 'Quantisation', 'DAC & DDS', 'SDR & waterfalls'],
		ready: true
	},
	{
		slug: 'radio-waves',
		chapters: '7',
		title: 'Radio Waves & the Spectrum',
		part: 'A',
		sections: ['A3'],
		step: 8,
		buildsOn: ['ac-signals'],
		icon: 'wave',
		blurb: 'What a radio wave is made of, how an antenna launches it, why it fades with distance, which way it points, and where it sits in the spectrum: LF to UHF and beyond.',
		topics: ['Electromagnetic radiation', 'Electric & magnetic fields', 'How a wave forms', 'E and H in a wave', 'Weaker with distance', 'Polarisation', 'The EM spectrum', 'ITU bands LF–UHF'],
		ready: true
	},
	{
		slug: 'resonance',
		chapters: '8',
		title: 'Inductors, Capacitors & Resonance',
		part: 'A',
		sections: ['A4'],
		step: 10,
		buildsOn: ['ac-signals', 'resistors'],
		icon: 'coil',
		blurb: 'Coils, capacitors and reactance; resonance and impedance; acceptors, rejectors and filters (LC and digital); Q, quartz crystals and oscillators.',
		topics: ['Inductors', 'Capacitors', 'Series & parallel L and C', 'Reactance', 'Lead & lag', 'Resonance & impedance', 'Acceptors & rejectors', 'Filters', 'Q & bandwidth', 'Crystals', 'Oscillators'],
		ready: true
	},
	{
		slug: 'decibels',
		chapters: '9',
		title: 'Decibels',
		part: 'A',
		sections: ['A3', 'A4', 'A5', 'A6'],
		step: 13,
		buildsOn: ['electricity'],
		icon: 'db',
		blurb: 'The radio amateur’s favourite unit: 3 dB doubles, 10 dB multiplies by ten. Gains and losses, voltage ratios, dBW and dBm, EIRP and ERP, S-units.',
		topics: ['Ratios & the bel', '3 dB and 10 dB', 'Gains & losses', 'Voltage ratios', 'dBW & dBm', 'Adding up a chain', 'EIRP, ERP & dBd', 'S-units'],
		ready: true
	},
	{
		slug: 'components',
		chapters: '10',
		title: 'Diodes, Transistors & Power Supplies',
		part: 'A',
		sections: ['A4'],
		step: 14,
		buildsOn: ['electricity', 'resistors', 'ac-signals', 'dsp-sdr', 'resonance', 'decibels'],
		icon: 'transistor',
		blurb: 'One-way diodes and transistors that steer big currents with small ones; valves and chips; how a power supply turns 230 V AC into a steady 13.8 V; amplifier classes A–C and what overdriving does.',
		topics: ['Diodes', 'Zener, LED & photodiode', 'BJT & FET', 'Valves & ICs', 'Transformers', 'Rectifiers', 'Smoothing & regulators', 'Switch-mode supplies', 'Amplifiers', 'Classes A–C', 'Distortion & IMD'],
		ready: true
	},
	{
		slug: 'modulation',
		chapters: '11',
		title: 'Modulation & Modes',
		part: 'A',
		sections: ['A5', 'A3'],
		step: 15,
		buildsOn: ['ac-signals', 'dsp-sdr', 'decibels', 'bandplans'],
		icon: 'mod',
		blurb: 'How voice and data ride on a carrier: sidebands, AM, SSB, FM, CW key clicks, baud and bits, RTTY, FT8 and PSK.',
		topics: ['Carrier & sidebands', 'AM & modulation depth', 'SSB', 'FM & Carson’s rule', 'CW & key clicks', 'Bits, symbols & baud', 'RTTY, FT8, PSK', 'Emission designators'],
		ready: true
	},
	{
		slug: 'transmitters',
		chapters: '12',
		title: 'Transmitters',
		part: 'A',
		sections: ['A5'],
		step: 16,
		buildsOn: ['modulation', 'components', 'decibels', 'resonance', 'dsp-sdr'],
		icon: 'tx',
		blurb: 'PEP, duty cycle and efficiency, then CW, SSB and FM transmitters stage by stage, ALC and data modes, SDR transmitters, transverters and the HF station.',
		topics: ['PEP & average power', 'Duty cycle', 'Efficiency & 50 Ω', 'CW TX', 'SSB TX & mixers', 'FM TX & multipliers', 'ALC & data modes', 'SDR TX', 'Transverters & HF station'],
		ready: true
	},
	{
		slug: 'receivers',
		chapters: '13',
		title: 'Receivers',
		part: 'A',
		sections: ['A5'],
		step: 18,
		buildsOn: ['modulation', 'resonance', 'transmitters', 'components'],
		icon: 'rx',
		blurb: 'How a radio pulls one faint station out of the crowd: the superhet, mixers and images, detectors, S-meters, SDR receivers, noise and overload.',
		topics: ['Superhet', 'Mixer & IF', 'Image frequency', 'Detectors', 'AGC, S-meter & squelch', 'SDR receivers', 'Sensitivity & noise', 'Overload & IMD'],
		ready: true
	},
	{
		slug: 'feedlines',
		chapters: '14',
		title: 'Transmission Lines & SWR',
		part: 'A',
		sections: ['A6'],
		step: 19,
		buildsOn: ['radio-waves', 'resonance', 'decibels'],
		icon: 'coax',
		blurb: 'Getting power to the antenna: coax and ladder line, loss, velocity factor, standing waves and SWR, ATUs, and baluns that stop RF in the shack.',
		topics: ['Characteristic impedance', 'Line loss', 'Velocity factor', 'Twin line & coax', 'Standing waves', 'SWR', 'ATU', 'Baluns & chokes'],
		ready: true
	},
	{
		slug: 'antennas',
		chapters: '15',
		title: 'Antennas',
		part: 'A',
		sections: ['A6'],
		step: 20,
		buildsOn: ['radio-waves', 'feedlines', 'decibels'],
		icon: 'antenna',
		blurb: 'Near and far fields, dipoles, end-feds, verticals, Yagis and dishes; patterns, polarisation, gain in dBi and dBd, EIRP and ERP.',
		topics: ['Near & far field', 'Half-wave dipole', 'EFHW & folded', 'Traps & multiband', 'Ground plane', 'Yagi & F/B', 'Patterns', 'dBi / dBd', 'EIRP / ERP'],
		ready: true
	},
	{
		slug: 'propagation',
		chapters: '16',
		title: 'Propagation',
		part: 'A',
		sections: ['A7'],
		step: 21,
		buildsOn: ['radio-waves', 'antennas', 'decibels', 'qcodes'],
		icon: 'globe',
		blurb: 'Sun, ionosphere, skip and MUF, plus the VHF tricks: Sporadic-E, ducting, meteors and the Moon.',
		topics: ['Solar cycle', 'Ionospheric layers', 'Radio horizon', 'Ground & sky wave', 'VHF/UHF modes', 'Fading', 'MUF & LUF'],
		ready: true
	},
	{
		slug: 'measurements',
		chapters: '17',
		title: 'Measurements',
		part: 'A',
		sections: ['A8'],
		step: 22,
		buildsOn: ['electricity', 'feedlines', 'transmitters', 'modulation', 'antennas'],
		icon: 'meter',
		blurb: 'Use a multimeter the right way, read SWR meters, scopes and spectrum analysers, sweep an antenna, and hunt faults with a dummy load.',
		topics: [
			'Multimeter',
			'Meter placement',
			'Meter errors',
			'SWR & power',
			'Oscilloscope',
			'RF envelope',
			'Spectrum analyser',
			'Frequency counter',
			'Field strength',
			'Antenna analyser',
			'Dummy load'
		],
		ready: true
	},
	{
		slug: 'emc',
		chapters: '18',
		title: 'Interference & EMC',
		part: 'A',
		sections: ['A2'],
		step: 23,
		buildsOn: ['transmitters', 'receivers', 'feedlines', 'antennas'],
		icon: 'shield',
		blurb: 'Why the neighbour’s speakers buzz: breakthrough, blocking or spurious, field strength, common-mode currents and chokes, filters, decoupling and earthing, overdrive, splatter and key clicks.',
		topics: ['Radiated & conducted', 'Breakthrough & immunity', 'Field strength', 'Common mode & chokes', 'Filters, decoupling & earthing', 'Harmonics & IMD', 'Splatter & key clicks', 'Spurious emissions', 'Interference detective'],
		ready: true
	},
	{
		slug: 'safety',
		chapters: '19',
		title: 'Safety',
		part: 'A',
		sections: ['A1'],
		step: 24,
		buildsOn: ['electricity', 'antennas', 'transmitters', 'components', 'licence'],
		icon: 'safety',
		blurb: 'Why current kills, RCDs and earthing, picking a fuse, high-voltage amplifiers, RF burns, masts and lightning, and keeping RF exposure within the limits.',
		topics: ['Electric shock', 'RCDs & earthing', 'Fuses', 'High voltage', 'Batteries & vehicles', 'RF burns', 'Masts & lightning', 'RF exposure', 'Your duties'],
		ready: true
	},
	// ── Part B · Rules, procedures, regulations ────────────────────────
	{
		slug: 'regulations',
		chapters: '20–21',
		title: 'ITU & CEPT Regulations',
		part: 'B',
		sections: ['B8', 'B9'],
		step: 2,
		buildsOn: [],
		icon: 'law',
		blurb: 'Who makes the radio rules: ITU Regions, what amateurs may say and to whom, primary and secondary bands, emission designators like J3E, identifying, and taking your licence abroad.',
		topics: ['ITU & IARU', 'ITU Regions', 'Amateur service', 'Permitted contacts', 'Primary/secondary', 'Emission designators', 'Identification', 'CEPT T/R 61-01 & HAREC', 'Operating abroad', 'Visitor prefixes'],
		ready: true
	},
	{
		slug: 'licence',
		chapters: '22',
		title: 'Your Licence & National Rules',
		part: 'B',
		sections: ['B10'],
		step: 3,
		buildsOn: ['regulations'],
		icon: 'licence',
		blurb: 'From exam to call sign, and the rules that come with it: guests and clubs, 28 days and 5 years, /M and /MM, the log in UTC, and the CE mark.',
		topics: ['Exam & licence classes', 'Licence conditions', 'Lifetime & changes', 'Guests, clubs & special events', '/M & /MM', 'Logbook & UTC', 'Station requirements', 'CE marking'],
		ready: true
	},
	{
		slug: 'phonetics-callsigns',
		chapters: '23–24',
		title: 'Phonetic Alphabet & Call Signs',
		part: 'B',
		sections: ['B1', 'B4'],
		step: 5,
		buildsOn: ['regulations', 'licence'],
		icon: 'abc',
		blurb: 'Alfa to Zulu and TREE, FIFE, NIN-er; then reading any call sign: prefix, digit, suffix, where it is from, and how yours changes on the move.',
		topics: ['Spelling alphabet', 'Saying numbers', 'Call sign structure', 'National prefixes', 'Irish call signs', 'Call signs on the move', 'Identification'],
		ready: true
	},
	{
		slug: 'bandplans',
		chapters: '25',
		title: 'Spectrum & Band Plans',
		part: 'B',
		sections: ['B5', 'B3'],
		step: 9,
		buildsOn: ['radio-waves', 'regulations', 'licence'],
		icon: 'band',
		blurb: 'Who decides where you may transmit, how to read a band plan, LSB vs USB at band edges, and the Irish band table: edges, status, power, contests, beacons and emergency centres.',
		topics: ['Licence vs band plan', 'Reading a band plan', 'The 80 m plan', 'LSB, USB & dial edges', 'Band edges & status', 'Contests & /MM', 'Power limits', 'Beacons', 'Emergency centres'],
		ready: true
	},
	{
		slug: 'qcodes',
		chapters: '26',
		title: 'Q-Codes & Abbreviations',
		part: 'B',
		sections: ['B2'],
		step: 11,
		buildsOn: ['phonetics-callsigns'],
		icon: 'q',
		blurb: 'QRZ? QTH? QSL! The shorthand that lets two operators with no common language have a QSO.',
		topics: ['Questions vs answers', 'Signal codes', 'Operating codes', 'Station codes', 'Abbreviations'],
		ready: true
	},
	{
		slug: 'emergency',
		chapters: '27',
		title: 'Distress & Emergency Comms',
		part: 'B',
		sections: ['B3'],
		step: 12,
		buildsOn: ['qcodes', 'bandplans'],
		icon: 'sos',
		blurb: 'SOS and MAYDAY, what to do when you hear a call for help, the emergency centres of activity, served agencies, nets, and your role as a volunteer.',
		topics: ['SOS & MAYDAY', 'Hearing a distress call', 'Emergency centres of activity', 'Emergency comms & the ITU', 'Served agencies', 'Nets', 'Your role'],
		ready: true
	},
	{
		slug: 'operating',
		chapters: '28–29',
		title: 'Code of Conduct & Operating',
		part: 'B',
		sections: ['B6', 'B7'],
		step: 17,
		buildsOn: ['qcodes', 'phonetics-callsigns', 'bandplans'],
		icon: 'chat',
		blurb:
			'Be a good neighbour on the bands: ham language, what not to say, finding a free frequency, calling CQ and answering, RST reports, pile-ups, and what to do about interference.',
		topics: [
			'Code of conduct',
			'Ham language',
			'What to talk about',
			'Taking turns',
			'Is this frequency in use?',
			'CQ, DX & skeds',
			'RST reports',
			'Pile-ups & contests',
			'Non-interference',
			'Reporting interference'
		],
		ready: true
	}
];

export const MODULE_BY_SLUG = new Map(MODULES.map((m) => [m.slug, m]));

export const JOURNEY = [...MODULES].sort((a, b) => a.step - b.step);

/** Official question counts per exam section (Irish HAREC paper, 30 + 30). */
export const BLUEPRINT: Record<Section, { title: string; count: number }> = {
	A1: { title: 'Safety', count: 5 },
	A2: { title: 'Interference & immunity', count: 4 },
	A3: { title: 'Electrical, electromagnetic & radio theory', count: 4 },
	A4: { title: 'Components & circuits', count: 3 },
	A5: { title: 'Transmitters & receivers', count: 4 },
	A6: { title: 'Antennas & transmission lines', count: 4 },
	A7: { title: 'Propagation', count: 4 },
	A8: { title: 'Measurements', count: 2 },
	B1: { title: 'Phonetic alphabet', count: 1 },
	B2: { title: 'Q-codes', count: 3 },
	B3: { title: 'Distress & emergency', count: 3 },
	B4: { title: 'Call signs', count: 3 },
	B5: { title: 'Spectrum & band plans', count: 4 },
	B6: { title: 'Social responsibility & conduct', count: 3 },
	B7: { title: 'Operating procedures', count: 5 },
	B8: { title: 'ITU regulations', count: 2 },
	B9: { title: 'CEPT regulations', count: 3 },
	B10: { title: 'National licence conditions', count: 3 }
};

export const EXAM = { questionsPerPart: 30, passPerPart: 18, minutes: 120 };

/** All modules transitively required by `slug` (closest first). */
export function prerequisites(slug: string): string[] {
	const out: string[] = [];
	const queue = [...(MODULE_BY_SLUG.get(slug)?.buildsOn ?? [])];
	while (queue.length) {
		const s = queue.shift()!;
		if (s === slug || out.includes(s)) continue;
		out.push(s);
		queue.push(...(MODULE_BY_SLUG.get(s)?.buildsOn ?? []));
	}
	return out;
}
