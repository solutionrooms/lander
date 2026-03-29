# Audio Events Reference (Quick Lookup)

## Sound Palette

| Sound | Frequency | Duration | Trigger | Stop | Voice Count |
|-------|-----------|----------|---------|------|-------------|
| **Thrust** | 120–140 Hz | Sustain | `thrusting=true` | `thrusting=false` | 1 (mono) |
| **Lateral Move** | 1200 Hz | ~100 ms | Rotation input | Auto-decay | 1 (stereo pan) |
| **Proximity Alert** | 600→1200 Hz sweep | ~150 ms/beep | Distance < threshold | Distance > threshold | 1 per beep |
| **Safe Landing** | 400 Hz + 600 Hz | ~800 ms | Phase → `landed` | Auto-fade | 2 (harmony) |
| **Crash** | 60 Hz + 4000 Hz noise | ~200 ms | Phase → `crashed` | Auto-fade | 2 (bass + noise) |
| **Fuel Low** | 850 Hz + 4 Hz vibrato | ~200 ms/beep | Fuel < 25% | Fuel > 25% | 1 per beep |
| **Level Start** | 800 Hz | ~270 ms | Phase → `playing` | Auto-fade | 1 (mono) |

## Mixing Hierarchy

```
CRITICAL:    Proximity Warning, Crash (interrupt all others)
  ↓
HIGH:        Thrust, Lateral Movement, Safe Landing, Fuel Low
  ↓
MEDIUM:      Level Start
```

**Ducking Targets (future M2):**
- Crash: All others → mute
- Proximity: Thrust, Movement → -6 dB
- Fuel Low: Thrust → -3 dB

## Concurrency Rules

| Sound | Max Instances | Retrigger Behavior |
|-------|---|---|
| Thrust | 1 | New press replaces previous (seamless) |
| Lateral Move | 1 | Each direction input creates new chirp |
| Proximity Alert | 1 per beep | Beep rate increases as distance decreases |
| Safe Landing | 1 (one-shot) | Not retriggerable until next level |
| Crash | 1 (one-shot) | Not retriggerable until next level |
| Fuel Low | 1 per beep | Beep rate: 1 beep/2sec (normal), 1 beep/1sec (critical <10%) |
| Level Start | 1 (one-shot) | Not retriggerable until next level |

## API Reference

### AudioManager Methods

```typescript
// Positive feedback / state-triggered sounds
playLevelStart(): void
playSafeLanding(): void
playCrash(): void

// Continuous/state-held sounds
playThrust(): void
stopThrust(): void

// Directional input sounds
playLateralMove(direction: -1 | 0 | 1): void  // -1=left, 0=neutral, 1=right

// Threshold-based recurring alerts
playProxWarning(distance: number): void       // 0–1 range; 0=critical, 1=safe
stopProxWarning(): void

playFuelLow(fuelPercent: number): void        // 0–1 range
stopFuelLow(): void

// Volume control
setMasterVolume(vol: number): void            // 0–1 range

// Cleanup
cleanup(): void
```

## Volume Targets (dB SPL, Placeholder)

| Sound | Target | Rationale |
|-------|--------|-----------|
| Thrust | 60–70 dB | Prominent, shouldn't dominate |
| Lateral Movement | 50–60 dB | Subtle, barely intrusive |
| Proximity Alert | 65–75 dB | Urgent (varies by distance) |
| Safe Landing | 65–70 dB | Satisfying success feedback |
| Crash | 70–80 dB | Attention-grabbing (failure) |
| Fuel Low | 55–65 dB | Noticeable but not disruptive |
| Level Start | 60 dB | Clear marker, anticipation |

## Frequency Characteristics

| Purpose | Freq Range | Why |
|---------|-----------|-----|
| **Thrust (tension cue)** | 120–200 Hz | Sub-bass presence, mechanical feel |
| **Movement (precision)** | 800–2000 Hz | High, focused, responsive |
| **Alerts (urgency)** | 600–1200 Hz | Mid-high, easily noticeable |
| **Chime (positive)** | 400–600 Hz | Warmer, celebratory |
| **Crash (impact)** | 60 Hz + 4000 Hz | Very wide range = shock value |

## Panning & Spatialization

| Sound | Panning | Stereo Effects |
|-------|---------|---|
| Thrust | Mono center | N/A (no rotation input) |
| Lateral Move | **Directional** | Rotate Left → Pan L; Rotate Right → Pan R |
| Other sounds | Mono center | Future: spatial audio for proximity cues |

## Frequency Sweep Targets

| Sound | Start Freq | End Freq | Duration | Purpose |
|-------|---|---|---|---|
| Proximity Alert | 600 Hz | 1200 Hz | 150 ms | Upward sweep = urgency escalation |
| Fuel Low Vibrato | N/A (constant) | ±30 Hz LFO @ 4 Hz | ~200 ms | Analog warmth, slight modulation |

## Implementation Checklist

- [x] AudioManager class with Web Audio API synthesis
- [x] Thrust tone with pitch modulation
- [x] Lateral movement chirps with directional panning
- [x] Safe landing two-tone chime
- [x] Crash sound (bass impact + noise)
- [x] Fuel low periodic alert with vibrato
- [x] Level start pure tone
- [x] Game integration: phase transitions, input state handling
- [ ] Proximity warning (blocked on collision detection)
- [ ] Mixing hierarchy & ducking (future M2)
- [ ] Performance profiling & optimization
- [ ] Sample-based sound replacements (future M2)

## Known Limitations (Placeholder)

1. **No spatial audio** — proximity warning distance cue isn't spatialized yet (future: PannerNode)
2. **No mixing automation** — ducking rules are not yet implemented (future: GainNode envelope followers)
3. **No reverb/ambience** — space context is bare dry synthesis (future: ConvolverNode)
4. **Proximity alert pending** — blocked on collision system; currently integrated but inactive
5. **No music** — deliberately disabled per design brief; SFX-only approach

## Testing Checklist

- [ ] Verify thrust sound starts/stops with input (no clicks/artifacts)
- [ ] Confirm lateral move chirps pan correctly with rotation direction
- [ ] Test fuel low beep rate increases below 10% capacity
- [ ] Check landing chime plays cleanly without overlap
- [ ] Validate crash sound interrupts all other audio
- [ ] Level start tone plays once per level, fades cleanly
- [ ] No audio context errors in browser console
- [ ] Audio works on Chrome, Firefox, Safari, Edge
- [ ] Mobile browser audio gate (user gesture required) behaves correctly

