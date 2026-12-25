import { sound } from "../sound.js";
import { renderHistoryStrip } from "../ui/gameSymbols.js";
import { formatLargeNumber } from "../utils.js";

/**
 * Generate a crash point with a 4% house edge, capped at 100.00x.
 * @param {number} [rand]
 * @returns {number}
 */
export function generateCrashPoint(rand = Math.random()) {
  if (rand < 0.04) return 1.0;
  const raw = 0.96 / (1 - rand);
  return Math.min(100, Math.max(1.01, Math.floor(raw * 100) / 100));
}

/**
 * Compute multiplier for elapsed milliseconds along an exponential climb curve.
 * @param {number} elapsedMs
 * @returns {number}
 */
export function multiplierAtElapsed(elapsedMs) {
  return Math.max(1.0, Math.floor(Math.exp(0.00012 * elapsedMs) * 100) / 100);
}

export class CrashGame {
  constructor() {
    this.isActive = false;
    this.currentBet = 0;
    this.currentMultiplier = 1.0;
    this.crashPoint = 1.0;
    this._timerId = null;
    this._startTime = 0;
    this._lastTickSoundMs = 0;
    this._onCrash = null;
    this.history = [];
  }

  init() {
    this.cleanup();
    this.isActive = false;
    this.currentBet = 0;
    this.currentMultiplier = 1.0;
    this.crashPoint = 1.0;
    this._updateDisplay("1.00×", "idle", 0);
    this._updateGraph(1.0);
    this._renderHistory();
    this._updateStatus("Vsaď si a klikni na START — vyber výhru dřív, než raketa spadne!");
    this._syncButtons();
  }

  /**
   * Start a new Crash round.
   * @param {number} bet
   * @param {Function} onCrash
   */
  start(bet, onCrash) {
    if (this.isActive) return;
    this.cleanup();
    this.isActive = true;
    this.currentBet = bet;
    this.currentMultiplier = 1.0;
    this.crashPoint = generateCrashPoint();
    this._onCrash = onCrash;
    this._startTime = Date.now();
    this._lastTickSoundMs = 0;

    if (sound.playCrashLaunch) sound.playCrashLaunch();
    else sound.playClick();
    this._updateDisplay("1.00×", "climbing", 0);
    this._updateGraph(1.0);
    this._updateStatus("Letíme! Klikni na VYBRAT před pádem!");
    this._syncButtons();

    this._timerId = setInterval(() => this._tick(), 50);
  }

  _tick() {
    if (!this.isActive) return;
    const elapsed = Date.now() - this._startTime;
    const nextMult = multiplierAtElapsed(elapsed);

    if (nextMult >= this.crashPoint) {
      this._triggerCrash();
      return;
    }

    this.currentMultiplier = nextMult;
    const now = Date.now();
    if (now - this._lastTickSoundMs >= 260) {
      this._lastTickSoundMs = now;
      sound.playCrashTick?.(nextMult);
    }
    const pct = Math.min(100, (Math.log(nextMult) / Math.log(10)) * 100);
    this._updateDisplay(`${nextMult.toFixed(2)}×`, "climbing", pct);
    this._updateGraph(nextMult);
    this._syncButtons();
  }

  _triggerCrash() {
    this.cleanup();
    this.isActive = false;
    this.currentMultiplier = this.crashPoint;
    if (sound.playCrashBoom) sound.playCrashBoom();
    else sound.playLoss();
    this._recordHistory(this.crashPoint);
    this._updateDisplay(`${this.crashPoint.toFixed(2)}×`, "crashed", 100);
    this._updateGraph(this.crashPoint);
    this._updateStatus(`CRASH na ${this.crashPoint.toFixed(2)}×!`);
    this._syncButtons();

    if (typeof this._onCrash === "function") {
      const cb = this._onCrash;
      this._onCrash = null;
      cb({
        bet: this.currentBet,
        crashPoint: this.crashPoint,
        resultText: `Crash na ${this.crashPoint.toFixed(2)}×!`,
      });
    }
  }

