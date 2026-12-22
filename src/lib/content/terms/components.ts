import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	BJT: { full: 'Bipolar junction transistor', note: 'A three-layer transistor (NPN or PNP) in which a small base current controls a much bigger collector current.' },
	FET: { full: 'Field-effect transistor', note: 'A transistor controlled by the voltage on its gate. It draws almost no current from the signal driving it.' },
	MOSFET: { full: 'Metal–oxide–semiconductor field-effect transistor', note: 'The commonest kind of FET, used in computer chips and many modern RF power amplifiers.' },
	NPN: { full: 'Negative–positive–negative', note: 'A BJT made as a thin p-type layer between two n-type layers. Its emitter arrow points out.' },
	PNP: { full: 'Positive–negative–positive', note: 'A BJT made as a thin n-type layer between two p-type layers. Its emitter arrow points in.' },
	PIV: { full: 'Peak inverse voltage', note: 'The highest reverse voltage a diode can block. Go past it and the diode breaks down.' },
	IC: { full: 'Integrated circuit', note: 'Many transistors, diodes, resistors and capacitors made together on one small chip of silicon.' },
	PSU: { full: 'Power supply unit', note: 'Turns the AC mains into the steady low-voltage DC a radio runs on.' },
	SMPS: {
		full: 'Switched-mode power supply',
		note: 'Chops the supply on and off tens of thousands of times a second, so a tiny transformer will do. Light and efficient, but can make RF noise.'
	}
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	V_F: { sym: 'V F', name: 'Forward voltage: what a conducting diode keeps for itself', unit: 'volts (V); about 0.6–0.7 V for silicon' },
	I_B: { sym: 'I B', name: 'Base current: the small current into the base', unit: 'amperes (A); usually µA or mA' },
	I_C: { sym: 'I C', name: 'Collector current: the big current the transistor controls', unit: 'amperes (A); usually mA or A' },
	I_E: { sym: 'I E', name: 'Emitter current: everything that leaves by the emitter', unit: 'amperes (A)' },
	beta: { sym: 'β (beta)', name: 'Current gain: how many times bigger the collector current is than the base current', unit: 'a plain number, no unit' },
	N_p: { sym: 'N p', name: 'Number of turns on the primary (input) winding', unit: 'a plain number' },
	N_s: { sym: 'N s', name: 'Number of turns on the secondary (output) winding', unit: 'a plain number' },
	V_p: { sym: 'V p', name: 'Voltage across the primary winding', unit: 'volts (V)' },
	V_s: { sym: 'V s', name: 'Voltage across the secondary winding', unit: 'volts (V)' },
	I_p: { sym: 'I p', name: 'Current in the primary winding', unit: 'amperes (A)' },
	I_s: { sym: 'I s', name: 'Current in the secondary winding', unit: 'amperes (A)' },
	Z_p: { sym: 'Z p', name: 'Impedance on the primary side: what the source connected there sees', unit: 'ohms (Ω)' },
	Z_s: { sym: 'Z s', name: 'Impedance on the secondary side: the load connected there', unit: 'ohms (Ω)' },
	V_DC: { sym: 'V DC', name: 'The DC voltage on the smoothing capacitor, before any regulator', unit: 'volts (V)' }
};
