# Research: HAREC exam, other countries' exams, question patterns, and study platforms

Background research for the interactive HAREC study site. Compiled 2026-12-21.
All example questions in this file are **original wording**. Other countries' pools and papers were read
for patterns only. No question text is copied.

---

## 0. Key takeaways

1. **The CEPT syllabus (T/R 61-02 Annex 6) is broader than most national guides.** It includes noise density and noise power,
   link budgets, digital modulation (bit rate versus symbol rate, QAM), CRC and FEC, convolution, FIR/IIR, DDS, PLLs,
   transistor configurations, reciprocal mixing, aperture antennas, capture area and auroral/meteor/EME propagation.
   Give these short "dig deeper" layers rather than skipping them.
2. **The Irish exam requires a pass in each section** (≥18/30 in A *and* in B). Readiness must be shown per section.
   A single overall score would hide the most common way to fail.
3. **Public, verbatim pools encourage memorisation** (US, Canada, Germany). Learners end up memorising answer strings,
   and some exploit option quirks: one hamstudy user noticed that certain words appeared only in correct answers.
   We should use **parametric** and **scenario** questions with **misconception-mapped distractors**, so recall alone is not enough.
4. **The best platforms keep two progress measures apart:** *coverage* (seen %) and *mastery* (recency-weighted correctness).
   They add a **predicted exam score** with an honest uncertainty band (HamTestOnline) and a per-topic
   unseen/weak/review/learned bar.
5. **50ohm.de (DARC) has the lesson model closest to what we want.** Lessons are micro-sections of one idea each, with a worked example,
   a small interactive converter, a "this formula is on the exam sheet" note, and inline exam-style questions with immediate feedback.
   Its entry course starts with *stations and operating* before Ohm's law.
6. **Real exams give candidates a reference sheet** (Germany's Formelsammlung, the UK's EX307–309 booklets, Canada's unlabelled
   formula/diagram sheet). Ireland gives a calculator. Our mock exam should offer the same aids. The lessons should
   say which facts must be memorised and which can be looked up.

---

## 1. Sources actually read

Primary and official:
- CEPT T/R 61-02 (HAREC) incl. Annex 6 syllabus, docx: https://docdb.cept.org/download/4423
- CEPT T/R 61-01 (CEPT licence) incl. Annex 2 prefixes, docx: https://docdb.cept.org/download/4540
- IRTS downloads page: https://www.irts.ie/downloads
- IRTS HAREC Exam Syllabus rev 2.0.2 (5 Jul 2022): https://www.irts.ie/dnloads/IRTS_HAREC_Exam_Syllabus.pdf
- IRTS Sample Exam Paper v1.1.6 (2022 syllabus): https://www.irts.ie/dnloads/IRTS_Sample_Exam_Paper_2022.pdf
- ARRL on the 2026–2030 Technician pool: https://www.arrl.org/news/view/new-technician-class-question-pool-released-effective-july-1-2026
- ISED exam generator: https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateur-radio-exam-generator
- ISED Basic Qualification Question Bank (26 Aug 2025), mirror: https://www.ece.unb.ca/petersen/amateur-radio-files/amateur-radio-question-bank-1-basic-version-2025-Aug.pdf
- BNetzA "Prüfungsfragen" catalogue PDF (2nd ed. Dec 2023, the copy I could read): https://www.mikrocontroller.net/attachment/618731/Pruefungsfragen-2024.pdf
- RSGB exam specifications: https://rsgb.org/main/?p=20290 · Direct to Full: https://rsgb.org/main/?p=26672
- RSGB mock exams page: https://www.rsgb.org/mock-exams · news, May 2026: https://rsgb.org/main/?p=47805
- RSGB Foundation Mock 1 (v1.6b): https://rsgb.services/public/exams/mock-exams/260430_Foundation_Mock_01_V1.6b.pdf
- Dutch RZAM-N exam requirements (CBR/CCV, from 1 Dec 2024): https://veron.nl/wp-content/uploads/2024/11/Definitieve-exameneisen-RZAM-N.pdf
- ITU RR Article 25 (WRC-03 text, mirror): https://lral.lv/oldwww/hp/yl2dx/S25.html

Secondary:
- Ham Radio School, "Dissecting the 2026–2030 Tech exam": https://www.hamradioschool.com/articles/dissecting-tech-exam-2026-2030.html
- Essex Ham, 2024 UK licence changes: https://www.essexham.co.uk/train/2024-licence-changes-guidance-for-students/
- ICQ Podcast on the Dutch exam (2022): https://www.icqpodcast.com/news/2022/5/29/netherlands-amateur-radio-exam
- Wikipedia, licensing in Australia: https://en.wikipedia.org/wiki/Amateur_radio_licensing_in_Australia
- cq.sk on Slovak exams (outdated, see §4.7): https://cq.sk/en/ako-na-radioamaterske-skusky

Platforms:
- 50ohm.de: https://50ohm.de/ · /pruefung.html · /simulation.html · /N_course_index.html · /N_wellenlaenge.html
- hamstudy.org: https://hamstudy.org/ · FAQ https://blog.hamstudy.org/faq/ · https://blog.hamstudy.org/?p=146
- HamTestOnline: https://www.hamradiolicenseexam.com/ · /faq.htm · /help_practice_exam.htm
- A learner's write-up on hamstudy (S. Willison): https://til.simonwillison.net/ham-radio/general

Blocked or unreachable, so their facts come from search snippets only:
- ncvec.org (HTTP 403)
- hamradioprep.com (403)
- acma.gov.au (timeouts and 403)
- wimo.com (403)
- ancom.ro (TLS error)
- ustti.org PDF (404)
- amateurradio.com.au (404)

---

## 2. HAREC syllabus (ECC/CEPT T/R 61-02, Annex 6)

**Document status.** The Recommendation dates from Chester 1990 and was amended in Vilnius in 2004. Annex 6 was last
updated in Feb 2018, and Annex 2 had an editorial update on 16 Feb 2024. Morse was dropped from HAREC in 2003.

**Preamble requirements.** These apply to every question:
- know units, multiples and sub-multiples, and circuit symbols
- maths: fractions, powers of ten, exponentials, **logarithms**, squaring, square roots, inverse values,
  **reading linear and non-linear graphs** and the **binary number system**
- know the syllabus formulae and be able to **transpose** them
- the exam may cover circuits built from ICs or from discrete parts

**Structure.**
- **a) Technical:**
  1. Electrical, electromagnetic and radio theory (1.1–1.10)
  2. Components
  3. Circuits (incl. 3.7 PLL and 3.8 DSP systems)
  4. Receivers
  5. Transmitters
  6. Antennas and transmission lines
  7. Propagation
  8. Measurements
  9. Interference and immunity
  10. Safety
