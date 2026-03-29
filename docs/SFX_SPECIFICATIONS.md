# Lander SFX Specifications (Placeholder)

## Sonic Direction
Sparse, analog-synth-influenced, tension-driven. Think 1970s space mission control — functional beeps, low hums, silence as a design tool.

---

## 1. THRUST

**Purpose:** Auditory feedback for sustained engine thrust.
**Emotional Intent:** Mechanical, powerful, precision-focused.
**Pillar:** Precision Tension

**Characteristics:**
- Frequency Range: 120–200 Hz (fundamentals), sparse harmonics
- Envelope: Gradual fade-in on start, sustains while thrust active, rapid fade-out on stop
- Duration: Variable, dependent on player input (0.1s min to infinite sustain)
- Pitch Modulation: Slight rise (120→140 Hz) during sustained thrust to suggest engine strain
- Quality: Analog synth character, very clean (no distortion or noise)

**Behavior:**
- Triggers when: Ship thrust becomes active (`ship.thrusting === true`)
- Stops when: Thrust input released (`ship.thrusting === false`)
- Concurrency: Single instance max (new thrust stops previous thrust)
- Priority: High (prevents dialogue/music from ducking excessively)
- Volume: 60–70 dB SPL (placeholder range, final mix may adjust)

**Mixing Notes:**
- Routes to: Main mix bus
- Ducking: None required in placeholder (no competing audio)
- Reverb: Dry only (space environment context built into design)
- Distance Attenuation: N/A (no spatial audio in placeholder)

---

## 2. LATERAL MOVEMENT

**Purpose:** Feedback for rotational/directional control of the ship.
**Emotional Intent:** Precise, delicate, responsive.
**Pillar:** Precision Tension

**Characteristics:**
- Frequency Range: 800–2000 Hz (high-pitched chirps)
- Envelope: Quick attack (2–5 ms), short sustain (50–150 ms), medium decay
- Duration: ~100 ms per chirp
- Panning: Left/right directional (left rotation → left pan, right rotation → right pan)
- Quality: Clean sine or triangle, minimal harmonics

**Behavior:**
- Triggers when: Rotation input detected (left/right directional change)
- Retrigger Rate: One chirp per ~200 ms of continuous rotation (not continuous tone)
- Concurrency: Single instance max (interrupts previous chirp)
- Priority: High
- Volume: 50–60 dB SPL

**Mixing Notes:**
- Routes to: Main mix + stereo panning bus
- Ducking: None
- Spatial Cue: Full L/R stereo separation for rotational intent

---

## 3. PROXIMITY WARNING (COLLISION ALERT)

**Purpose:** Alerts player to dangerous proximity to terrain/obstacles.
**Emotional Intent:** Urgent, escalating tension, safety critical.
**Pillar:** Precision Tension

**Characteristics:**
- Frequency Range: 600–1200 Hz, rising (increases in frequency as distance decreases)
- Envelope: Sharp attack (5 ms), short sustain, decays into next beep
- Duration: ~150 ms per beep, increasing rate as danger escalates
- Modulation: Frequency sweep from 600→1200 Hz over beep duration
- Quality: Sine wave, very clean

**Behavior:**
- Triggers when: Ship distance to nearest obstacle falls below safe threshold (e.g., < 30 pixels)
- Beep Rate: Inversely proportional to distance (closer → faster beeps)
  - Example: 30 px distance → 1 beep/sec; 10 px distance → 3 beeps/sec
- Concurrency: Single instance max (previous beep replaced by new one)
- Stops when: Distance increases above threshold or crash/landing occurs
- Priority: Critical (interrupts thrust if necessary)
- Volume: 65–75 dB SPL (threat-level-appropriate)

**Mixing Notes:**
- Routes to: Alert/warning bus (if hierarchy exists)
- Ducking: May duck thrust/movement sounds if alert active
- Frequency Rise: Essential to convey urgency

---

## 4. SAFE LANDING

**Purpose:** Positive feedback for successful landing.
**Emotional Intent:** Satisfying accomplishment, brief celebration.
**Pillar:** Escalating Mastery

**Characteristics:**
- Frequency Range: 400–800 Hz (two-tone chime)
  - Tone 1: 400 Hz (low note)
  - Tone 2: 600 Hz (higher note, rising interval = major third)
- Envelope: Medium attack (10 ms), decays over ~800 ms
- Duration: 400 ms tone1, 400 ms tone2, slight overlap
- Quality: Bell-like sine waves, clean and resonant
- Pitch Interval: Rising (ascending = positive reinforcement)

**Behavior:**
- Triggers once when: Ship phase changes to `landed`
- Sequence: Tone1 plays, immediately followed by Tone2
- Concurrency: Single instance (plays once, not retriggerable until next level)
- Priority: High (should be clearly audible)
- Volume: 65–70 dB SPL

**Mixing Notes:**
- Routes to: Main mix bus
- Ducking: Thrust/movement sounds should duck to allow clarity
- Resonance: Slight reverb decay okay to extend satisfaction
- No Sustain: Must fade completely by next event

---

## 5. CRASH

**Purpose:** Negative feedback for collision/unsafe landing.
**Emotional Intent:** Shock, failure, brief disruption.
**Pillar:** Precision Tension

**Characteristics:**
- Frequency Range: 50–200 Hz impact burst (very low) + 2000–5000 Hz noise burst
- Envelope:
  - Impact: Sharp attack (<5 ms), rapid decay (50 ms)
  - Noise: Overlaps with impact, decays slower (150 ms total)
