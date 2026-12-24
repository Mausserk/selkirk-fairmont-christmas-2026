(function () {
  'use strict';

  const STORAGE_MUTE_KEY = 'fairmont_magic_wheel_muted_v1';

  class WorkshopAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.lastTickTime = 0;
      this.lastBellTime = 0;
      try {
        this.muted = localStorage.getItem(STORAGE_MUTE_KEY) === '1';
      } catch (_err) {
        this.muted = false;
      }
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.65;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    }

    setMuted(nextMuted) {
      this.muted = Boolean(nextMuted);
      try {
        localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? '1' : '0');
      } catch (_err) {
        // Ignore storage restrictions
      }
    }

    isMuted() {
      return this.muted;
    }

    playUiTap() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    playPegTick(speedNorm) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - this.lastTickTime < 0.026) return;
      this.lastTickTime = now;

      const s = Math.max(0, Math.min(1, speedNorm || 0));

      // Warm carved walnut woodblock body
      const woodOsc = ctx.createOscillator();
      const woodGain = ctx.createGain();
      const baseFreq = 500 + s * 280;
      woodOsc.type = 'triangle';
      woodOsc.frequency.setValueAtTime(baseFreq, now);
      woodOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.042);

      const vol = 0.16 + (1 - s) * 0.1; // slightly fuller suspense tick when slow
      woodGain.gain.setValueAtTime(vol, now);
      woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      woodOsc.connect(woodGain);
      woodGain.connect(this.master);
      woodOsc.start(now);
      woodOsc.stop(now + 0.055);

      // Crisp antique brass peg sparkle overtone
      const brassOsc = ctx.createOscillator();
      const brassGain = ctx.createGain();
      brassOsc.type = 'sine';
      brassOsc.frequency.setValueAtTime(1950 + s * 650, now);
      brassGain.gain.setValueAtTime(0.045, now);
      brassGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
      brassOsc.connect(brassGain);
      brassGain.connect(this.master);
      brassOsc.start(now);
      brassOsc.stop(now + 0.038);

      // Subtle sleigh bell shimmer while spinning briskly
      if (s > 0.32 && now - this.lastBellTime > 0.17) {
        this.lastBellTime = now;
        this.playSleighBellPulse(s * 0.55);
      }
    }

    playSleighBellPulse(intensity) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [3135, 3951, 4698, 5274];
      const level = Math.max(0.012, Math.min(0.055, (intensity || 0.4) * 0.055));

      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const jitter = (Math.random() - 0.5) * 45;
        osc.frequency.setValueAtTime(freqs[i] + jitter, now + i * 0.008);
        gain.gain.setValueAtTime(level / (1 + i * 0.25), now + i * 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.16 + i * 0.015);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now + i * 0.008);
        osc.stop(now + 0.22);
      }
    }

    playSpinStart() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Magical rising celesta sparkle on launch
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.048;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.45);
      });
      this.playSleighBellPulse(0.75);
    }

    playRevealFanfare(isFinal) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Warm Pixar holiday brass-pad swell (C major 9th)
      const chord = isFinal
        ? [261.63, 329.63, 392.0, 493.88, 587.33]
        : [261.63, 329.63, 392.0, 523.25];

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.35);
      filter.frequency.exponentialRampToValueAtTime(1200, now + 1.5);
      filter.connect(this.master);

      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + (isFinal ? 2.1 : 1.55));
        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + (isFinal ? 2.2 : 1.65));
      });

      // Shimmering Disney/Pixar celesta arpeggio
      const bells = isFinal
        ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0]
        : [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];

      bells.forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        over.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        over.frequency.setValueAtTime(freq * 2, t);

        const overGain = ctx.createGain();
        overGain.gain.value = 0.22;
        over.connect(overGain);
        overGain.connect(gain);
        osc.connect(gain);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0006, t + 0.85);
        gain.connect(this.master);

        osc.start(t);
        over.start(t);
        osc.stop(t + 0.9);
        over.stop(t + 0.9);
      });

      // Celebratory sleigh bell sparkle
      setTimeout(() => this.playSleighBellPulse(0.95), 90);
      if (isFinal) {
        setTimeout(() => this.playSleighBellPulse(1.0), 340);
      }
    }

    playWhiskAway() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const sparkle = [659.25, 880.0, 1174.66, 1567.98];
      sparkle.forEach((freq, idx) => {
        const t = now + idx * 0.04;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t + 0.22);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.085, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0007, t + 0.28);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  window.WorkshopAudio = WorkshopAudio;
})();
