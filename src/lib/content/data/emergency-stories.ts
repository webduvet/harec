/**
 * Scripts and cards for the emergency widgets: the distress sorter, the two radio stories
 * (listening watch, storm shift), the volunteer's dilemmas and the everyday-vs-emergency sort.
 * Everything is fixed (no randomness), so server and browser render the same first state.
 */

// ── W1: which signal, if any? ───────────────────────────────────────

export type SignalPick = 'mayday' | 'sos' | 'voice-sos' | 'none';
export interface DistressCard {
	id: string;
	text: string;
	/** what you can transmit with */
	radio: string;
	mic: boolean;
	key: boolean;
	answer: 'mayday' | 'sos' | 'none';
	/** shown when the student gets it right */
	why: string;
}

export const SIGNAL_BUTTONS: { pick: SignalPick; label: string }[] = [
	{ pick: 'mayday', label: 'Say MAYDAY' },
	{ pick: 'sos', label: 'Send SOS by CW' },
	{ pick: 'voice-sos', label: 'Say “SOS” on voice' },
	{ pick: 'none', label: 'No distress signal' }
];

export const DISTRESS_CARDS: DistressCard[] = [
	{
		id: 'yacht',
		text: 'You and a friend are sailing 8 km offshore. A wave has smashed a hole in the hull, water is pouring in and there is no phone signal.',
		radio: 'HF radio, microphone only',
		mic: true,
		key: false,
		answer: 'mayday',
		why: 'Two lives in danger right now, and you can only talk: MAYDAY.'
	},
	{
		id: 'battery',
		text: 'Your car battery is flat in a supermarket car park. It’s raining, you’re late and you’re fed up.',
		radio: '2 m handheld, voice only',
		mic: true,
		key: false,
		answer: 'none',
		why: 'Annoying, but nobody’s life is in danger. Phone a friend or a breakdown service.'
	},
	{
		id: 'island',
		text: 'A storm has wrecked your camp on a remote island. A team-mate is badly hurt and unconscious, and there is no phone coverage. The microphone was lost in the storm.',
		radio: 'HF radio, Morse key only',
		mic: false,
		key: true,
		answer: 'sos',
		why: 'A life in danger, and CW is all you can send: SOS, as one unbroken pattern.'
	},
	{
		id: 'repeater',
		text: 'The club repeater suddenly goes silent in the middle of the evening net.',
		radio: '2 m handheld, voice only',
		mic: true,
		key: false,
		answer: 'none',
		why: 'A broken repeater is a nuisance, not a danger to anyone’s life. Tell the people who look after it.'
	},
	{
		id: 'hill',
		text: 'You’re hill-walking with no mobile coverage. Your partner has slipped, fallen 10 m down a gully and isn’t responding.',
		radio: '2 m handheld, voice only',
		mic: true,
		key: false,
		answer: 'mayday',
		why: 'Grave and imminent danger to life, on voice: MAYDAY.'
	},
	{
		id: 'contest',
		text: 'A contest station keeps calling right on top of your contact, and you can barely hear your friend.',
		radio: 'HF radio, microphone and key',
		mic: true,
		key: true,
		answer: 'none',
		why: 'Interference is irritating, but nobody’s life is at risk. Move frequency or be patient.'
	},
	{
		id: 'tide',
		text: 'You and two children are cut off by the tide on a cliff ledge. The water is still rising and your phone has no signal.',
		radio: '2 m handheld, voice only',
		mic: true,
		key: false,
		answer: 'mayday',
		why: 'Three lives in danger as the water rises: MAYDAY.'
	},
	{
		id: 'fire',
		text: 'An engine fire is spreading on a fishing boat far offshore, and the crew are about to abandon ship. The fire has melted the microphone.',
		radio: 'HF radio, Morse key only',
		mic: false,
		key: true,
		answer: 'sos',
		why: 'Lives in danger and only the key works: send SOS.'
	}
];