- **b) Operating rules and procedures:**
  1. Phonetic alphabet
  2. Q-codes (QRK, QRM, QRN, QRO, QRP, QRT, QRZ, QRV, QSB, QSL, QSO, QSY, QRX, QTH)
  3. Operational abbreviations (BK, CQ, CW, DE, K, MSG, PSE, RST, R, RX, TX, UR)
  4. Distress and emergency (SOS, MAYDAY, disaster communications)
  5. Call signs
  6. IARU band plans
  7. Social responsibility, code of conduct and operating procedures
- **c) Regulations:**
  1. ITU RR (definitions, Article 25, status of the service, ITU Regions)
  2. CEPT (T/R 61-01, temporary use in CEPT and non-CEPT countries)
  3. National laws and licence conditions, including **log keeping** (purpose and recorded data)

**Notable detail in the technical chapters.**
- 1.2 sources: EMF, internal resistance, short-circuit current, terminal voltage, cells in series or parallel.
- 1.3–1.4 E and H fields: V/m, and shielding of electric and magnetic fields.
- 1.7 noise: receiver thermal noise, band noise, **noise density**, noise power in the receiver bandwidth.
- 1.8 modulation:
  - CW, AM, PM, FM and SSB; deviation and modulation index
  - waveforms and spectra
  - **FSK, 2-PSK, 4-PSK, QAM**; **bit rate, symbol rate and bandwidth**
  - **CRC with retransmission (packet radio), FEC (AMTOR FEC)**
- 1.9 power: dB values 0/3/6/10/20 (±), cascaded gain/loss in dB, matching, efficiency, PEP.
- 1.10 DSP: sampling and quantisation, Nyquist, **convolution** (time vs frequency domain),
  anti-aliasing and reconstruction filters, ADC/DAC.
- 2 components:
  - Q of coils
  - transformer voltage, current and impedance ratios
  - zener, LED and varicap diodes
  - **CE/CB/CC (CS/CG/CD) configurations and their input/output impedances**
  - FET vs BJT (voltage- vs current-driven)
  - valves, including impedance transformation in high-power valve stages
  - op-amps
- 3 circuits:
  - **non-ideal R, L and C at HF**
  - series and parallel resonance, Q and bandwidth; pi and T filters; quartz crystals
  - half-wave, full-wave and bridge rectifiers; smoothing and stabilisation; **SMPSU isolation and EMC**
  - amplifier classes A/AB/B/C; harmonic distortion, IMD and overdrive
  - envelope, product and FM detectors
  - oscillation conditions, overtone crystals, VCOs, **phase noise**
  - PLL with a programmable divider
  - **FIR/IIR topologies, DFT/FFT, DDS**
- 4 receivers:
  - single and double superhet, direct conversion
  - stages: limiter, AGC, S-meter, squelch
  - characteristics: selectivity, sensitivity and noise figure, image, **blocking/desensitisation, IMD,
    cross-modulation, reciprocal mixing**
- 5 transmitters:
  - CW, SSB and FM block diagrams, with FM made by modulating the VCO of a PLL
  - buffer, driver, multiplier, output matching and filter, crystal filter
  - key clicks and chirp, splatter, spurious emissions, **cabinet radiation**, phase noise
- 6 antennas:
  - centre-fed and **end-fed half-wave**, folded dipole, ground plane, Yagi, **aperture antennas (dish, horn)**, trap dipole
  - V/I distribution, feed impedance, reactance off resonance
  - directivity, efficiency and gain; **capture area**; ERP/EIRP; F/B ratio; horizontal and vertical patterns
  - lines: twin, coax, **waveguide**; Z0, velocity factor, SWR, losses, balun; **ATU (pi and T only)**
- 7 propagation:
  - ionospheric layers, critical frequency, MUF, sun influence, ground wave vs sky wave, skip
  - multipath, fading, tropo ducting and scatter, radio horizon, temperature inversion
  - Es, **aurora, meteor scatter, EME**
  - **atmospheric, galactic and ground noise**
  - **link budget**: dominant noise source, minimum SNR, minimum received power, path loss, antenna gains,
    line losses, minimum TX power
- 8 measurements:
  - **measuring errors** (frequency, waveform, meter internal resistance)
  - DC/RF power (average and PEP), SWR, the envelope on a scope, frequency, resonant frequency
  - instruments: analogue and digital multimeter, power meter, SWR bridge, **signal generator, frequency counter,
    spectrum analyser**
- 9 EMC: blocking, IMD, audio detection, entry paths (antenna, leads, direct), and filtering, decoupling and shielding as remedies.
- 10 safety: the human body, mains, high voltage, lightning. The syllabus is terse here, but Ireland puts 5 questions on it.

**How Ireland adapts it (IRTS syllabus rev 2.0.2, 2022).**
- **Adds:**
  - ICNIRP 1998/2020 and reactive near field vs radiating near field vs far field, with approximate boundary distances for a dipole
  - RoHS, CE marking, and the RED/EMC Directives
  - Safe Electric (Irish electrical safety regulation)
  - a dBW table (10/12/14/17/20/26/32 dBW) and ERP calculation in dBW
  - Carson's rule; ALC; transverters; SDR TX/RX block diagrams with NCO, DDS and DAC; oversampling; resolution vs SNR
  - emission designators (A1A, J3E, A3E, F3E, F1B, F2B, J2B, F1D, F2D, J2D)
  - extra Q-codes (QRG, QRL, QRS, QRU, QUF)
  - beacon segments; Irish emergency centres of activity (3.660, 7.115 and 14.300 MHz)
  - CEPT prefixes for about 40 countries
  - IARU *Ethics & Operating Procedures* guide
- **Narrows:**
  - resonance and impedance are qualitative only (no formulas)
  - TX/RX limited to CW, SSB, AM and FM
  - the RST T-scale is only "T9 vs the rest"

**Likely under-covered for our chapter list** (electricity, resistors, AC, DSP/SDR, waves, resonance, dB, components,
modulation, TX, RX, feed lines, antennas, propagation, measurements, EMC, safety, ITU, CEPT, national regs, phonetics,
call signs, band plans, Q-codes, distress, code of conduct, operating):
1. **Maths toolkit**: logs, powers of ten, binary, transposing formulas, reading graphs. Teach this in a small
   "Interlude 0" so later dB and DSP chapters can lean on it.
2. **Sources of electricity**: EMF vs terminal voltage, internal resistance, cells in series/parallel, Ah vs Wh. Also **Kirchhoff's laws** by name.
3. **E vs H field shielding**: a metal box stops E fields easily; low-frequency H fields need high-permeability material.
4. **Noise as a number**: kTB (≈ −174 dBm/Hz), noise figure, band noise vs receiver noise, galactic, atmospheric and ground noise.
   Tie it to the **link budget**, which our propagation chapter may skip.
5. **Digital modulation and error handling**: FSK, PSK and QAM; baud vs bit/s; CRC with ARQ (packet) vs FEC.
   This belongs in the modulation or DSP chapter.
