// Unique synthesized per-game sound effects (Slots sounds stay untouched in sound.js)
// Every game has a distinct waveform, frequency contour, and rhythmic character.

/**
 * Bind unique per-game sound methods onto the SoundManager instance.
 * @param {object} sm - SoundManager instance exposing sfxMuted, ctx, initContext(), _createOsc(), _playFile()
 * @param {Record<string, string>} assets - SOUND_ASSETS map
 */
export function attachGameSounds(sm, assets) {
  // Core tone helper (fixes missing SoundManager.playTone)
  sm.playTone = function (freq, type = "sine", duration = 0.08, volume = 0.14, endFreq = null) {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = this._createOsc();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const safeVol = Math.max(0.001, Math.min(0.45, volume));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(safeVol, now + Math.min(0.008, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  };

  // Noise burst helper for crisp mechanical/explosion/card textures
  sm._playNoise = function (duration = 0.12, filterFreq = 1200, filterType = "bandpass", volume = 0.1) {
    if (this.sfxMuted) return;
    this.initContext();
    if (!this.ctx || typeof this.ctx.createBuffer !== "function") return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  };

  // ─── Hádanka 1–5 (crystalline glass bell palette) ─────────────────────────
  sm.playGuessStep = function (step = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const freq = scale[step % scale.length];
    this.playTone(freq, "sine", 0.055, 0.075, freq * 1.03);
  };
  sm.playGuessReveal = function () {
    [659.25, 880, 1174.66, 1318.51].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sine", 0.14, 0.12), i * 55);
    });
  };
  sm.playGuessLoss = function () {
    this.playTone(392, "triangle", 0.14, 0.09, 261.63);
    setTimeout(() => this.playTone(261.63, "sine", 0.22, 0.08, 174.61), 95);
  };

  // ─── Ruleta 0–35 (wooden ball tick + ivory pocket drop + casino fanfare) ───
  sm.playRouletteTick = function (progress = 0) {
    const freq = 1450 - progress * 550;
    this.playTone(freq, "square", 0.018, 0.045, freq * 0.72);
  };
  sm.playRouletteLand = function () {
    this.playTone(320, "triangle", 0.08, 0.12, 130);
    setTimeout(() => this.playTone(540, "sine", 0.05, 0.09, 280), 45);
  };
  sm.playRouletteWin = function () {
    [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.16, 0.13), i * 60);
    });
  };
  sm.playRouletteLoss = function () {
    this.playTone(246.94, "sawtooth", 0.16, 0.06, 185);
    setTimeout(() => this.playTone(164.81, "triangle", 0.26, 0.07, 110), 110);
  };

  // ─── Kostka 1–6 (wood knock + real dice-roll.wav + bright pip chord) ───────
  sm.playDiceSelect = function () {
    this.playTone(420, "triangle", 0.045, 0.1, 240);
  };
  sm.playDiceShake = function () {
    if (assets["dice-roll-8bit"] && this._playFile(assets["dice-roll-8bit"], 0.36)) {
      return;
    }
    [220, 340, 260, 390, 290].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.04, 0.11, f * 0.7), i * 50);
    });
  };
  sm.playDiceWin = function () {
    [392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.13, 0.13), i * 55);
    });
  };
  sm.playDiceLoss = function () {
    this.playTone(200, "triangle", 0.12, 0.1, 95);
    setTimeout(() => this.playTone(130, "sine", 0.18, 0.09, 75), 90);
  };

  // ─── Hi-Low (card flick + rising streak synth + warm cashout chime) ────────
  sm.playHiloFlip = function () {
    this.playCardFlip();
  };
  sm.playHiloStreak = function (streak = 1) {
    const base = Math.min(880, 493.88 + Math.max(0, streak - 1) * 55);
    [base, base * 1.25, base * 1.5].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sine", 0.095, 0.12), i * 48);
    });
  };
  sm.playHiloCashout = function () {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.15, 0.12), i * 55);
    });
  };
  sm.playHiloLoss = function () {
    this.playTone(330, "sawtooth", 0.12, 0.06, 220);
    setTimeout(() => this.playTone(207.65, "triangle", 0.24, 0.08, 123.47), 90);
  };

  // ─── Miny 5×5 (escalating crystal diamond ping + deep boom explosion) ──────
  sm.playMinesSelect = function () {
    this.playTone(680, "sine", 0.035, 0.08, 520);
  };
  sm.playDiamond = function (safeCount = 1) {
    const semitone = Math.min(14, Math.max(0, safeCount - 1));
    const root = 783.99 * Math.pow(2, semitone / 12);
    this.playTone(root, "sine", 0.09, 0.13);
    setTimeout(() => this.playTone(root * 1.5, "triangle", 0.12, 0.12), 45);
  };
  sm.playExplosion = function () {
    this._playNoise(0.32, 420, "lowpass", 0.18);
    this.playTone(125, "sawtooth", 0.3, 0.16, 38);
    setTimeout(() => this.playTone(72, "triangle", 0.34, 0.15, 28), 45);
  };
  sm.playMinesCashout = function () {
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sine", 0.13, 0.13), i * 48);
    });
  };

  // ─── Crash (rocket ignition + rising turbine blip + crash impact) ─────────
  sm.playCrashLaunch = function () {
    this._playNoise(0.24, 900, "bandpass", 0.08);
    this.playTone(180, "sawtooth", 0.22, 0.08, 540);
  };
  sm.playCrashTick = function (multiplier = 1) {
    const freq = Math.min(1380, 340 + Math.log(Math.max(1, multiplier)) * 340);
    this.playTone(freq, "sine", 0.032, 0.055, freq * 1.06);
  };
  sm.playCrashBoom = function () {
    this._playNoise(0.38, 650, "lowpass", 0.2);
    this.playTone(150, "sawtooth", 0.35, 0.15, 32);
    setTimeout(() => this.playTone(88, "square", 0.2, 0.08, 36), 55);
  };
  sm.playCrashCashout = function () {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sawtooth", 0.1, 0.075), i * 40);
    });
  };

  // ─── Blackjack (casino shoe snap + wood table knock + jazz chords) ─────────
  sm.playBlackjackDeal = function () {
    this._playNoise(0.06, 2400, "highpass", 0.09);
    setTimeout(() => this._playNoise(0.06, 2600, "highpass", 0.08), 85);
    this.playTone(360, "triangle", 0.045, 0.06, 260);
  };
  sm.playBlackjackHit = function () {
    this._playNoise(0.055, 2900, "bandpass", 0.09);
    this.playTone(480, "sine", 0.04, 0.06, 620);
  };
  sm.playBlackjackStand = function () {
    this.playTone(210, "triangle", 0.06, 0.13, 140);
    setTimeout(() => this.playTone(195, "triangle", 0.07, 0.12, 125), 95);
  };
  sm.playBlackjackDouble = function () {
    this._playNoise(0.07, 2200, "highpass", 0.1);
    this.playTone(392, "triangle", 0.08, 0.1, 587.33);
    setTimeout(() => this.playTone(587.33, "triangle", 0.12, 0.11, 783.99), 70);
  };
  sm.playBlackjackWin = function () {
    [440, 554.37, 659.25, 830.61].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.18, 0.12), i * 65);
    });
  };
  sm.playBlackjackNatural = function () {
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.22, 0.13), i * 65);
    });
  };
  sm.playBlackjackPush = function () {
    this.playTone(440, "sine", 0.1, 0.09);
    setTimeout(() => this.playTone(440, "sine", 0.14, 0.08), 110);
  };
  sm.playBlackjackBust = function () {
    this.playTone(277.18, "sawtooth", 0.14, 0.065, 196);
    setTimeout(() => this.playTone(185, "sawtooth", 0.24, 0.06, 110), 110);
  };

  // ─── Kolo štěstí (mechanical peg clack + ratchet start + carnival win) ────
  sm.playWheelStart = function () {
    this.playTone(300, "square", 0.04, 0.07, 620);
    setTimeout(() => this.playTone(460, "triangle", 0.06, 0.08, 760), 45);
  };
  sm.playWheelTick = function () {
    this.playTone(980, "triangle", 0.022, 0.085, 640);
  };
  sm.playWheelWin = function () {
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.16, 0.13), i * 60);
    });
  };
  sm.playWheelLoss = function () {
    this.playTone(360, "triangle", 0.12, 0.09, 240);
    setTimeout(() => this.playTone(240, "triangle", 0.22, 0.08, 130), 100);
  };

  // ─── Shared non-slot fanfare helpers ───────────────────────────────────────
  sm.playCoinBurst = function () {
    [987.77, 1318.51, 1567.98].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sine", 0.08, 0.12), i * 45);
    });
  };
  sm.playJackpotFanfare = function () {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.18, 0.14), i * 70);
    });
  };
}