/** Feedback for a wrong pick on a card. */
export function signalHint(card: DistressCard, pick: SignalPick): string {
	if (card.answer === 'none')
		return pick === 'voice-sos'
			? 'Nobody’s life is in danger here, so no distress signal at all. And on voice the signal is MAYDAY anyway: SOS is only for CW.'
			: 'Nobody’s life is in danger. A distress signal is only for grave and imminent danger to life.';
	if (pick === 'none') return 'Someone’s life is in danger right now. This is exactly what a distress signal is for.';
	// with no microphone nothing can be said on voice, so never point that student towards MAYDAY
	if (card.answer === 'sos') return 'Your microphone is gone: you can only send CW. On CW the distress signal is SOS.';
	if (pick === 'voice-sos') return 'On voice the distress signal is MAYDAY. SOS is only sent by telegraphy (CW).';
	return 'You can only talk on this radio. On voice the distress signal is MAYDAY.';
}

// ── W2 and W7: radio stories ─────────────────────────────────────────

export type RuleId = 'listen' | 'write' | 'stay' | 'quiet' | 'ncs' | 'phone' | 'anycry';
export interface Rule {
	id: RuleId;
	text: string;
}
export interface Option {
	text: string;
	ok: boolean;
	why: string;
}
export type Speaker = 'you' | 'friend' | 'distress' | 'ncs' | 'station';
export type Step =
	/** a radio transmission; [[slot|words]] marks a detail the student can copy into the notepad */
	| { kind: 'line'; who: Speaker; call?: string; text: string; t: string; faint?: boolean }
	/** something that happens off the air */
	| { kind: 'narr'; text: string; t?: string }
	| { kind: 'decide'; prompt: string; topic: string; options: Option[]; rules?: RuleId[]; /** the term being asked about: no tooltip for it until answered */ asks?: string }
	| { kind: 'capture'; prompt: string; slots: string[]; rules?: RuleId[] };
export interface Slot {
	id: string;
	label: string;
}
export interface Scene {
	id: string;
	title: string;
	setting: string;
	/** small labels, e.g. the band and mode */
	chips: string[];
	/** notepad lines to fill in this scene */
	slots?: Slot[];
	steps: Step[];
	end: string;
}
export interface Story {
	id: string;
	rules?: Rule[];
	/** finish every scene (and tick every rule), or reach a first-try score */
	need?: number;
	scenes: Scene[];
}

/** The measures every licensed operator follows (§27.5, fn 442). */
export const MEASURES: Rule[] = [
	{ id: 'listen', text: 'Stop transmitting and listen' },
	{ id: 'write', text: 'Write down all you can hear' },
	{ id: 'stay', text: 'Stay until you know you can’t help, or someone else is' },
	{ id: 'quiet', text: 'Transmit only if you’re sure you can help' },
	{ id: 'ncs', text: 'Follow net control’s instructions' },
	{ id: 'phone', text: 'Phone 999 or 112 with what you heard' },
	{ id: 'anycry', text: 'Any cry for help counts, even “SOS” on voice' }
];