6. **DSP specifics**: convolution, anti-aliasing and reconstruction filters, FIR vs IIR, DDS. Coverage risk: the DSP/SDR chapter tends to focus on SDR use.
7. **Active devices**: BJT/FET configurations and their impedances, op-amps, valves. Our "components" chapter must not stop at R, L and C.
8. **Real components at HF and SMPSU noise**: parasitic L/C, self-resonance, and switch-mode supplies as an EMC source.
9. **Oscillators, PLLs, phase noise and reciprocal mixing**: they connect the TX, RX and EMC chapters.
10. **Receiver dynamic-range terms**: blocking, desensitisation, cross-modulation, IMD.
11. **Aperture antennas, capture area, waveguide, end-fed half-wave.**
12. **Exotic propagation**: aurora, meteor scatter, EME, temperature inversion. This is the fun "rabbit-hole" material.
13. **Measurement errors**: meter loading, waveform and frequency limits. Also **instrument literacy** for the signal
    generator, frequency counter and spectrum analyser.
14. **Operational abbreviations** (BK, DE, K, MSG, PSE, R, UR) aren't in our chapter list. Fold them into Q-codes and operating.
15. **The amateur-satellite service**: the RR definition and Article 25 section II (earth command stations). Nothing in our chapter list
    covers satellites. Add a short ITU-chapter section.
16. **Log keeping**: purpose and contents. Put it in national regs and practise it in operating.
17. **Emission designators** (ITU three-character codes). They sit between modulation and ITU.

---

## 3. Ireland: IRTS sample paper, 2022 syllabus (v1.1.6)

**Format.**
- 60 questions with options A–D; exactly one correct; two hours.
- Calculator provided; no negative marking.
- 60% needed in *each* of Section A and Section B; failing one section means resitting the whole exam.
- The candidate instructions say outright that "other possible answers" may exist and you must pick from those given.
- Section weights in the paper match the IRTS table (A1 5 … B10 3).

**Question style.**
- **Short stems**, mostly one sentence. Many are sentence completions with a blank ("…fuse rated at ____").
- **Some calculation in almost every technical topic**:
  - fuse from W and V
  - P = I²R
  - dB gain giving the input power
  - V_rms from V_peak
  - current through a resistor in a drawn circuit
  - FM bandwidth via Carson's rule
- Numeric options are listed in ascending order with units.
- **Diagrams**:
  - an LC circuit ("what happens at resonance")
  - a resistor network
  - an SSB TX block diagram with one block marked "X" to identify
- **Scenario stems**:
  - "every time you transmit your computer malfunctions"
  - a neighbour's hi-fi suffers breakthrough
  - two stations 4 km apart behind a hill on 160 m
  - joining a DX pile-up
  - persistent interference from abroad
- **Negative stems** appear several times: "unlikely to reduce", "least likely to affect", "which is incorrect". They are not consistently capitalised.
- **Spectrogram reading**: power about 2.7 kHz above the carrier means USB. This is a nice modern, visual pattern.
- **Irish or regional specifics**:
  - band edges and dial settings (lowest LSB dial setting at a segment edge)
  - emergency centre-of-activity frequencies
  - the offshore-island prefix
  - the mobile power limit on 4 m
  - licence validity and the five-yearly confirmation
  - the T/R 61-01 visit duration
- **Distractor quality is mixed**:
  - good misconception distractors: "SSB occupies twice AM's bandwidth"; "capacitor in series with TX output"
  - some joke options: "Kilowatt", "George" and "Nancy" as phonetics; ERP as "Estimated Reflected Power"
  - an "all are equally important" option
- **Safety is the largest technical slot (5 questions).** It covers fuse rating, ICNIRP near vs far field, voltage at dipole ends,
  guy-rope anchoring geometry, and the factor that dominates EMF exposure (antenna design and location).

---

## 4. Other countries

### 4.1 USA (FCC; NCVEC Question Pool Committee)
- **Three elements.**
  - Technician (E2): 35 questions, pass 26 (74%). The 2026–2030 pool has **409 questions** across 10 subelements and 35 groups.
    It was released on 18 Dec 2025, revised on 19 Feb 2026 and is effective 1 Jul 2026 – 30 Jun 2030.
  - General (E3): 35 questions, pass 26. The pool runs 2023–2027.
  - Extra (E4): 50 questions, pass 37. The pool runs 2024–2028 with about 603 questions, minus withdrawals.
- **Blueprint by sampling.** Each exam takes exactly **one random question per group**, which makes the blueprint predictable.
  Each pool must hold at least 10× the exam length.
- **Public domain, verbatim, with answer key.** This produces a strong memorisation culture and an ecosystem of drill apps.
- **Style.**
  - very short stems, often with a rule citation in brackets
  - frequent "All these choices are correct" options
  - few figures (3 in the Technician pool)
  - mathematically light at Technician level: about one dB question and one prefix question per exam
- **Stands out**: a tidy group/subelement taxonomy that is easy to map to progress bars.

### 4.2 Canada (ISED)
- **Basic Qualification exam**: **100 questions**, pass **70%**.
  A score of **≥ 80% ("Basic with Honours") also grants HF (below 30 MHz) privileges** without the Morse or Advanced exam.
- **Bank**: **984 questions** in 8 sections and **100 groups (B-0SS-GGG-QQQ)**, so again one question per group.
  - B-001 (199): rules and regulations
  - B-002 (99): operating
  - B-003 (199): station setup, practice and safety
  - B-004 (63): components
  - B-005 (142): electronics theory
  - B-006 (140): feed lines and antennas
  - B-007 (87): propagation
  - B-008 (55): interference
  - These titles are my own paraphrases of the content; the PDF does not print section titles.
  - The current version is dated 26 Aug 2025 and was mandatory from 15 Jul 2025.
- **Exam aids**: ISED provides unlabelled formula and block-diagram sheets for use during the exam. Labelled versions are for study.
- **Online exam generator**: study by category, a 100-question practice exam, and printable papers.
- **Style**:
  - practical and sometimes dated (TV interference, "chirp" definitions)
  - many troubleshooting stems ("you have 60 m of coax for a 15 m run…")
  - correct letter printed next to each question ID
- **Stands out**: a single exam with a *score-based* privilege tier. This is a motivating idea for a "stretch goal" badge.

### 4.3 Germany (BNetzA, 3rd-edition catalogue; classes N / E / A)
- **Reform.** The new catalogue and the new entry **class N** apply to exams from **24 Jun 2024**.
  Class N permits only 10 m, 2 m and 70 cm. The 3rd edition was published on 20 Mar 2024 together with machine-readable data.
  50ohm.de says a **4th edition (2026)** applies to all exams from **1 Apr 2027**.
- **Exam parts**: Betriebliche Kenntnisse (operating), Vorschriften (regulations), and Technik N, then E, then A, stacked by class.
  - Each part has **25 single-choice questions** and is passed with **19/25 (76%)**.
  - Time is 45 min per part, or 60 min for Technik A.
  - A candidate who fails one part with ≥17 points may be offered an **oral re-examination**.
  - Passed parts stay valid for 24 months.
  - Upgrade exams test only the higher Technik part.
