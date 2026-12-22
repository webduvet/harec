/**
 * Interference "cases" for the EMC module: used by the InterferenceDetective widget and by the
 * diagnosis questions in the bank, so both always agree. All stories are invented.
 *
 * Every case sorts all eight tools into exactly one of three groups:
 * - `good`: a real cure;
 * - `why`: clearly no use here (the bank uses these as wrong answers);
 * - `partly`: helps a little or proves the link, but isn't the cure (the widget explains; the bank never
 *   offers these, so no question has two defensible answers).
 */

export type Cause = 'breakthrough' | 'spurious' | 'common-mode' | 'not-me';
export type Tool = 'ferrites' | 'victim-filter' | 'tx-filter' | 'drive' | 'rise' | 'cm-fix' | 'move' | 'gadget';

/** Worded by route and root, so that each case fits exactly one. */
export const CAUSES: Record<Cause, { short: string; long: string }> = {
	breakthrough: {
		short: 'Breakthrough',
		long: 'Breakthrough: my clean signal arrives through the air at a device that isn’t immune enough'
	},
	spurious: {
		short: 'Spurious emissions',
		long: 'Spurious emissions: my transmitter is putting out signals on frequencies where it shouldn’t'
	},
	'common-mode': {
		short: 'Common-mode current',
		long: 'Common-mode current: RF is flowing back along the outside of my own feeder and cables'
	},
	'not-me': {
		short: 'Not my transmitter',
		long: 'Not my transmitter: I’m the victim of someone else’s noise'
	}
};
export const CAUSE_ORDER: Cause[] = ['breakthrough', 'spurious', 'common-mode', 'not-me'];

export const TOOLS: Record<Tool, string> = {
	ferrites: 'Ferrite chokes on the victim’s leads',
	'victim-filter': 'A filter at the victim’s aerial input',
	'tx-filter': 'A filter at my transmitter (low-pass on HF, band-pass on VHF/UHF)',
	drive: 'Turn down my mic gain or drive',
	rise: 'Lengthen my CW rise time to 4–6 ms',
	'cm-fix': 'Stop the common-mode current: choke on the feeder, RF earth, braid earthed at the house entry',
	move: 'Move my antenna further away, or stop aiming the beam at them',
	gadget: 'Ask them to switch the suspect gadget off to confirm, then fit ferrites or a better-made one'
};
export const TOOL_ORDER: Tool[] = ['ferrites', 'victim-filter', 'tx-filter', 'drive', 'rise', 'cm-fix', 'move', 'gadget'];

/** A tool name inside a sentence: only the first letter drops to lower case, so CW, VHF and RF stay as they are. */
export const toolInText = (t: Tool) => TOOLS[t][0].toLowerCase() + TOOLS[t].slice(1);

export interface EmcCase {
	id: string;
	title: string;
	/** the complaint, one or two sentences */
	story: string;
	/** what investigating turns up, one clue per button */
	clues: [string, string, string];
	cause: Cause;
	/** fixes that cure it */
	good: Tool[];
	/** why a wrong fix fails (at least three per case: the bank's wrong answers) */
	why: Partial<Record<Tool, string>>;
	/** fixes that help a little but aren't the cure (never offered as wrong answers) */
	partly: Partial<Record<Tool, string>>;
	/** the verdict, shown once solved */
	verdict: string;
}

const NOT_TX = 'Your transmitter isn’t involved: the noise is there while you only listen.';
const LESS_POWER_BREAKTHROUGH =
	'Your signal is already clean, so turning down the drive only works by cutting your power. That weakens the field and proves the link to you, but you’d be stuck at low power for good. Make the device tougher, or put distance between you.';

