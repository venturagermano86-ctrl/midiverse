---
name: house-track-director
description: Plans club-ready Italian/European house tracks with a locked arrangement, drum, bass, synth, vocal, delay, and delivery checklist. Use when the user wants a house track plan, Logic Pro house session brief, Germano-style gold-lock arrangement, kick/hat/clap writing rules, Arturia V Collection patch direction, dual-vocal call-response layout, or premaster/master naming for a 5–8 minute house record.
---

# House Track Director

Turns a short brief into a full club-house production plan: structure, drums, bass, synths, vocals, Stereo Delay lock, and file delivery. Built for producers who want a specific Italian house lock instead of generic “4-on-the-floor” advice.

## What to ask the user first

Collect in one pass. Required marked with *.

1. *Working title (or ask you to invent one)
2. *BPM (default 124 if unset)
3. *Mood / energy (e.g. late-night club, warm peak-time, rolling groove)
4. Key / root (optional; invent a coherent minor/modal house key if missing)
5. DAW (default Logic Pro)
6. Instrument limit (default Arturia V Collection only for synths/bass)
7. Vocals? (yes/no; default yes with dual dry + Delay Designer wet)
8. Reference keepers to respect by name only (never overwrite): last 10 + Hold The Mark CLOSED + Spin The Gate CLOSED
9. Output language (default English plan; Italian labels OK if requested)

If the user sends only a title + mood, proceed with defaults and state them.

## How to do it

1. Read `references/gold-lock.md` and lock the non-negotiables (drums, hats, clap, bass continuity, synth micro-variation, vocal dual path, ending descent, length).
2. Read `references/arrangement.md` and draft a bar-accurate map for ~5–8 minutes (typically 160–256 bars at 124 BPM). Mark 8-bar cells for hat states: CH / CH+OH / OH — never CH-off whenever OH is on for the whole track.
3. Design kick + bass as a pair: continuous bass (6–8 hits/bar), unique notes and writing; place kick+bass pausette cells where melody stays and the groove restarts. Never solo kick.
4. Design synths: same giro/motif family, micro neighbor ±1 rare on a long ~64-bar cycle, few slots. Each synth line must differ in contour and implied Arturia preset family. Never reuse the same VST+similar notes as another published plan in the same session.
5. If vocals on: dual tracks only — one dry fixed, one Delay Designer wet; call-response ≥2 words; one voice per track; no zombie/choir stacks unless asked.
6. Apply Stereo Delay lock from `references/delay-preset.md` to synth, pad, and stab only — never drums, never vox (vox wet = Delay Designer).
7. Write delivery block from `references/naming-delivery.md`: premaster −3 dB 24-bit + club master filenames.
8. Run the Quality bar checklist before delivering.
9. Optionally show one short alternate title if the given title collides with keepers.

## Quality bar

A great deliverable has:

- Exact 8-bar cell map with hat states that mix together-cells and alternate-cells
- Continuous bass writing (not sparse long notes)
- At least one kick+bass pausette with melody holding
- Descending ending (elements drop / fade / land) — no hard cut
- Delay lock values present for synth/pad/stab
- Unique title; keepers named as do-not-overwrite
- Concrete Arturia role suggestions (instrument family + sonic job), not empty “use a synth”

Common mistakes to avoid:

- Sparse closed hats when CH is on
- Removing closed hats every time OH appears
- OH too loud (keep oh_scale ~0.34–0.38)
- Clap poking (clap_g ~0.32)
- Stereo Delay on drums or vox
- Static one-note bass or synth

## Output

Deliver one Markdown plan with these sections in order:

1. **Brief** — title, BPM, key, mood, length target
2. **Gold lock** — bullet confirmation of non-negotiables applied
3. **Arrangement map** — table or list by bar ranges / 8-bar cells
4. **Drums** — kick sample family (Kick 09 default), hats (Hats 08 default + OH rotate note), clap enter/exit
5. **Bass** — note set, rhythm density, pausette bars
6. **Synths / pads / stabs** — roles, contour notes, Arturia direction, delay yes/no
7. **Vocals** (if on) — dry + wet lines, call-response phrases (≥2 words each)
8. **Mix / FX locks** — Stereo Delay preset name + numbers; Delay Designer for wet vox only
9. **Delivery** — exact filenames for `demo premaster/` and `demo master/`
10. **Session checklist** — 8–12 producer actions to execute in the DAW

Keep the plan actionable in one Logic session. No audio rendering is performed by this Skill.

## Limits

- Does not generate or bounce audio, MIDI files, or stems.
- Does not guarantee chart or club success; it delivers a production plan.
- Arturia V Collection is the default synth universe; if the buyer uses other VSTs, adapt roles but keep the lock rules.
- Not legal, sample-clearance, or distribution advice.
- Never instruct overwriting keeper titles or existing keeper files.