- **Catalogue size**: I counted about **1,750 question IDs** in the Dec-2023 edition I could read.
  The split is roughly V 204, B 172, N 195, E 463 and A 716. The 3rd edition should be similar.
- **Catalogue conventions**:
  - **the correct answer is always listed as A**, and exam papers shuffle the options
  - the exam may also use *other* questions "oriented on" the catalogue
  - a **formula collection**, band-plan extracts, the call-sign plan and the frequency annex are provided
  - non-programmable calculator allowed
- **Style that stands out**:
  - **picture questions**: a *transceiver display with a waterfall* ("what is panel 2?"), circuit-symbol
    identification, "which drawing shows the multimeter correctly placed to measure current"
  - phonetic distractors built from plausible wrong words (country or city names)
  - stems ending in "…" for completion
  - Class N includes very basic numeracy (cutting a 20 m wire at 2/3)

### 4.4 United Kingdom (Ofcom licence; RSGB exams)
- **Three tiers**:
  - Foundation: **26 questions / pass 19 (73%) / 60 min**
  - Intermediate: **46 / 28 (61%) / 90 min**
  - Full: **58 / 35 (60%) / 120 min**
- **Direct to Full**: Part 1, licensing and operating, is 18 questions with pass 14. Part 2, technical, is 57 questions with pass 36.
  Total time is 150 min, both parts must be passed in a single sitting, and specification v2.1 applies from 5 Jan 2026.
  The only syllabus addition over the three-tier route is **aperture antennas**.
- **Delivery.** Exams moved **online with remote invigilation** in 2020: Foundation in April, Intermediate in July, Full in September.
  Intermediate practicals were dropped in 2020, and Foundation practicals were **permanently removed in Oct 2021**.
- **The 2024 Ofcom licence changes** led to syllabus v1.6 (from 1 Sep 2024), now v1.6b:
  - power limits: Foundation 25 W, Intermediate 100 W, Full 1 kW on primary bands
  - Foundation holders gain 2.4 and 5 GHz and may build their own transmitters
  - unlicensed people may operate under supervision at all levels
  - regional secondary locators are optional, any suffix is allowed, and M8/M9 Intermediate calls replace 2x calls
- **Banks.** The Foundation and Intermediate banks are private, with three mock papers each (new set May 2026).
  Since 2026 the **entire Full bank is published online**.
  A **reference booklet** is supplied in the exam (EX307, EX308 and EX309).
- **Style**:
  - each question is tagged with its syllabus item, which shows a one-question-per-objective design
  - mostly sentence completions with a practical tone: workshop safety ("risk when drilling metal"),
    switching CW to FM mid-contact, the EMF meaning of "general public", choosing who to ask for help before calling Ofcom
  - easy distractors at Foundation level

### 4.5 Australia (ACMA)
- **Since 19 Feb 2024** amateurs operate under a **class licence**. The qualification is an ACMA recognition certificate.
  Exams are run by **ACMA-accredited assessors**, after the Australian Maritime College's deed ended.
  Foundation, Standard and Advanced remain as levels.
- **Components**: theory, regulations and a **practical assessment**.
  - Written parts need **≥70%**.
  - In the practical, the assessor judges competence.
  - A resit must wait **≥3 months** and use a different paper.
- **Question counts** are not verified because the ACMA pages were blocked. A third-party site gives Advanced theory as 50 questions in 90 min
  (pass 35) and regulations as 30 questions in 30 min (pass 21), consistent with 70%.
- **Stands out**: the **practical** component survives here while the UK removed it. That supports an interactive
  "station setup / operate a QSO" simulation in our site.

### 4.6 Netherlands (RDI; exams by CBR division CCV)
- **Levels**: N (CEPT Novice) and F (HAREC). There is no need to pass N before F.
- **New N exam requirements (RZAM-N) from 1 Dec 2024**: **digital exam, 40 questions, 75 min, cut-off 72.5% (29/40)**.
  Earlier N papers used 3 options per question.
- **F exam**: 50 questions, 4 options, 35 to pass (70%), 105 min (2022 data).
- **Pass rates**: about 85% at N and about 63% at F (May 2022 sitting). F is markedly harder.
- **Syllabus document structure**: *Eindterm* (learning outcome) → *Toetsterm* (assessable objective) → *Afbakening*
  (the explicit scope of what may be asked). This is a good model for our tagging. NL N also includes resistor colour code.

### 4.7 Slovakia
- I could not find a current, reliable primary source. The only accessible article (cq.sk) describes the old A–D class
  system with Morse and pre-euro fees, so it is outdated. The current decree is 291/2022 Z.z., which links class N to CEPT Novice.
  Not used further.

**Cross-country patterns worth reusing.**
- Blueprints that draw one question per group or objective.
- Pass marks per *part* (Germany, Ireland, Direct to Full).
- Reference sheets supplied in the exam.
- Score tiers that unlock privileges (Canada).
- Picture and display-reading questions (Germany).
- Practical competence checks (Australia).

---

## 5. Question pattern catalogue

Legend:
- `[P]` = suits parametric generation (random but "nice" numbers, key computed, distractors generated from misconceptions)
- `L1/L2/L3` = typical difficulty
- In each example, ✔ marks the correct option

### A1 Safety
- **P01 Fuse rating from load.** Compute I = P/V and pick the next standard fuse above it. `[P] L2`
  Ex: A 230 V linear amplifier PSU draws 920 W at full load. Which plug fuse gives protection without blowing in normal use?
  A) 3 A B) 5 A ✔ C) 13 A D) 2 A
- **P02 Where is the high voltage on the antenna?** Locate the voltage maxima on dipoles, end-feds and verticals. `L1`
  Ex: On a resonant half-wave dipole fed at its centre, where should you be most careful to keep people from touching the wire?
  A) at the feed point B) at the two ends ✔ C) at the balun D) the voltage is the same everywhere
- **P03 RF exposure vs distance and power.** Far-field power density goes as P/d². `[P] L2`
  Ex: At 6 m from your antenna, the power density is calculated to be 4 times the guideline level. If nothing else changes, what is the shortest distance that meets the guideline?
  A) 9 m B) 12 m ✔ C) 24 m D) 18 m
- **P04 Shock response order.** Ordering or scenario: isolate, don't touch, call for help, CPR. `L1`
  Ex: A friend is still holding a live chassis and can't let go. What should you do first?
  A) pull them away by the arm B) switch off or isolate the supply ✔ C) pour water on the equipment D) start CPR
- **P05 Mechanical, battery and lightning hazards.** Scenario questions on masts, guying, LiPo charging and storm precautions. `L1–L2`
  Ex: A thunderstorm is approaching. Which action best protects your station?
  A) reduce power to QRP B) disconnect feed lines and ground them outside the house ✔ C) switch the rig to receive D) unplug the microphone