export const LISTENING_WATCH: Story = {
	id: 'listening-watch',
	rules: MEASURES,
	scenes: [
		{
			id: 'forty',
			title: 'Evening on 40 m',
			setting: 'You’re chatting with your friend Ciarán, EI4QRV, on 40 m. He’s talking, and you’re waiting for your turn.',
			chips: ['40 m', 'voice (SSB)', 'Ireland'],
			slots: [
				{ id: 'who', label: 'Who' },
				{ id: 'where', label: 'Where' },
				{ id: 'what', label: 'What’s wrong' },
				{ id: 'people', label: 'How many people' }
			],
			steps: [
				{ kind: 'line', who: 'friend', call: 'EI4QRV', t: '19:41', text: '…so that’s my news. How’s the new antenna? Over.' },
				{ kind: 'narr', t: '19:42', text: 'You pick up the microphone to reply. Before you press the button, a weak voice comes through.' },
				{ kind: 'line', who: 'distress', t: '19:42', faint: true, text: 'MAYDAY… MAYDAY… MAYDAY…' },
				{
					kind: 'decide',
					topic: 'MAYDAY before your reply',
					prompt: 'It’s your turn to talk, and a faint station is calling MAYDAY. What do you do?',
					rules: ['listen'],
					options: [
						{ text: 'Stay off the air and listen', ok: true, why: 'Right. A MAYDAY beats any chat. Keeping quiet gives the weak station a chance to be heard.' },
						{ text: 'Reply to Ciarán first: it only takes a moment', ok: false, why: 'Whatever you send now could cover the station in distress. Don’t transmit: listen.' },
						{ text: 'Move to another frequency so you’re out of the way', ok: false, why: 'Don’t leave: you may be the only one who heard it. Stay and listen.' },
						{ text: 'Ask Ciarán to stand by, then answer the MAYDAY', ok: false, why: 'Don’t transmit before you’re sure you can help. First, listen.' }
					]
				},
				{
					kind: 'line',
					who: 'distress',
					t: '19:43',
					faint: true,
					text: '…this is the yacht [[who|Sea Swallow]]… about [[where|12 km south of the harbour mouth]]… [[what|hull damaged, taking on water]]… [[people|three on board, one injured]]…'
				},
				{
					kind: 'capture',
					prompt: 'Write it all down. Tap each key detail in the log to copy it into your notepad.',
					slots: ['who', 'where', 'what', 'people'],
					rules: ['write']
				},
				{ kind: 'narr', t: '19:44', text: 'A minute passes. Nobody answers the yacht.' },
				{
					kind: 'decide',
					topic: 'Nobody answers',
					prompt: 'Nobody seems to be answering. You can’t rescue anyone yourself, but you could pass on what you heard. What now?',
					rules: ['stay', 'quiet', 'phone'],
					options: [
						{
							text: 'Leave: someone better qualified must have heard it',
							ok: false,
							why: 'You can still help: a phone call could get your notes to the Coast Guard. And nobody has answered, so you can’t be sure anyone else is helping.'
						},
						{ text: 'Call CQ to find a station that can help', ok: false, why: 'Your call could cover the yacht, or a station that can help. Transmit only when you’re sure you can help.' },
						{ text: 'Keep listening, and phone 999 or 112 with your notes', ok: true, why: 'Right. You stay off the air, you keep listening in case more comes through, and the emergency services get the details.' },
						{ text: 'Ask the yacht to repeat everything slowly', ok: false, why: 'Transmit only when you’re sure you can help. Your call could cover a station that can.' }
					]
				},
				{
					kind: 'line',
					who: 'ncs',
					call: 'EI7KLM',
					t: '19:46',
					text: 'This is EI7KLM, net control. I’m in touch with the Coast Guard about the yacht. All other stations, please stand by and keep this frequency clear.'
				},
				{
					kind: 'decide',
					topic: 'Net control speaks',
					prompt: 'Net control has taken charge. What do you do?',
					rules: ['ncs'],
					options: [
						{ text: 'Read your notes out to EI7KLM straight away', ok: false, why: 'He asked all other stations to stand by. Follow net control’s instructions: if he needs your notes, he’ll ask.' },
						{ text: 'Call Ciarán to tell him what’s going on', ok: false, why: 'That puts a chat on top of an emergency. Net control asked for a clear frequency.' },
						{ text: 'Ask EI7KLM to prove he really is net control', ok: false, why: 'Questioning him on air only adds traffic. Follow the instructions.' },
						{ text: 'Stay silent and keep the frequency clear', ok: true, why: 'Right. Net control gives the instructions and you follow them.' }
					]
				}
			],
			end: 'Someone is clearly helping now, so you can quietly leave the frequency. Your notes, and your call to 112, may still help the Coast Guard.'
		},
		{
			id: 'two-metre',
			title: 'A shout on 2 m',
			setting: 'A few weeks later you’re listening on a quiet 2 m channel with your handheld.',
			chips: ['2 m', 'voice (FM)', 'Ireland'],
			slots: [
				{ id: 'where', label: 'Where' },
				{ id: 'what', label: 'What’s wrong' }
			],
			steps: [
				{
					kind: 'line',
					who: 'distress',
					t: '15:12',
					faint: true,
					text: 'SOS! SOS! Is anyone there? My dad [[what|fell and he’s not moving]]! We’re on the [[where|path above the lake, near the north car park]]!'
				},
				{
					kind: 'decide',
					topic: '“SOS” on voice',
					prompt: 'She said “SOS” on voice, not MAYDAY. What do you do?',
					rules: ['anycry'],
					options: [
						{ text: 'Ignore it: on voice a real distress call says MAYDAY', ok: false, why: 'That rule is for sending. A frightened, untrained person may say SOS, or just “help”. Use common sense.' },
						{ text: 'Treat it as a real call for help: listen and note it all', ok: true, why: 'Right. On voice the proper word is MAYDAY, but she may never have learned that. Any cry for help counts.' },
						{ text: 'Tell her on air that she should say MAYDAY', ok: false, why: 'That wastes time and helps nobody. Treat it as a real call for help.' },
						{ text: 'Switch channel: it’s probably a prank', ok: false, why: 'You can’t know that, and if it’s real a life is at stake. Treat it as real.' }
					]
				},
				{ kind: 'capture', prompt: 'Note the details: tap them in the log.', slots: ['where', 'what'], rules: ['write'] },
				{ kind: 'narr', t: '15:13', text: 'Nobody else answers. The lake is an hour’s drive from you.' },
				{
					kind: 'decide',
					topic: 'Passing it on',
					prompt: 'You aren’t trained, and you can’t get there quickly. What now?',
					rules: ['phone'],
					options: [
						{ text: 'Drive up there to look for them yourself', ok: false, why: 'You’d be off the air for an hour, and finding them is a job for trained rescuers. Phone 999 or 112.' },
						{ text: 'Phone 999 or 112 and pass on exactly what you heard', ok: true, why: 'Right. The emergency services can send the right help, fast, and your notes tell them where.' },
						{ text: 'Call CQ on another channel to find a doctor', ok: false, why: 'That takes time and may find nobody. Phone 999 or 112: they’ll send the right help.' }
					]
				}
			],
			end: 'The emergency services take it from here. Both calls handled.'
		}
	]
};

