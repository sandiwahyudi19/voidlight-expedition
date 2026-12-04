// Voidlight Expedition — sound, synthesised live with WebAudio.
// No audio files: every blip, hum and chime is an oscillator, so the game
// stays a handful of static files with no network request.

export function createSoundBank() {
  let context = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (!muted) this.blip(); return muted; },
    isMuted() { return muted; },
    blip() { tone(660, 0.09, 'sine', 0.12); },
    scan() { tone(440, 0.5, 'sine', 0.14, 1320); },
    discovery() { tone(523, 0.18, 'triangle', 0.16); setTimeout(() => tone(784, 0.3, 'triangle', 0.16), 140); },
    relic() { tone(392, 0.4, 'sine', 0.16, 392); setTimeout(() => tone(587, 0.5, 'sine', 0.16), 200); setTimeout(() => tone(880, 0.8, 'sine', 0.14), 420); },
    coin() { tone(988, 0.1, 'square', 0.07); setTimeout(() => tone(1319, 0.16, 'square', 0.07), 90); },
    thud() { tone(120, 0.18, 'sawtooth', 0.2, 60); },
    alarm() { tone(220, 0.25, 'square', 0.1, 180); },
    thrustStart() {
      if (muted || thrustNodes) return;
      const ctx = ensure();
      if (!ctx) return;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = 52;
      gain.gain.value = 0.045;
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start();
      thrustNodes = { oscillator, gain };
    },
    thrustStop() {
      if (!thrustNodes) return;
      try { thrustNodes.oscillator.stop(); } catch { /* already stopped */ }
      thrustNodes = null;
    },
  };
}