### A2 Interference & immunity
- **P06 Entry-path diagnosis.** Decide whether pickup is via the antenna input, the connected leads or direct radiation. `L2`
  Ex: The neighbour's TV breaks up only while its rooftop aerial is connected and you transmit on 2 m. What is the most likely entry path?
  A) mains lead B) the aerial input ✔ C) direct pickup by the circuit board D) the HDMI cable
- **P07 Pick the right remedy, or spot the useless one.** Choose between a TX low-pass filter, a victim-side filter, ferrites and shielding. `L2`
  Ex: Your transmissions are heard clearly on a neighbour's powered speakers. Which step is LEAST likely to help?
  A) ferrite chokes on the speaker leads B) a low-pass filter at your transmitter output ✔ C) moving your antenna further away D) ferrite on the speaker mains lead
- **P08 Where does the harmonic land?** Compute n × f. `[P] L2` This is a fun pattern: 2 m harmonics land in 70 cm and ISM bands.
  Ex: The 3rd harmonic of a 144.5 MHz transmission falls on
  A) 289.0 MHz B) 433.5 MHz ✔ C) 432.0 MHz D) 48.2 MHz
- **P09 Intermodulation products.** Compute 2f₁−f₂ and 2f₂−f₁. `[P] L3`
  Ex: Strong signals on 145.000 and 145.025 MHz mix in a receiver front end. Which third-order product is produced?
  A) 145.050 MHz ✔ B) 145.0125 MHz C) 290.025 MHz D) 0.025 MHz

### A3 Electrical, electromagnetic and radio theory
- **P10 Ohm's law and the power triangle.** Given any two of V, I, R and P, find another. `[P] L1–L2`
  Ex: A 47 Ω dummy load dissipates 12 W. What voltage is across it?
  A) 0.26 V B) 23.7 V ✔ C) 564 V D) 3.9 V
- **P11 Battery runtime and energy.** Use Ah, A and Wh. `[P] L2`
  Ex: A receiver draws 1.5 A from an 18 Ah battery. Roughly how long will it run?
  A) 27 h B) 12 h ✔ C) 1.2 h D) 216 h
- **P12 Peak, peak-to-peak and RMS.** `[P] L1–L2`
  Ex: A scope shows a sine wave of 34 V peak-to-peak. Its RMS value is about
  A) 24 V B) 17 V C) 12 V ✔ D) 48 V
- **P13 Frequency ↔ wavelength and band naming.** `[P] L1`
  Ex: A signal on 50.2 MHz has a wavelength of about … and lies in which ITU band?
  A) 6 m, VHF ✔ B) 6 m, HF C) 60 m, HF D) 0.6 m, UHF
- **P14 dB arithmetic in a chain.** Add the gains and losses, then convert. dBW ↔ W included. `[P] L2–L3`
  Ex: 5 W drives a 13 dB amplifier and the signal then passes through a 3 dB feed-line loss. What power reaches the antenna?
  A) 15 W B) 50 W ✔ C) 65 W D) 100 W
- **P15 Mode bandwidth.** Use Carson's rule for FM and compare SSB, AM and CW. `[P] L2`
  Ex: FM with 2.5 kHz peak deviation and audio up to 3 kHz occupies approximately
  A) 5.5 kHz B) 6 kHz C) 11 kHz ✔ D) 2.5 kHz
- **P16 Read the waterfall or spectrum.** Identify the mode or sideband from a picture. Asymmetric energy above the carrier means USB. `L2`
  Ex (with figure): The waterfall shows a 2.7 kHz-wide band of speech energy just *below* the dial-frequency marker, and no carrier line. The mode is
  A) USB B) LSB ✔ C) AM D) FM
- **P17 Sampling, Nyquist and aliasing.** `[P] L2–L3`
  Ex: An ADC samples at 48 kHz with no anti-alias filter. A 30 kHz tone at the input appears in the output at
  A) 30 kHz B) 18 kHz ✔ C) 78 kHz D) 24 kHz
- **P18 Bit rate vs symbol rate.** `[P] L2`
  Ex: A 4-PSK (QPSK) signal runs at 1200 symbols per second. What is its bit rate?
  A) 600 bit/s B) 1200 bit/s C) 2400 bit/s ✔ D) 4800 bit/s

### A4 Components & circuits
- **P19 Series and parallel networks.** `[P] L2`
  Ex: Two 100 Ω resistors in parallel are connected in series with a 150 Ω resistor. The total resistance is
  A) 350 Ω B) 200 Ω ✔ C) 60 Ω D) 250 Ω
- **P20 Reactance trend and phase.** Qualitative: how X_L and X_C change with f, and which leads (current leads in C, lags in L). `L1–L2`
  Ex: You double the frequency applied to a capacitor. Its reactance
  A) doubles B) halves ✔ C) is unchanged D) quadruples
- **P21 Identify the filter.** Use the circuit or response curve, including series vs parallel LC as acceptor vs rejector. `L2`
  Ex (figure): A parallel LC circuit is placed *in series* with the signal path. Near its resonant frequency it acts as a
  A) band-stop ✔ B) band-pass C) low-pass D) high-pass
- **P22 Transformer ratios.** Voltage follows the turns ratio and impedance follows the turns ratio squared. `[P] L2`
  Ex: An unun must transform 50 Ω to 450 Ω. What turns ratio does it need?
  A) 1:9 B) 1:3 ✔ C) 1:4.5 D) 1:81
- **P23 LC resonance.** Use f = 1/(2π√LC). CEPT asks for it, but Ireland treats it as qualitative, so mark it L3 "dig deeper". `[P] L3`
  Ex: 10 µH resonates with 100 pF at about
  A) 503 kHz B) 5.03 MHz ✔ C) 50.3 MHz D) 1.59 MHz

### A5 Transmitters & receivers
- **P24 Name the missing block.** Show a block diagram with one block blanked (superhet, SSB TX, PLL, SDR). `L2`
  Ex (figure, SDR receiver): antenna → band-pass filter → [ ? ] → FPGA/DSP → audio. The missing block is the
  A) ADC ✔ B) DAC C) product detector D) balanced modulator
- **P25 Image frequency.** f_image = f_signal ± 2·IF, depending on which side the LO sits. `[P] L2–L3`
  Ex: A receiver with a 10.7 MHz IF and its LO *above* the signal is tuned to 145.000 MHz. Its image is at
  A) 155.7 MHz B) 166.4 MHz ✔ C) 134.3 MHz D) 123.6 MHz
- **P26 Match the receiver weakness to the symptom.** The candidates are sensitivity, selectivity, blocking, cross-modulation and reciprocal mixing. `L2–L3`
  Ex: A strong local station 20 kHz away, which you cannot hear, makes the weak signal you are listening to drop in level each time it transmits. This is
  A) image response B) blocking / desensitisation ✔ C) poor sensitivity D) AGC failure