export const STORM_SHIFT: Story = {
	id: 'storm-shift',
	need: 6,
	scenes: [
		{
			id: 'home',
			title: 'Newly licensed, at home',
			setting:
				'A big storm has hit the west coast. It’s on every news bulletin, and emergency groups are on the air. You got your licence last month and have no emergency training.',
			chips: ['Ireland', 'emergency in the news'],
			steps: [
				{ kind: 'narr', t: '18:05', text: 'You fancy a CW chat on 40 m. Ireland’s 40 m emergency centre of activity is 7.115 MHz.' },
				{
					kind: 'decide',
					topic: 'Choosing a frequency',
					prompt: 'Where do you call?',
					options: [
						{ text: '7.115 MHz: it sounds quiet right now', ok: false, why: 'During a well-publicised emergency the centres must not be used for anything else, quiet or not.' },
						{ text: '7.125 MHz: 10 kHz away is plenty', ok: false, why: 'Emergency traffic may be anywhere within ±20 kHz: 7.095 to 7.135 MHz. 7.125 is inside the zone.' },
						{ text: '7.145 MHz, after listening first', ok: true, why: 'Right. 7.145 is 30 kHz from 7.115, outside the zone, and you listen before you call.' },
						{ text: 'Anywhere: CW is allowed all over the band', ok: false, why: 'CW may go almost anywhere, but never on a centre of activity while it’s in emergency use.' }
					]
				},
				{ kind: 'narr', t: '18:08', text: 'You listen on 7.145 MHz before calling.' },
				{ kind: 'line', who: 'station', call: 'EI2STU', t: '18:09', text: '…net control, EI2STU. I have welfare traffic from the west: three families safe at the community hall, they need…' },
				{
					kind: 'decide',
					topic: '“Welfare traffic”',
					prompt: 'You were just about to call CQ. What now?',
					options: [
						{ text: 'Call CQ anyway: nobody said MAYDAY', ok: false, why: '“Emergency” and “welfare traffic” are trigger words too, not only MAYDAY and SOS.' },
						{ text: 'Ask them to move: you were here first', ok: false, why: 'Emergency traffic comes first. Being here first gives you no claim.' },
						{ text: 'Shift up 1 kHz and carry on', ok: false, why: '1 kHz away you’d still be on top of them. Stop and listen.' },
						{ text: 'Stop and listen', ok: true, why: 'Right. “Welfare traffic” is one of the trigger words: stop transmitting and listen.' }
					]
				},
				{ kind: 'line', who: 'ncs', call: 'EI5RDV', t: '18:10', text: 'EI2STU, go ahead with your traffic. All stations not involved in the emergency, please keep this frequency clear.' },
				{
					kind: 'decide',
					topic: 'Net control’s request',
					prompt: 'You’re not part of the emergency net. What do you do?',
					options: [
						{ text: 'Stay silent, then move well away', ok: true, why: 'Right. Net control gives the instructions. Someone is clearly handling it, so you leave quietly.' },
						{ text: 'Check in to say you’re free to help', ok: false, why: 'Net control asked other stations to keep clear. Without training you’d be in the way.' },
						{ text: 'Ask what’s happening in the west', ok: false, why: 'That’s chat on an emergency frequency. Keep quiet, as asked.' }
					]
				},
				{ kind: 'narr', t: '23:40', text: 'Late that night you’re on 80 m. Your CW decoder, a program that turns Morse into text on screen, shows: QUF? …' },
				{
					kind: 'decide',
					topic: 'QUF on screen',
					asks: 'QUF',
					prompt: 'What does QUF mean for you?',
					options: [
						{ text: 'Ignore it: Q-codes are just chat shorthand', ok: false, why: 'QUF is the distress Q-code. It’s on the list of things that mean “stop and listen”.' },
						{ text: 'Stop transmitting and listen', ok: true, why: 'Right. QUF is about a distress signal, so treat it like hearing MAYDAY or SOS.' },
						{ text: 'Send QUF back to say you heard nothing', ok: false, why: 'QUF without “?” means “I have received the distress signal”: the opposite! And you can’t help, so stay off the air.' }
					]
				},
				{
					kind: 'narr',
					t: '09:15',
					text: 'Next morning the emergency group phones you. They’d like to use the club repeater, which you look after. You still have no emergency training.'
				},
				{
					kind: 'decide',
					topic: 'Your repeater',
					prompt: 'What do you say?',
					options: [
						{ text: 'No: untrained people mustn’t get involved', ok: false, why: 'Owners can offer their equipment without passing any emergency traffic themselves.' },
						{ text: 'Yes, but only if you can run the net', ok: false, why: 'Running a net takes training. Your job is to keep the repeater working.' },
						{ text: 'Switch it off to keep the air quiet', ok: false, why: 'A working repeater is exactly what they need.' },
						{ text: 'Yes, and keep it running for them', ok: true, why: 'Right. The trained operators do the talking. Your part is having the repeater up when they need it, and fixing it if it stops.' }
					]
				}
			],
			end: 'Part 1 done: you kept out of the way and helped where you could.'
		},
		{
			id: 'centre',
			title: 'A year later: trained, at a rest centre',
			setting:
				'You’ve joined an emergency communications group and trained with it. Floods have closed the roads, and you’re the radio operator at a rest centre run by Civil Defence, a volunteer service.',
			chips: ['Ireland', 'trained', 'rest centre'],
			steps: [
				{ kind: 'narr', t: '14:20', text: 'The centre manager hands you a note: 200 blankets needed, to go to Civil Defence headquarters.' },
				{
					kind: 'decide',
					topic: 'A volunteer’s request',
					prompt: 'Do you send it?',
					options: [
						{ text: 'Yes: volunteer services are served agencies too', ok: true, why: 'Right. Voluntary emergency services such as Civil Defence are served agencies, just like the blue-light services.' },
						{ text: 'No: only the blue-light services count', ok: false, why: 'Any organisation that asks you for communication help is a served agency, volunteers included.' },
						{ text: 'Not until a Garda approves it', ok: false, why: 'The agency you serve asked you. Nobody else needs to approve it.' }
					]
				},
				{ kind: 'line', who: 'ncs', call: 'EI5RDV', t: '14:32', text: 'Net control: any station near the old bridge? Any station near the old bridge?' },
				{
					kind: 'decide',
					topic: 'A call for one station',
					prompt: 'Your rest centre is 30 km from the bridge. What do you do?',
					options: [
						{ text: 'Answer to say you’re nowhere near it', ok: false, why: 'Net control needs one particular station. Replies from everyone else only block the channel.' },
						{ text: 'Stay silent: they need someone near the bridge', ok: true, why: 'Right. Emergency nets are about reaching specific stations quickly.' },
						{ text: 'Answer anyway: any reply is better than none', ok: false, why: 'A reply from the wrong station wastes precious time on the net.' }
					]
				},
				{ kind: 'narr', t: '16:05', text: 'In a quiet spell, another station suggests a quick round of contest-style exchanges to “log everyone”.' },
				{
					kind: 'decide',
					topic: 'Contest-style round',
					prompt: 'Do you join in?',
					options: [
						{ text: 'Yes: it keeps the operators alert', ok: false, why: 'Emergency nets are teamwork for passing messages, not a competition.' },
						{ text: 'Yes, but only on low power', ok: false, why: 'Low power doesn’t change the point: the net must stay free for real traffic.' },
						{ text: 'No: the net is for messages, not collecting contacts', ok: true, why: 'Right. Contests collect contacts. Emergency nets deliver messages to specific stations.' }
					]
				}
			],
			end: 'Shift over.'
		}
	]
};

