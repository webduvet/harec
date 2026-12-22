import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	LC: { full: 'Inductor (L) and capacitor (C)', note: 'A coil and a capacitor working together: a tuned (resonant) circuit.' },
	RC: { full: 'Resistor (R) and capacitor (C)', note: 'A simple filter made from a resistor and a capacitor.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	L: { sym: 'L', name: 'Inductance of a coil', unit: 'henrys (H); radio coils are usually microhenries (µH)' },
	C: { sym: 'C', name: 'Capacitance of a capacitor', unit: 'farads (F); usually µF, nF or pF' },
	X_L: { sym: 'X L', name: 'Inductive reactance: how strongly a coil opposes AC', unit: 'ohms (Ω)' },
	X_C: { sym: 'X C', name: 'Capacitive reactance: how strongly a capacitor opposes AC', unit: 'ohms (Ω)' },
	X: { sym: 'X', name: 'Total reactance, X L − X C: positive means inductive, negative means capacitive', unit: 'ohms (Ω)' },
	Z: { sym: 'Z', name: 'Impedance: resistance and reactance together, the total opposition to AC', unit: 'ohms (Ω)' },
	f_res: { sym: 'f res', name: 'Resonant frequency: where X L and X C are equal and cancel', unit: 'hertz (Hz)' },
	pi: { sym: 'π (pi)', name: 'Pi: the number of times a circle’s diameter fits round its edge', unit: 'about 3.14, a plain number' },
	L_eq: { sym: 'L eq', name: 'Equivalent inductance: one coil that could replace the whole group', unit: 'henrys (H)' },
	L_1: { sym: 'L1', name: 'Inductance of the first coil', unit: 'henrys (H)' },
	L_2: { sym: 'L2', name: 'Inductance of the second coil', unit: 'henrys (H)' },
	L_3: { sym: 'L3', name: 'Inductance of the third coil', unit: 'henrys (H)' },
	C_eq: { sym: 'C eq', name: 'Equivalent capacitance: one capacitor that could replace the whole group', unit: 'farads (F)' },
	C_1: { sym: 'C1', name: 'Capacitance of the first capacitor', unit: 'farads (F)' },
	C_2: { sym: 'C2', name: 'Capacitance of the second capacitor', unit: 'farads (F)' },
	C_3: { sym: 'C3', name: 'Capacitance of the third capacitor', unit: 'farads (F)' }
};
