import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	SWR: {
		full: 'Standing wave ratio',
		note: 'How well the load matches the feeder: the highest voltage along the line divided by the lowest. 1:1 is a perfect match.'
	},
	VSWR: { full: 'Voltage standing wave ratio', note: 'The full name of SWR: the highest voltage along the line divided by the lowest.' },
	ATU: {
		full: 'Antenna tuning unit',
		note: 'A box of adjustable coils and capacitors that makes the antenna system look like 50 Ω to the transmitter. Also called an antenna matching unit or tuner.'
	}
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	Z_0: { sym: 'Z₀', name: 'Characteristic impedance of the line: its own ratio of voltage to current for a wave travelling along it', unit: 'ohms (Ω)' },
	R_load: { sym: 'R load', name: 'Resistance of the load at the end of the line, for example an antenna’s feed point (no reactance)', unit: 'ohms (Ω)' },
	K: { sym: 'K', name: 'Velocity factor: the speed of a wave in the line as a fraction of the speed of light', unit: 'a plain number between 0 and 1' },
	v_line: { sym: 'v line', name: 'Speed of the wave inside the line', unit: 'metres per second (m/s)' },
	ell_cable: { sym: 'ℓ cable', name: 'Physical length of cable to cut', unit: 'metres (m)' },
	SWR: { sym: 'SWR', name: 'Standing wave ratio: highest voltage along the line ÷ lowest', unit: 'a plain number, 1 or more (written 2:1)' },
	P_fwd: { sym: 'P fwd', name: 'Forward power: travelling from the transmitter towards the antenna', unit: 'watts (W)' },
	P_ref: { sym: 'P ref', name: 'Reflected power: travelling back from the antenna towards the transmitter', unit: 'watts (W)' },
	P_net: {
		sym: 'P net',
		name: 'Net power: forward minus reflected. What really goes into the feeder, and on to the antenna apart from the feeder’s loss',
		unit: 'watts (W)'
	}
};