// ── W5: on duty ──────────────────────────────────────────────────────

export type BadgeId = 'first' | 'authority' | 'all' | 'charge' | 'means' | 'safety';
export const BADGES: { id: BadgeId; label: string }[] = [
	{ id: 'first', label: 'Not a first responder' },
	{ id: 'authority', label: 'No authority' },
	{ id: 'all', label: 'Can’t do it all' },
	{ id: 'charge', label: 'Not in charge' },
	{ id: 'means', label: 'Any means' },
	{ id: 'safety', label: 'Your own safety' }
];
export interface DutyCard {
	id: string;
	text: string;
	badge: BadgeId;
	options: Option[];
}
export const DUTY_CARDS: DutyCard[] = [
	{
		id: 'landslide',
		text: 'A big landslide is on the news. You’re licensed, but you haven’t joined any emergency group.',
		badge: 'first',
		options: [
			{ text: 'Drive to the scene with your handheld', ok: false, why: 'You’re not a first responder. An untrained stranger at the scene is one more person for the rescuers to manage.' },
			{ text: 'Stay away, and offer help through an approved group', ok: true, why: 'Right. Volunteers rarely arrive first, and help works best through an organisation that trains you.' },
			{ text: 'Call on the emergency frequency to ask who needs help', ok: false, why: 'That adds traffic to a busy emergency frequency, and you have nothing they need yet.' }
		]
	},
	{
		id: 'cordon',
		text: 'A Garda at a cordon asks you to move your car and its mast 100 m further back.',
		badge: 'authority',
		options: [
			{ text: 'Explain that radio volunteers may stay', ok: false, why: 'You have no authority. You can’t make demands on any agency, including the Garda.' },
			{ text: 'Ask your agency to overrule the Garda', ok: false, why: 'Not your call. Your only decisions are whether to take part, and your own health and safety.' },
			{ text: 'Move back, as asked', ok: true, why: 'Right. You have no authority over anyone at the scene.' }
		]
	},
	{
		id: 'flood-crew',
		text: 'Floodwater is rising in the next street, and the rescue crew is short of hands. You’ve no water-rescue training, but you’re keen to help.',
		badge: 'all',
		options: [
			{ text: 'Stay at your radio post: that gap isn’t yours to fill', ok: true, why: 'Right. You can’t do it all. A job you aren’t trained for isn’t yours to take on, and your radio post still needs you.' },
			{ text: 'Grab some boots and wade in: any help is good help', ok: false, why: 'An untrained helper in floodwater can become one more person to rescue, and your radio post would be empty.' },
			{ text: 'Leave to round up more helpers in town', ok: false, why: 'Your post would be empty, and finding staff isn’t your job.' }
		]
	},
	{
		id: 'order',
		text: 'The agency wants its messages sent in an order you think is wrong.',
		badge: 'charge',
		options: [
			{ text: 'Send them in your order: you know radio best', ok: false, why: 'You’re not in charge. The agency decides what it needs, and you deliver it.' },
			{ text: 'Send them in the agency’s order', ok: true, why: 'Right. You’re not in charge. The agency decides what matters most.' },
			{ text: 'Refuse to send any until they listen to you', ok: false, why: 'That turns you into part of the problem instead of the solution.' }
		]
	},
	{
		id: 'van',
		text: 'A supply list must get to headquarters across town. Your radio link keeps fading, and a council van leaves for headquarters in five minutes.',
		badge: 'means',
		options: [
			{ text: 'Keep trying by radio: that’s why you’re here', ok: false, why: 'Your job is to get the message through, not to use radio. The van is faster and surer.' },
			{ text: 'Tell the manager it will have to wait', ok: false, why: 'There’s a perfectly good way to send it right now.' },
			{ text: 'Send the list with the van driver', ok: true, why: 'Right. Any means: the message matters, not how it travels.' }
		]
	},
	{
		id: 'their-radio',
		text: 'Headquarters asks you to use the agency’s own radio system instead of your amateur radio.',
		badge: 'means',
		options: [
			{ text: 'Use their system, as asked', ok: true, why: 'Right. If an agency asks you to use its radio system, do it. Your operating skills work on any radio.' },
			{ text: 'Refuse: you only operate amateur radio', ok: false, why: 'If an agency asks you to use its radio, you do. Getting the message through is the job.' },
			{ text: 'Use both, and send every message twice', ok: false, why: 'That doubles the traffic and confuses everyone. Use what they asked for.' }
		]
	},
	{
		id: 'tired',
		text: 'You’ve been on the radio for 12 hours, you’re exhausted, and they ask you to stay all night.',
		badge: 'safety',
		options: [
			{ text: 'Carry on: volunteers can’t say no', ok: false, why: 'Your own health and safety is one of the few decisions that is always yours.' },
			{ text: 'Slip away quietly without telling anyone', ok: false, why: 'An empty post nobody knows about is part of the problem. Tell them and hand over.' },
			{ text: 'Tell them you need to rest, and hand over', ok: true, why: 'Right. Decisions about your own health and safety are always yours, and an exhausted operator makes mistakes.' }
		]
	}
];