- **P27 Diagnose the transmitter fault.** Key clicks, chirp, splatter, parasitics or harmonics, from a report or a scope trace. `L2`
  Ex: Stations report that your CW note "slides" slightly at the start of every dot and dash. What are they hearing?
  A) key clicks B) chirp ✔ C) splatter D) hum

### A6 Antennas & transmission lines
- **P28 Antenna dimensions.** Half-wave ≈ 143/f(MHz) m and quarter-wave ≈ 71.5/f. `[P] L1–L2`
  Ex: A wire half-wave dipole for 7.1 MHz is roughly how long overall?
  A) 10 m B) 20 m ✔ C) 40 m D) 42 m
- **P29 ERP and EIRP budget.** Combine P, feed loss and gain in dBd vs dBi. `[P] L2–L3`
  Ex: 50 W, 2 dB feeder loss, and an antenna with 12 dBi gain. EIRP is
  A) 500 W ✔ B) 300 W C) 790 W D) 60 W
- **P30 Mismatch and SWR.** Z_L vs Z₀ gives SWR and the reflected fraction. Also cover what an ATU does and does not fix. `[P] L2–L3`
  Ex: A 50 Ω line feeds a purely resistive 25 Ω load. The SWR on the line is
  A) 1.5:1 B) 2:1 ✔ C) 0.5:1 D) 25:1
- **P31 Velocity factor and electrical length.** `[P] L2`
  Ex: You need an electrical quarter-wave at 145 MHz in coax with VF 0.66. The cut length is about
  A) 52 cm B) 34 cm ✔ C) 78 cm D) 26 cm
- **P32 Choose the line or balun for the situation.** Covers coax near metal, open-wire for multiband use, and common-mode chokes. `L2`
  Ex: A balanced dipole is fed directly with coax and the shack has "RF in the microphone". The most suitable fix is
  A) a longer coax run B) a current (choke) balun at the feed point ✔ C) a higher SWR D) a dummy load

### A7 Propagation
- **P33 Radio horizon.** d ≈ 4.12(√h₁ + √h₂) km, with h in metres. `[P] L2`
  Ex: Antennas at 16 m and 9 m. The approximate radio horizon path is
  A) 12 km B) 29 km ✔ C) 104 km D) 7 km
- **P34 Inverse-square law and free-space loss.** Doubling the distance costs 6 dB. `[P] L2`
  Ex: You move from 10 km to 40 km from a transmitter in free space. The received power drops by
  A) 6 dB B) 12 dB ✔ C) 30 dB D) 4 dB
- **P35 MUF from critical frequency.** Secant law, fc / sin(elevation) for a flat-earth approximation. `[P] L3`
  Ex: The F2 critical frequency is 7 MHz and the wave leaves at 30° elevation. The approximate MUF for that path is
  A) 3.5 MHz B) 8.1 MHz C) 14 MHz ✔ D) 21 MHz
- **P36 Name that propagation mode.** Scenario covering Es in summer on 6 m, aurora's "buzzy" CW, meteor pings, D-layer daytime absorption and ducting under a high-pressure system. `L1–L2`
  Ex: On a June afternoon, 6 m suddenly opens to stations 1000–2000 km away for an hour. The most likely mechanism is
  A) tropospheric ducting B) sporadic-E ✔ C) ground wave D) moon bounce
- **P37 Noise floor and link budget.** kTB + NF compared with the required SNR. `[P] L3`, as a dig-deeper item.
  Ex: Receiver bandwidth 2.4 kHz, noise figure 6 dB. The noise floor is about (−174 dBm/Hz reference)
  A) −174 dBm B) −140 dBm C) −134 dBm ✔ D) −110 dBm

### A8 Measurements
- **P38 Meter placement and loading.** An ammeter goes in series and a voltmeter in parallel. Also cover the effect of the meter's resistance. `L1–L2`
  Ex (figure, choose a circuit): Which drawing measures the LED current correctly?
- **P39 Read the oscilloscope.** Use divisions × V/div and time/div to get Vpp, V_rms and f. `[P] L2`
  Ex: A trace spans 4 divisions peak-to-peak at 2 V/div, and one cycle spans 5 divisions at 0.1 ms/div. Frequency and RMS voltage are
  A) 2 kHz, 2.8 V ✔ B) 200 Hz, 8 V C) 2 kHz, 5.7 V D) 20 kHz, 2.8 V

### B1 Phonetic alphabet
- **P40 Spell or decode a call sign.** Distractors use the classic wrong words (Able, Baker, Kilowatt, Nancy, Uruguay). `L1`
  Ex: Which is the correct way to spell "9H1ZQ"?
  A) Nine Hotel One Zebra Queen B) Nine Hotel One Zulu Quebec ✔ C) Nine Henry One Zulu Quebec D) Nine Hotel One Zulu Queen

### B2 Q-codes & abbreviations
- **P41 Situation → Q-code**, and question form vs answer form. `L1–L2`
  Ex: You want to ask, before calling CQ, whether the frequency is already in use. You send
  A) QRZ? B) QRL? ✔ C) QSY? D) QRV?

### B3 Distress & emergency
- **P42 What do you do when you hear distress traffic?** Also: the signal for each mode and the etiquette of emergency centres of activity. `L1–L2`
  Ex: While tuning you hear "MAYDAY" from a station nobody seems to answer. Your best first action is to
  A) call CQ on the same frequency to gather help B) stop transmitting, listen and write down every detail ✔ C) change frequency so you don't interfere D) ask the station for its licence details

### B4 Call signs
- **P43 Parse or validate a call sign.** Cover prefix → country, ITU format rules (the suffix must end in a letter), portable and mobile suffixes, and visitor format. `L1–L2`
  Ex: Under T/R 61-01, the holder of OM1ABC operating in Germany identifies as
  A) OM1ABC/DL B) DL/OM1ABC ✔ C) DL1ABC D) OM1ABC/P only

### B5 Spectrum allocation & band plans
- **P44 Is the signal inside the band or segment?** Use the dial frequency, the sideband and the occupied bandwidth. `[P] L2–L3`
  Ex: Your USB signal occupies from the dial frequency up to 2.7 kHz above it. Near the top of the 14.000–14.350 MHz band, which dial setting puts part of your signal outside the band?
  A) 14.300 MHz B) 14.340 MHz C) 14.346 MHz D) 14.349 MHz ✔
- **P45 Primary vs secondary allocation, and what each status obliges you to do.** `L1–L2`
  Ex: On a band where amateurs have secondary status, you must
  A) have priority over other services B) not cause harmful interference to primary services and accept interference from them ✔ C) use only CW D) use maximum 10 W

### B6 Social responsibility & code of conduct
- **P46 Etiquette dilemma.** Scenarios on pile-ups, DX cluster use, tuning up, and handling a rude station. `L1–L2`
  Ex: A station deliberately jams a net you are part of. The recommended response is to
  A) tell them off on air B) ignore them on air and report it through the proper channel ✔ C) increase power to override them D) play music to block them

