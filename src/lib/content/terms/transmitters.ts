import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	ALC: {
		full: 'Automatic level control',
		note: 'A feedback loop from a transmitter’s power amplifier that turns the drive down when the amplifier is pushed too hard.'
	},
	VCO: {
		full: 'Voltage-controlled oscillator',
		note: 'An oscillator whose frequency follows a control voltage: change the voltage, change the frequency.'
	},
	'USB port': {
		full: 'Universal Serial Bus',
		note: 'The everyday plug and cable for connecting gadgets to a computer. Nothing to do with the upper sideband!'
	}
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	P_PEP: {
		sym: 'P PEP',
		name: 'Peak envelope power: the power averaged over one RF cycle at the highest crest of the signal',
		unit: 'watts (W)'
	},
	D_mode: {
		sym: 'D mode',
		name: 'Modulation duty factor: the mode’s duty cycle as a decimal (20 % → 0.2)',
		unit: 'a plain number from 0 to 1'
	},
	D_op: {
		sym: 'D op',
		name: 'Operational duty factor: the share of the averaging time you actually transmit, as a decimal',
		unit: 'a plain number from 0 to 1'
	},
	f_VFO: {
		sym: 'f VFO',
		name: 'VFO frequency: the oscillator you tune, which sets the output frequency',
		unit: 'megahertz (MHz)'
	}
};