// ── W6: everyday or emergency? ───────────────────────────────────────

export interface SortChip {
	id: string;
	text: string;
	side: 'everyday' | 'emergency';
	/** the contrast it is paired with, for feedback */
	pair: string;
}
/** Contrasts from §27.4.5, dealt in this interleaved order. */
export const SORT_CHIPS: SortChip[] = [
	{ id: 'one-net', text: 'One relaxed net in the evening', side: 'everyday', pair: 'Emergency communicators often run several nets at once, around the clock.' },
	{ id: 'specific', text: 'Reaching one particular station, fast', side: 'emergency', pair: 'In a contest any station will do; in an emergency you need that one station.' },
	{ id: 'points', text: 'As many contacts as possible, for points', side: 'everyday', pair: 'Contests collect contacts. Emergency nets deliver messages to specific stations.' },
	{ id: 'portable', text: 'A portable station working anywhere within minutes', side: 'emergency', pair: 'At home your station is set up just how you like it; in an emergency it must go anywhere.' },
	{ id: 'home', text: 'Your home station, set up just how you like it', side: 'everyday', pair: 'Emergency stations must be portable and quick to set up anywhere.' },
	{ id: 'several-nets', text: 'Several nets running at once, day and night', side: 'emergency', pair: 'Everyday nets are one relaxed session; emergencies need several at once.' },
	{ id: 'one-org', text: 'A charity walk with one organiser running everything', side: 'everyday', pair: 'At a public event one organisation leads; in an emergency you may deal with several.' },
	{ id: 'lives', text: 'Messages that must get through: lives may depend on them', side: 'emergency', pair: 'Everyday radio has no pressure; nobody’s life depends on it.' },
	{ id: 'tomorrow', text: 'If a message doesn’t get through, try again tomorrow', side: 'everyday', pair: 'In an emergency, messages must get through within a limited time.' },
	{ id: 'agencies', text: 'Several organisations to deal with in a few hours', side: 'emergency', pair: 'A public event usually has one lead organisation; emergencies bring several.' }
];
