// Sound — synthesized WebAudio only, no audio files.
// One clear job: engine hum, countdown beeps and a finish jingle,
// started only after the player first interacts (browsers require that).

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function beep(freq, when, duration, volume) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  return {
    // Call on any key press or click; harmless if audio is unavailable.
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    // Engine pitch follows speed: 0..1 maps to a low growl up to a scream.
    setEngine(speedRatio) {
      if (!ctx || muted || !engineOsc) return;
      engineOsc.frequency.value = 55 + speedRatio * 210;
      engineGain.gain.value = 0.045 + speedRatio * 0.035;
    },
    engineOff() {
      if (engineGain) engineGain.gain.value = 0;
    },
    countBeep(final) {
      if (!ensure()) return;
      beep(final ? 880 : 440, ctx.currentTime, final ? 0.5 : 0.18, 0.18);
    },
    finishJingle() {
      if (!ensure()) return;
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => beep(freq, ctx.currentTime + i * 0.13, 0.22, 0.16));
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.engineOff();
      return muted;
    },
  };
}