export const CASES: EmcCase[] = [
	{
		id: 'speakers',
		title: 'The crackling speakers',
		story: 'Your neighbour’s computer speakers crackle in time with your voice whenever you talk on 40 m SSB.',
		clues: [
			'It is much worse at 100 W than at 10 W.',
			'Their FM radio in the same room is perfectly fine.',
			'A friend checked your signal on an analyser: clean, no splatter, no harmonics.'
		],
		cause: 'breakthrough',
		good: ['ferrites', 'move'],
		why: {
			'tx-filter': 'Your 7 MHz signal passes straight through a low-pass filter. It’s your wanted signal they pick up, not junk.',
			'victim-filter': 'Speakers have no aerial input. The RF gets in through their long leads, which act as an antenna.',
			rise: 'You’re on SSB, not CW, and your signal is already clean.',
			gadget: 'The speakers aren’t making noise of their own: they’re reacting to you.'
		},
		partly: {
			drive: LESS_POWER_BREAKTHROUGH,
			'cm-fix': 'A tidy feeder is always worth having, but here the speaker leads are picking up your antenna’s own clean signal through the air.'
		},
		verdict:
			'Breakthrough. Your signal is clean, but the speaker leads act as an antenna and the amplifier inside turns your RF into crackles. Ferrite chokes on the leads (or more distance) make the speakers tougher.'
	},
	{
		id: 'fm-radios',
		title: 'Voices on the FM radio',
		story: 'Radios all over a town 30 km away hear your voice on 106.0 MHz in the FM broadcast band whenever you’re on 21.2 MHz.',
		clues: [
			'106.0 is exactly 5 × 21.2.',
			'You recently added a second-hand amplifier with no output filter, and you drive it hard.',
			'A friend’s receiver tuned to 106.0 MHz hears you loud and clear.'
		],
		cause: 'spurious',
		good: ['tx-filter'],
		why: {
			ferrites: 'You can’t fit ferrites to every radio in a town, and they’re not at fault: there really is a signal on their frequency.',
			'victim-filter': 'Your signal is actually on 106.0 MHz. No filter at the radio can keep out a signal on the very frequency it’s tuned to.',
			move: 'They’re 30 km away. The harmonic is being transmitted along with your signal: it has to be stopped at the source.',
			'cm-fix': 'The trouble is what your amplifier makes, not current on the feeder.',
			rise: 'This is about harmonics from an overdriven amplifier, not CW keying.',
			gadget: 'The radios aren’t making any noise: they’re hearing your harmonic on their own frequency.'
		},
		partly: {
			drive: 'Backing off the drive lowers the harmonic, but your amplifier has no output filter, so some still goes out. It needs the filter.'
		},
		verdict:
			'Spurious emissions: the 5th harmonic of 21.2 MHz. Back off the drive and put a 30 MHz low-pass filter after the amplifier. Spurious emissions must be fixed at the transmitter.'
	},
	{
		id: 'clicks',
		title: 'Clicks up and down the band',
		story: 'Stations up to 2 kHz either side of you hear loud clicks whenever you send CW on 20 m.',
		clues: [
			'Your rig’s rise-time menu is set to 1 ms.',
			'The amplifier isn’t overdriven: the drive is set sensibly.',
			'On a waterfall your signal throws out a horizontal splash at every key press.'
		],
		cause: 'spurious',
		good: ['rise'],
		why: {
			'tx-filter': 'The clicks sit within 2 kHz of 14 MHz. A 30 MHz low-pass filter lets them straight through.',
			ferrites: 'The other stations are hearing a real signal on their frequency. Nothing at their end can remove it.',
			'victim-filter': 'The clicks land right on the other stations’ frequencies. No filter at their end can tell them apart from the signals they want.',
			move: 'The clicks are part of your transmitted signal: they go wherever your signal goes.',
			'cm-fix': 'Common-mode current doesn’t make your signal wider.',
			gadget: 'No gadget is involved: the clicks come from your own keying.'
		},
		partly: {
			drive: 'The drive is already sensible. Less power makes the clicks a little quieter, but they’re still there: the sharp keying edges are the problem.'
		},
		verdict: 'Key clicks, a spurious emission. The keying edges are too sharp. Set the rise and fall times to 4–6 ms and the signal shrinks back to about 150 Hz.'
	},
	{
		id: 'bite',
		title: 'The microphone bites',
		story: 'When you transmit on 40 m your own mouse freezes, and your lip tingles on the metal microphone.',
		clues: [
			'The antenna is an end-fed half-wave, fed right outside the shack window.',
			'There is no RF earth.',
			'It’s much worse on some bands than on others.'
		],
		cause: 'common-mode',
		good: ['cm-fix'],
		why: {
			'tx-filter': 'Harmonics aren’t the problem. Your own wanted signal is coming back into the shack on the outside of the coax.',
			'victim-filter': 'Your mouse and microphone have no aerial input. The RF reaches them along the outside of your own coax.',
			rise: 'Keying has nothing to do with it: RF is flowing onto the outside of your own coax.',
			gadget: 'Your own gear is the victim of your own RF: no outside gadget is involved.'
		},
		partly: {
			ferrites: 'Ferrites on the mouse lead would help the PC, but your lip would still tingle. Stop the current itself.',
			drive: 'Less power makes the bite smaller, which proves the link, but the current is still on the outside of the coax. Stop it there.',
			move: 'Moving the feed point away from the shack helps a little, but with no RF earth the coax braid still carries RF indoors.'
		},
		verdict:
			'Common-mode current. An end-fed wire needs a good RF earth; without one, the coax braid becomes part of the antenna and carries RF into the shack. Add the RF earth and a choke, and earth the braid where it enters the house.'
	},
	{
		id: 'pir',
		title: 'The flashing security light',
		story: 'Next door’s security light switches on whenever your new beam antenna points at their house on 14 MHz.',
		clues: [
			'It’s an old passive infrared (PIR) sensor, older than the EMC rules.',
			'It never happens with the beam turned away.',
			'Your signal is clean on an analyser.'
		],
		cause: 'breakthrough',
		good: ['move', 'ferrites'],
		why: {
			'tx-filter': 'Your 14 MHz signal is clean and passes straight through the filter. The sensor is reacting to that.',
			rise: 'The sensor reacts to your signal’s strength, not to how it is keyed.',
			'victim-filter': 'A security light has no aerial input to filter.',
			'cm-fix': 'The sensor reacts to the beam’s own field through the air, not to current on your feeder.',
			gadget: 'The light isn’t making noise: it is reacting to your field.'
		},
		partly: { drive: LESS_POWER_BREAKTHROUGH },
		verdict:
			'Breakthrough. An old PIR sensor has very sensitive electronics and little immunity, so a strong HF field can set it off. Don’t aim the beam at their house; ferrites on its leads can help too.'
	},
	{
		id: 'wide-ssb',
		title: 'The wide voice',
		story: 'Stations 5 kHz away complain that your SSB sounds wide, harsh and distorted on their frequency.',
		clues: [
			'Your mic gain is turned up to maximum.',
			'The ALC meter is slammed hard on every word.',
			'On a waterfall your signal looks about 8 kHz wide.'
		],
		cause: 'spurious',
		good: ['drive'],
		why: {
			'tx-filter': 'Splatter sits right beside your frequency, well below 30 MHz. A low-pass filter lets it through.',
			ferrites: 'They are hearing a real signal on their frequency. Nothing at their end can remove it.',
			'victim-filter': 'The splatter lands on their own frequency. A filter at their end can’t separate it from the station they want.',
			move: 'The splatter is part of what you transmit: moving the antenna doesn’t narrow it.',
			rise: 'Rise time is about CW keying. You’re talking on SSB.',
			'cm-fix': 'Common-mode current doesn’t make your signal wider.',
			gadget: 'No gadget is involved: the splatter is in your own signal.'
		},
		partly: {},
		verdict: 'Splatter from overdrive. Turn the mic gain down until the ALC barely moves: a clean SSB signal is about 2.7 kHz wide.'
	},
	{
		id: 'led',
		title: 'The evening buzz',
		story: 'Every evening a loud buzz covers 80 m and 40 m in your receiver.',
		clues: [
			'It starts when next door’s new LED garden lights come on.',
			'It is there even with your transmitter switched off.',
			'A portable radio picks it up loudest near their garden wall.'
		],
		cause: 'not-me',
		good: ['gadget'],
		why: {
			'tx-filter': NOT_TX,
			drive: NOT_TX,
			rise: NOT_TX,
			'victim-filter': 'The buzz sits on the same bands as the signals you want. A filter at your receiver can’t let one through and stop the other.',
			ferrites: 'The buzz comes in through your antenna along with the stations you want, so chokes on your own leads can’t remove it.'
		},
		partly: {
			'cm-fix': 'A clean feeder stops your coax picking up extra noise on its way in, but the source is still their lights.',
			move: 'Moving your antenna away from their wall may help a little, but it doesn’t deal with the source.'
		},
		verdict: 'You’re the victim. Poorly designed LED lighting can spray noise across the bands. Politely confirm it, then ferrites or a better-made light cure it.'
	},
	{
		id: 'solar',
		title: 'Sunny-day noise',
		story: 'Since the house across the road got solar panels, 20 m is full of noise on sunny days.',
		clues: ['The noise is gone at night.', 'It’s the same whether or not you transmit.', 'A portable radio finds it strongest near their inverter.'],
		cause: 'not-me',
		good: ['gadget'],
		why: {
			'tx-filter': 'A filter on your transmitter can’t clean up somebody else’s noise.',
			drive: NOT_TX,
			rise: NOT_TX,
			'victim-filter': 'The noise sits on the same band you are listening to. A filter at your receiver can’t let your contacts through and stop it.',
			ferrites: 'The noise comes in through your antenna along with the stations you want, so chokes on your own leads can’t remove it.'
		},
		partly: {
			move: 'Moving your antenna might help a little, but it doesn’t deal with the source.',
			'cm-fix': 'A clean feeder stops your coax picking up extra noise on its way in, but the source is still their inverter.'
		},
		verdict: 'You’re the victim. Solar inverters and optimisers can be noisy. Politely confirm it, then ferrites or a better-made unit can cure it.'
	},
	{
		id: 'tv',
		title: 'The broken-up TV',
		story: 'Your neighbour’s TV picture breaks up when you transmit on 2 m, but only while its rooftop aerial is plugged in.',
		clues: [
			'Unplug the aerial and the problem stops.',
			'Your signal is clean on an analyser.',
			'Their aerial points straight at your 2 m antenna.'
		],
		cause: 'breakthrough',
		good: ['victim-filter', 'ferrites', 'move'],
		why: {
			'tx-filter': 'A band-pass filter keeps your signal clean, but it already is. Your clean 145 MHz signal is swamping the TV’s input.',
			rise: 'Keying has nothing to do with it: the TV is overloaded by your signal’s strength.',
			'cm-fix': 'The RF enters through the TV’s aerial, not along your feeder.',
			gadget: 'The TV is reacting to you, not making noise of its own.'
		},
		partly: { drive: LESS_POWER_BREAKTHROUGH },
		verdict:
			'Breakthrough through the aerial input. A filter in the TV’s aerial lead keeps your strong signal out; a ferrite choke on that lead stops RF riding in on its outside, and more distance helps too.'
	},
	{
		id: 'gadgets',
		title: 'Dead key fobs',
		story: 'Car key fobs and wireless doorbells around you fail whenever you’re on 144.5 MHz. A friend’s analyser across town sees a signal on 433.5 MHz.',
		clues: ['433.5 is exactly 3 × 144.5.', 'Your old 2 m amplifier has no output filter.', 'Gadgets several streets away are affected too.'],
		cause: 'spurious',
		good: ['tx-filter'],
		why: {
			ferrites: 'You can’t fix every gadget in the area, and they aren’t at fault: there really is a signal on their frequency.',
			'victim-filter': 'Your harmonic sits right on 433.5 MHz, the frequency the gadgets use. They can’t filter it out.',
			move: 'The harmonic is part of what you transmit: it reaches streets away wherever the antenna is.',
			rise: 'This is a harmonic, not a keying problem.',
			'cm-fix': 'The trouble is what your amplifier makes, not current on your feeder.',
			gadget: 'The gadgets aren’t making any noise: they’re hearing your harmonic on their own frequency.'
		},
		partly: {
			drive: 'Backing off the drive may lower the harmonic a little, but an amplifier with no output filter always makes some. It needs the filter.'
		},
		verdict: 'Spurious emissions: the 3rd harmonic of 144.5 MHz lands in the 433 MHz band used by gadgets. Fit a 2 m band-pass filter after the amplifier.'
	}
];

/** The detective's fixed opening cases, in this order: one of each cause. */
export const OPENING = ['speakers', 'fm-radios', 'led', 'bite'];