- Duration: ~200 ms total (impact + noise decay)
- Quality: Low-freq distortion burst (impact) + filtered white noise (abrasion sound)
- Spectral Content: Very wide (impact dominates, noise fills high-freq)

**Behavior:**
- Triggers once when: Ship phase changes to `crashed`
- Attack: Immediate, no fade-in
- Concurrency: Single instance (not retriggerable)
- Priority: Critical
- Volume: 70–80 dB SPL (attention-grabbing)

**Mixing Notes:**
- Routes to: Main mix bus (high priority)
- Ducking: All other sounds should duck for clarity
- No Sustain: Must fade completely, allowing menu/retry prompt to breathe
- Distortion: Essential to convey damage/failure (no clean sine)

---

## 6. FUEL LOW (ALERT TONE)

**Purpose:** Recurring alert when fuel drops below safety threshold.
**Emotional Intent:** Urgency, time pressure, escalating stress.
**Pillar:** Precision Tension

**Characteristics:**
- Frequency Range: 700–1000 Hz (single tone, slight vibrato optional)
- Envelope: Medium attack (15 ms), short sustain, medium decay (100 ms)
- Duration: ~200 ms per beep
- Modulation: Optional slow vibrato (3–5 Hz LFO) for analog character
- Quality: Sine wave with slight analog warmth (not clean digital)

**Behavior:**
- Triggers when: Ship fuel falls below 25% of capacity
- Beep Rate: One beep every ~2 seconds when triggered (not continuous)
  - If fuel < 10%: One beep every ~1 second (increased urgency)
- Concurrency: Single instance max (new beep interrupts previous)
- Stops when: Fuel replenished above threshold, or game phase changes
- Priority: High (audible during gameplay but doesn't mask critical sounds)
- Volume: 55–65 dB SPL (noticeable but not disruptive)

**Mixing Notes:**
- Routes to: Alert bus
- Ducking: Slightly ducks thrust to remain noticeable
- Repetition: Rhythm of beeps conveys urgency (faster rate = more urgent)

---

## 7. LEVEL START

**Purpose:** Clear audio marker for level beginning, prepare player.
**Emotional Intent:** Focused, minimalist, anticipation.
**Pillar:** Minimalist Clarity

**Characteristics:**
- Frequency Range: 800 Hz (single, pure tone)
- Envelope: Medium attack (20 ms), short sustain (150 ms), rapid fade (100 ms)
- Duration: ~270 ms total
- Quality: Pure sine wave, extremely clean (no harmonics, no modulation)
- Spectral: Mono, single frequency only

**Behavior:**
- Triggers once when: Game phase changes to `playing` (level starts)
- Sequence: Single tone, no harmony or layering
- Concurrency: Single instance (not retriggerable until next level)
- Priority: Medium (allows thrust/movement feedback to be heard during level)
- Volume: 60 dB SPL (noticeable, not startling)

**Mixing Notes:**
- Routes to: Main mix bus
- Ducking: None required
- Transition: Fades completely; next sound (thrust, if player acts) plays cleanly
- Silence as Intent: Brief (~200 ms) silence after tone creates anticipation

---

## Audio Event Trigger Map

| Game Event | Sound | Trigger Condition | Stop Condition | Priority |
|---|---|---|---|---|
| Thrust active | Thrust | `ship.thrusting === true` | `ship.thrusting === false` | High |
| Rotation input | Lateral Move | Input detected (rotate L/R) | Input released | High |
| Proximity danger | Prox. Warning | Distance < threshold | Distance > threshold OR crash/land | Critical |
| Level starts | Level Start | Phase → `playing` | Fades out naturally | Medium |
| Ship lands safely | Safe Landing | Phase → `landed` | Fades out naturally | High |
| Ship crashes | Crash | Phase → `crashed` | Fades out naturally | Critical |
| Fuel critical | Fuel Low | `fuelRemaining < 0.25 * capacity` | Fuel replenished OR phase changes | High |

---

## Mixing Hierarchy (Placeholder)

1. **Critical:** Proximity Warning, Crash (interrupt all others)
2. **High:** Thrust, Lateral Movement, Safe Landing, Fuel Low
3. **Medium:** Level Start
4. **Future:** Background ambience (M2), music (disabled per brief)

**Duck Chain (when alert sounds play):**
- Crash → all sounds mute
- Prox Warning → Thrust and Lateral Movement reduce by 6 dB
- Fuel Low → Thrust reduces by 3 dB

---

## Implementation Notes (Placeholder)

- **Web Audio API:** Use `OscillatorNode` for tones, `BiquadFilterNode` for frequency sweeps/emphasis
- **Memory:** All sounds generated procedurally (no audio files), minimal memory footprint
- **Fallback:** If Web Audio unavailable, use `<audio>` elements with base64-encoded fallback clips
- **Latency:** Aim for <50 ms trigger latency on user input
- **Testing:** Verify beep rate calculations, panning direction on rotation input, frequency sweep timing

---

## Future Refinements (Milestone 2)

- Record high-fidelity analog synth samples for Thrust, Fuel Low
- Enhance Crash with sample-based impact (sub-bass rumble)
- Add subtle reverb/space ambience context
- Test proximity warning beep rate across difficulty levels
- Verify ducking mix during high-intensity encounters
- Refine Fuel Low rhythm to match game difficulty curve