  /**
   * Cash out at the current multiplier before the crash.
   */
  cashOut() {
    if (!this.isActive) return null;
    this.cleanup();
    this.isActive = false;
    this._onCrash = null;

    const mult = this.currentMultiplier;
    const winAmount = Math.floor(this.currentBet * mult);
    sound.playCrashCashout?.();
    this._recordHistory(mult);
    this._updateDisplay(`${mult.toFixed(2)}×`, "cashed-out", 100);
    this._updateGraph(mult);
    this._updateStatus(`Vybráno na ${mult.toFixed(2)}× — Výhra ${formatLargeNumber(winAmount)}!`);
    this._syncButtons();

    return {
      bet: this.currentBet,
      multiplier: mult,
      winAmount,
      resultText: `Crash Cash Out (${mult.toFixed(2)}×)!`,
    };
  }

  cleanup() {
    if (this._timerId !== null) {
      clearInterval(this._timerId);
      this._timerId = null;
    }
  }

  _updateDisplay(text, state, barPct) {
    const multEl = document.getElementById("crash-multiplier");
    if (multEl) {
      multEl.textContent = text;
      multEl.classList.remove("climbing", "crashed", "cashed-out");
      if (state !== "idle") multEl.classList.add(state);
    }

    const barEl = document.getElementById("crash-bar-fill");
    if (barEl) {
      barEl.style.width = `${Math.max(0, Math.min(100, barPct))}%`;
      barEl.classList.toggle("crashed", state === "crashed");
    }

    const displayEl = document.querySelector?.(".crash-display");
    if (displayEl) {
      displayEl.classList.toggle("is-crashed", state === "crashed");
      const m = this.currentMultiplier;
      const tier =
        state !== "climbing" ? "" : m >= 5 ? "overdrive" : m >= 3 ? "high" : m >= 2 ? "mid" : "";
      if (tier) displayEl.dataset.tier = tier;
      else delete displayEl.dataset.tier;
    }
  }

  _updateGraph(mult) {
    const lineEl = document.getElementById("crash-graph-line");
    const areaEl = document.getElementById("crash-graph-area");
    const tipEl = document.getElementById("crash-graph-tip");
    if (!lineEl || !areaEl || !tipEl) return;

    const progress = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(10));
    const endX = 8 + progress * 284;
    const endY = 92 - Math.pow(progress, 0.85) * 80;
    const ctrlX = 8 + (endX - 8) * 0.62;
    const ctrlY = 92 - Math.pow(progress, 1.35) * 16;

    lineEl.setAttribute("d", `M 8 92 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`);
    areaEl.setAttribute(
      "d",
      `M 8 92 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} 92 Z`
    );
    tipEl.setAttribute("cx", endX.toFixed(1));
    tipEl.setAttribute("cy", endY.toFixed(1));
  }

  _recordHistory(mult) {
    this.history.unshift(mult);
    if (this.history.length > 6) this.history.pop();
    this._renderHistory();
  }

  _renderHistory() {
    renderHistoryStrip(
      "crash-history",
      this.history.map((m) => ({
        label: `${m.toFixed(2)}×`,
        variant: m >= 10 ? "is-jackpot" : m >= 3 ? "is-high" : m >= 1.5 ? "is-mid" : "is-low",
      }))
    );
  }

  _updateStatus(text) {
    const el = document.getElementById("crash-status-info");
    if (el) el.textContent = text;
  }

  _syncButtons() {
    const startBtn = document.getElementById("btn-crash-start");
    const cashoutBtn = document.getElementById("btn-crash-cashout");
    if (startBtn) startBtn.disabled = this.isActive;
    if (cashoutBtn) {
      cashoutBtn.disabled = !this.isActive;
      if (this.isActive) {
        const pot = Math.floor(this.currentBet * this.currentMultiplier);
        cashoutBtn.textContent = `VYBRAT (${formatLargeNumber(pot)})`;
      } else {
        cashoutBtn.textContent = "VYBRAT";
      }
    }
  }
}