### B7 Operating procedures & non-interference
- **P47 Order the contact.** Drag to order: listen, ask "frequency in use?", CQ, answer, exchange, sign-off with calls. `L1–L2`
- **P48 Signal reports.** Decode or encode RS(T) values. `L1`
  Ex: You give "RST 579". You are saying the signal is
  A) barely readable, strong, with a rough tone B) perfectly readable, fairly strong, pure tone ✔ C) readable with difficulty, S7, chirpy D) unreadable, S9, pure tone

### B8 ITU Radio Regulations
- **P49 Article 25 essentials.** International contacts are allowed unless an administration objects. No encoding to obscure meaning. Third-party traffic only in emergencies unless agreed. Identify at short intervals. `L1–L2`
  Ex: In a contact between amateurs in two countries, which is NOT allowed by the ITU rules?
  A) personal remarks B) talking about your equipment C) messages encoded to hide their meaning ✔ D) exchanging signal reports
- **P50 Emission designators and ITU Regions.** `L1`
  Ex: "F3E" denotes
  A) SSB telephony B) FM telephony ✔ C) Morse by on–off keying D) FSK teleprinter

### B9 CEPT regulations
- **P51 Using T/R 61-01 and HAREC.** Cover who may use it (non-residents, temporary stays), the call-sign format, the absence of protection from interference, and what HAREC is for (getting a licence when you move to another country). `L1–L2`
  Ex: A CEPT licence holder visiting another participating country
  A) may claim protection from interference B) must follow the host country's rules and band limits ✔ C) may stay and operate indefinitely D) uses their home power limits

### B10 National law & licence conditions
- **P52 Licence obligations and logs.** Run these from a **national ruleset table** so the content isn't hard-coded to Ireland. `L1–L2`
  Ex: The main reason regulators expect a station log to be kept is to
  A) prove contest scores B) give a record that helps investigate interference ✔ C) track QSL cards D) estimate electricity use

**Parametric-friendly set**:
- safety: P01, P03
- interference: P08, P09
- theory: P10–P15, P17, P18
- components: P19, P22, P23
- TX/RX: P25
- antennas and lines: P28–P31
- propagation: P33–P35, P37
- measurements: P39
- band plans: P44

These cover Ohm's law, wavelength, dB, EIRP, radio horizon, image frequency, harmonics, Nyquist, Carson's rule, SWR and battery runtime.

---

## 6. Common misconceptions and distractor ideas

Each misconception below should become a **named distractor generator** or a **tagged static distractor**.
- **Electricity and resistors**:
  - current is "used up" by a load
  - parallel resistors *increase* the total
  - P ∝ V (forgetting V²/R)
  - mixing up kW and kWh, or Ah and Wh
  - EMF treated as terminal voltage under load
- **AC**:
  - multiplying by 0.707 vs 1.414 vs 2.83, which gives the factor-of-2 and √2 slips
  - "RMS = average"
  - lead and lag swapped between C and L
- **dB**:
  - multiplying dB values, or adding them as linear watts
  - using 20·log for power
  - 6 dB read as "double" (it is 4× power)
  - dBd vs dBi (2.15 dB), dBW vs dBm (30 dB)
  - a negative dB result reported as a negative wattage
- **Waves**:
  - forgetting the MHz → m factor of 300
  - velocity factor making cable *longer*
  - polarisation decided by frequency instead of element orientation
- **Resonance and components**:
  - series vs parallel LC swapped (acceptor vs rejector)
  - "higher Q = wider bandwidth"
  - X_C *increasing* with frequency
  - transformer impedance ratio taken as equal to the turns ratio
  - transformers expected to work on DC
- **Modulation**:
  - SSB thought to carry a carrier
  - FM bandwidth taken as just 2 × deviation or 2 × audio
  - baud = bit/s for every scheme
  - LSB/USB use thought to be legally mandated (it is a convention)
- **DSP/SDR**:
  - Nyquist limit taken as the sample rate itself
  - "more bits → wider bandwidth" (it gives dynamic range, about 6 dB per bit)
  - the FFT seen as a filter
  - aliasing thought to happen after the ADC
- **TX/RX**:
  - image confused with the IF
  - sensitivity confused with selectivity, or AGC with squelch
  - "a linear amp is needed for FM"
  - splatter blamed on the antenna
  - "more power fixes weak copy"
- **Feed lines and antennas**:
  - an ATU at the rig "fixes the antenna"
  - SWR seen as an efficiency figure in itself
  - Z₀ thought to depend on cable length
  - gain seen as creating power
  - dipole ends thought to be at low voltage
- **Propagation**:
  - the D layer seen as reflecting rather than absorbing
  - MUF, critical frequency and LUF swapped
  - higher bands expected to be best at night
  - "VHF is only line of sight"
  - skip zone confused with fading
- **Measurements**:
  - an ammeter placed in parallel
  - meter loading ignored
  - an average-responding meter used on a square wave
  - the scope x-axis read as voltage
  - an SWR meter assumed to be accurate at any point on the line
