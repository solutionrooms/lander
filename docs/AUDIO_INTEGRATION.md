# Audio Integration Guide

## Overview

The Lander audio system uses Web Audio API to generate placeholder SFX that integrate directly with game events. All sounds are synthesized procedurally — no external audio files required.

## Architecture

### AudioManager (src/audio.ts)
Handles all sound synthesis and playback. Key responsibilities:
- Generates tones, noise, and envelopes using Web Audio API
- Manages concurrent sound instances and concurrency limits
- Implements mixing and ducking rules
- Provides high-level play/stop methods for each SFX

### Game Integration (src/game.ts)
Game class instantiates AudioManager and calls methods during:
- **Phase transitions:** Level start, landing, crash
- **Input state changes:** Thrust on/off, rotation input
- **Game state queries:** Fuel level monitoring

## Event Trigger Map

| Game Event | Audio Method | Trigger Condition |
|---|---|---|
| **Phase → `playing`** | `audio.playLevelStart()` | Detected in `update()` when phase changes |
| **Thrust input ON** | `audio.playThrust()` | `input.isHeld('ArrowUp')` or `'w'` |
| **Thrust input OFF** | `audio.stopThrust()` | Key released |
| **Rotation LEFT** | `audio.playLateralMove(-1)` | `input.isHeld('ArrowLeft')` or `'a'` |
| **Rotation RIGHT** | `audio.playLateralMove(1)` | `input.isHeld('ArrowRight')` or `'d'` |
| **Fuel < 25%** | `audio.playFuelLow(fuelPercent)` | Checked per frame in `updateAudio()` |
| **Fuel ≥ 25%** | `audio.stopFuelLow()` | Fuel replenished |
| **Phase → `landed`** | `audio.playSafeLanding()` | Detected in `update()` when phase changes |
| **Phase → `crashed`** | `audio.playCrash()` | Detected in `update()` when phase changes |
| **Proximity alert** | `audio.playProxWarning(distance)` | *Pending: requires collision detection* |

## Implementation Status

### ✅ Completed
- ✅ AudioManager with 7 sound generators
- ✅ Web Audio API synthesis (sine/triangle oscillators, frequency sweeps, panning)
- ✅ Integration with thrust, rotation, fuel low alerts
- ✅ Phase transition audio (level start, landing, crash)
- ✅ Concurrency management and beep rate calculations

### 🔄 Pending (Requires Physics/Collision System)
- 🔄 **Proximity Warning** integration — depends on collision detection to provide distance data
  - Once `collision.ts` is complete and distance-to-obstacle is available, call:
    ```typescript
    if (this.phase === 'playing') {
      const distance = calculateNormalizedDistance(ship, obstacles);
      if (distance < DANGER_THRESHOLD) {
        this.audio.playProxWarning(distance);
      } else {
        this.audio.stopProxWarning();
      }
    }
    ```

## Audio Context Initialization

AudioManager initializes the Web Audio context lazily on first use:
```typescript
const audio = new AudioManager({
  masterVolume: 0.7,    // 0–1 range
  enableAudio: true     // Can disable for testing/silent mode
});
```

Fallback: If Web Audio API is unavailable (older browsers), audio silently skips (no errors).

## Web Audio Graph Structure

```
Oscillator(s)
    ↓
  Gain
    ↓
[Optional] Filters / Panning
    ↓
   Master Gain (masterVolume control)
    ↓
Audio Destination (speaker/output)
```

Each sound creates its own oscillator graph. Concurrency is managed by stopping previous instances of the same sound type.

## Beep Rate Calculations

### Proximity Warning
- **Formula:** `beepRate = 1 + distance * 5` (beeps per second)
- **Range:** 1–6 beeps/sec (as distance goes from 1.0 to 0.0)
- **Interval:** `1 / beepRate`
- **Example:** At distance 0.2 → `2 beeps/sec`

### Fuel Low
- **Default:** 1 beep every 2 seconds
- **Critical (fuel < 10%):** 1 beep every 1 second
- **Rate depends on fuel level:**
  ```typescript
  let interval = 2;
  if (fuelPercent < 0.1) interval = 1;
  ```

## Master Volume Control

```typescript
audio.setMasterVolume(0.5);  // 0–1 range
```

Affects all sounds proportionally. Useful for game settings menu integration.

## Mixing Hierarchy & Ducking (Placeholder)

Current implementation has no explicit ducking. In Milestone 2, implement:

1. **Critical Priority:** Proximity Warning, Crash (interrupt all)
2. **High Priority:** Thrust, Lateral Movement, Safe Landing, Fuel Low
3. **Medium Priority:** Level Start

**Ducking Example (future):**
```
When Proximity Warning plays → reduce Thrust volume by 6 dB
When Crash plays → mute all other sounds
```

## Testing Audio Without Game

Quick debug function to test individual sounds:
```typescript
const audio = new AudioManager();
audio.playThrust();           // Start thrust tone
setTimeout(() => audio.stopThrust(), 3000);  // Stop after 3 sec

audio.playLateralMove(1);     // Play right rotation chirp
audio.playFuelLow(0.15);      // Play fuel low beep
audio.playSafeLanding();      // Play landing chime
audio.playCrash();            // Play crash sound
```

## Performance Notes

- **CPU:** Minimal (2–3 oscillators active at peak)
- **Memory:** ~5 KB per sound graph (negligible)
- **Latency:** < 50 ms (Web Audio plays within a single audio buffer)
- **Browser Compatibility:** Chrome, Firefox, Safari, Edge (all ship Web Audio API)

## Troubleshooting

**No audio playing:**
1. Check browser console for Web Audio errors
2. Verify `enableAudio: true` in AudioManager constructor
3. Check master volume: `audio.setMasterVolume(0.7)`
4. Some browsers require user gesture (click/key) to allow audio — ensure game is interacted with first

**Audio stuttering:**
- Usually indicates oscillators not stopping properly. Check `isPlaying` flags in `updateAudio()`.

**Wrong beep rates:**
- Verify `lastProxWarningBeepTime` / `lastFuelLowBeepTime` are tracking correctly
- Ensure `audioContext.currentTime` is being used (not `Date.now()`)

## Future Enhancements (M2)

- Replace procedural synths with high-fidelity samples (analog synth hardware recordings)
- Add reverb/space ambience context via ConvolverNode
- Implement strict mixing hierarchy with GainNode routing
- Add ducking automaton on alert sounds
- Consider positional audio (PannerNode) for spatial proximity cues
- Performance profiling on mobile devices