- **EMC**:
  - "interference is always the transmitter's fault" (often it is the victim's immunity)
  - a low-pass filter at the TX expected to cure fundamental overload
  - "earthing cures everything"
- **Safety**:
  - "voltage kills, current doesn't" (or the reverse oversimplified)
  - fuses thought to protect people (RCDs do)
  - capacitors assumed discharged once switched off
  - RF exposure confused with ionising radiation
- **Regulations**:
  - CEPT licence = permanent residence rights
  - band plans = law everywhere
  - secondary status = "shared equally"
  - encryption allowed for privacy
  - broadcasting allowed
- **Operating**:
  - QRZ? read as "what's your call?" in general use
  - QSL read as cards only
  - calling over a DX station
  - CQ without listening first
  - "73s" style errors
- **Call signs and phonetics**:
  - suffix ending in a digit
  - visitor prefix placed after the call
  - non-ITU words (Able, Baker, Kilowatt, Nancy, Uruguay)

**Distractor generator recipes** for parametric items:
- unit-prefix slip (×10³)
- factor-of-2 error (peak vs p-p)
- √2 error (RMS)
- forgotten square or square root (impedance ratio, inverse-square law)
- wrong log factor (10 vs 20)
- sign error on a loss
- dBd/dBi mix-up
- using the sum instead of the difference (image, IMD)
- the "right number, wrong unit" option
- an adjacent band edge or neighbouring ITU Region

---

## 7. UX insights from the platforms

**Copy.**
- **Two separate meters: coverage and mastery.** Use hamstudy's "seen %" plus a recency-weighted mastery score.
  Its aptitude score weights the last answer 50%, the one before 25%, and so on over the last 10 answers. Mastery can never exceed coverage.
  **Explain the metric in the UI**, because hamstudy's users misread it.
- **"Predicted score if you sat the exam today", with a band.**
  HamTestOnline says a 75% prediction could mean anything from 65% to 85%, while 85% or more makes a pass likely.
  We should show it **per section**, plus P(pass both sections).
- **Per-topic stacked bar: unseen / weak / reviewing / learned** (HamTestOnline). This is our weakness map.
- **Scheduling.** Repeat low-score items sooner and only add new material when nothing is due (HamTestOnline). Balance easy and hard items with a sliding scale to avoid frustration (hamstudy).
- **Practice modes**:
  - study (SRS)
  - weak areas first
  - unseen first
  - simulated exam following the blueprint
  - topic picker
  - "most-missed" once we have multi-user data
- **Hide-distractors mode** (hamstudy): recall the answer before seeing options. Make it a "hard mode" toggle and award bonus points.
- **50ohm lesson model**:
  - one idea per micro-page with a worked example
  - a small interactive widget (frequency ↔ wavelength)
  - a badge on formulas that appear on the exam formula sheet
  - inline exam-style questions with instant feedback
  - a short video and slides per chapter
  - an upgrade path between levels
- **Exam simulation results by part, with pass/fail per part** (50ohm). Offer the official-style aids during mocks: reference card and calculator.
- **Hints that open the formula or a worked calculation** (HamTestOnline), and an "Explain" button on every item.
- **Share progress with a mentor** (hamstudy app; DARC "Ausbildungspaten"). This comes later, with accounts.
- **Light streaks and per-lesson progress** (Ham Radio Prep app). A score tier as a stretch goal (Canada's 80% "Honours").

**Avoid.**
- **Verbatim drilling that rewards pattern matching.** One hamstudy user crammed, spotted words that appeared only in correct answers, and still failed the first attempt.
  Counter with option shuffling, length and wording lint, parametric variants, and scenario re-framings of the same concept.
- **"All these choices are correct"** and similar patterns (common in US pools). They teach test-taking, not radio.
- **Practice exams used as the main study tool.** Both hamstudy and HamTestOnline warn against this. Position mocks as a *gauge*.
- **Opaque metrics, with no way to reset or study by section** (recurring requests to hamstudy). Allow session resets and per-section study.
- **Passive video-first content and walls of regulation text.** Turn regulation chapters into scenarios ("you're in a pile-up…", "you're visiting Malta…").
- **Gamification that rewards time spent rather than learning.** Award points for *mastery gains* and *spaced* returns, not for clicking.
- **A single overall score**, which hides a failing section B.
- **Ads, donation pop-ups and sponsor banners** that interrupt study flow.

---

## 8. Question style guide for our bank

**Stem.**
- Prefer a complete question. Sentence completion is allowed when it reads naturally.
- One concept per item. A typical stem is ≤ 35 words; scenario stems are ≤ 60 words.
- Put all needed values in the stem, with units and SI spacing ("50 Ω", "7.1 MHz").
- Use scenario stems for safety, EMC, operating, code of conduct and regulations. Use short direct stems for definitions.
- Negative stems ("NOT", "LEAST") are allowed only when the concept requires them. Write the word in capitals and keep them ≤ 10% of the bank.
- Never use "all/none of the above", "both A and B", or trick wording.
- Figures (block diagrams, waterfalls, scope traces, circuits, band-plan snippets) are encouraged. Each figure needs alt text and must not rely on colour alone.

**Options.**
- Exactly 4 options, with **one unambiguously correct** answer: "best" must be defensible from our lesson text.
- Keep options homogeneous in grammar, length and specificity. **Lint rule**: the key must not be the uniquely longest option in more than about 30% of items.
  It also must not be the only option that repeats a stem keyword or the only one with hedging words ("usually", "may").
- Numeric options: sort ascending, use the same unit and significant figures, avoid overlapping ranges, and keep them ≥ 10% apart.
- Shuffle the order at render time, except for numeric or naturally ordered sets.
- **Every distractor maps to a named misconception tag** (see §6). That lets the explanation say *why* the learner's pick
  was tempting, and lets the weakness map show misconception patterns, not just topics.
- Joke distractors are allowed only in L1 "warm-up" items outside mock exams, and at most one per item.

**Difficulty.**
- **L1 recall and recognise**: definitions, symbols, Q-codes, phonetics, identifying a block.
- **L2 apply**: a one-step calculation, interpreting a scenario, picking a remedy.
- **L3 analyse**: a multi-step chain (dB budget, image frequency plus filter choice, link budget), diagnosis from mixed evidence,
  or a cross-chapter item.
- Suggested mock-exam mix: about 30% L1, 50% L2, 20% L3. Chapter quizzes skew L1–L2. "Boss" questions are L3.

**Explanation**, shown after answering:
1. One-line verdict: why the key is right, citing the rule or formula.
2. One line per distractor naming the misconception ("You used 20·log — that's for voltage ratios").
3. For calculations, a worked solution **with the instance's actual numbers**.
4. A deep link to the lesson section and layer: gist, core, dig deeper or rabbit hole.
5. An optional "rabbit hole" fun fact, ≤ 2 sentences.

Keep it to 40–120 words, excluding the worked steps.

**Tagging schema** per item:
- `id`, `version`, `status` (draft/reviewed/retired)
- `section` (A1…B10) and `cept_ref` (e.g., `a.1.9`, `b.2`, `c.1`)
- `chapter`, `lesson_anchor`, `concepts[]` and `prereq_chapters[]` (used to mix cumulative questions)
- `difficulty` (1–3) and `cognitive` (recall/apply/analyse)
- `misconceptions[]` on each distractor
- `parametric` (bool), plus `generator` (formula, parameter sets, rounding, distractor recipes) and `seed`
- `jurisdiction`: `generic` | `iaru_r1` | `ie` | … Band edges, power limits and emergency frequencies come from a **ruleset table**,
  not from literals in the stem.
- `has_figure` and `figure_ref`
- `exam_eligible` (bool), since mocks use only reviewed L1–L3 items that are not jokes
- `inspiration` (free-text note naming the pattern source, *never* copied text)

**Parametric generator rules.**
- Draw values from curated "nice" sets: E12 resistor values, real amateur bands, common powers (5/10/25/50/100 W) and standard fuses.
- Compute the key in code. Generate distractors with the misconception recipes, then de-duplicate and enforce the 10% spacing rule.
- Check physical plausibility (no 3 kW handheld, no 0.2 Ω dummy load). Round to sensible significant figures and show units the same way in every option.
- Store the seed with every attempt so a review shows exactly what the learner saw.

**Bank size and blueprint.**
- Mock exams follow the HAREC/IRTS counts (A1 5, A2 4, A3 4, A4 3, A5 4, A6 4, A7 4, A8 2; B1 1, B2 3, B3 3, B4 3, B5 4,
  B6 3, B7 5, B8 2, B9 3, B10 3).
- Pass mark is 18/30 per section, and the result screen shows each section separately.
- Aim for ≥ 10× the exam count per subsection over time (the NCVEC rule of thumb), so about 600 items. Parametric items count as many.
- Start with ≥ 8 items per subsection, with at least 2 scenario items and at least 2 parametric items wherever the topic allows.
