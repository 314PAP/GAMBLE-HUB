import gsap from "gsap";

import { sound } from "../sound";
import { renderHistoryStrip } from "../ui/gameSymbols.js";
import { formatLargeNumber } from "../utils";

/**
 * HiloGame — Hi-Lo card game with dynamic multipliers, streaks, and Cash Out
 *
 * Rules:
 * - Cards 1–10, player guesses Higher or Lower
 * - Next card is always different from current
 * - Multiplier scales with risk: fewer winning cards = higher payout
 *   Formula: (9 / winningCards) * 0.95  (5% house edge)
 * - Correct guesses chain into a streak with compounding multiplier;
 *   player can Cash Out at any time or risk another card.
 */
export class HiloGame {
  constructor() {
    this.currentNumber = 5;
    this.isAnimating = false;
    this.streak = 0;
    this.currentMultiplier = 1;
    this.streakBet = 0;
    this.isStreakActive = false;
    this.history = [];
  }

  init() {
    this.currentNumber = Math.floor(Math.random() * 8) + 2;
    this.history = [];
    this.resetStreak();
    this.updateCardDisplay(this.currentNumber);
    this._renderHistory();
    this._initIdleCardPulse();
  }

  resetStreak() {
    this.streak = 0;
    this.currentMultiplier = 1;
    this.streakBet = 0;
    this.isStreakActive = false;
    this.updateStreakUI();
  }

  _initIdleCardPulse() {
    const card = document.getElementById("hilo-current-card");
    if (!card) return;
    gsap.killTweensOf(card);
    gsap.to(card, {
      scale: 1.04,
      duration: 1.6,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });
  }

  updateCardDisplay(num) {
    const card = document.getElementById("hilo-current-card");
    if (card) {
      const suits = ["♠", "♦", "♣", "♥"];
      const suit = suits[(num + this.streak) % suits.length];
      const tier = num <= 3 ? "low" : num >= 8 ? "high" : "mid";
      card.dataset.tier = tier;
      card.innerHTML = `<span class="hilo-corner top">${num}<small>${suit}</small></span><span class="hilo-card-center">${num}</span><span class="hilo-corner bottom" aria-hidden="true">${num}<small>${suit}</small></span>`;
    }
    this.updateStreakUI();
  }

  updateStreakUI() {
    const infoEl = document.getElementById("hilo-streak-info");
    const cashoutBtn = document.getElementById("btn-hilo-cashout");
    const highBtn = document.getElementById("btn-hilo-high");
    const lowBtn = document.getElementById("btn-hilo-low");
    const highMultEl = document.getElementById("hilo-high-mult");
    const lowMultEl = document.getElementById("hilo-low-mult");
    const lowBar = document.getElementById("hilo-prob-low-bar");
    const highBar = document.getElementById("hilo-prob-high-bar");
    const lowLabel = document.getElementById("hilo-prob-low-label");
    const highLabel = document.getElementById("hilo-prob-high-label");
    const card = document.getElementById("hilo-current-card");

    const highMult = this.getMultiplier("H");
    const lowMult = this.getMultiplier("L");
    const highPct = Math.round((this.getWinningCount("H") / 9) * 100);
    const lowPct = Math.round((this.getWinningCount("L") / 9) * 100);

    if (highBtn) highBtn.disabled = highMult <= 0;
    if (lowBtn) lowBtn.disabled = lowMult <= 0;
    if (highMultEl) highMultEl.textContent = highMult > 0 ? `${highMult}×` : "—";
    if (lowMultEl) lowMultEl.textContent = lowMult > 0 ? `${lowMult}×` : "—";
    if (lowBar) lowBar.style.width = `${lowPct}%`;
    if (highBar) highBar.style.width = `${highPct}%`;
    if (lowLabel) lowLabel.textContent = `↓ ${lowPct}%`;
    if (highLabel) highLabel.textContent = `${highPct}% ↑`;
    if (card) card.dataset.streak = String(Math.min(5, this.streak));

    if (infoEl) {
      if (this.isStreakActive && this.streak > 0) {
        const potentialWin = Math.round(this.streakBet * this.currentMultiplier);
        infoEl.textContent = `Série: ${this.streak}× | Násobitel: ${this.currentMultiplier}× | Výhra: ${formatLargeNumber(potentialWin)}`;
        infoEl.classList.add("text-neon-gold");
        infoEl.classList.remove("text-text-secondary");
      } else {
        infoEl.textContent = `Vyšší: ${highMult > 0 ? `${highMult}×` : "—"} | Nižší: ${lowMult > 0 ? `${lowMult}×` : "—"}`;
        infoEl.classList.remove("text-neon-gold");
        infoEl.classList.add("text-text-secondary");
      }
    }

    if (cashoutBtn) {
      if (this.isStreakActive && this.streak > 0) {
        const potentialWin = Math.round(this.streakBet * this.currentMultiplier);
        cashoutBtn.classList.remove("hidden");
        cashoutBtn.disabled = false;
        cashoutBtn.textContent = `VYBRAT (${formatLargeNumber(potentialWin)})`;
      } else {
        cashoutBtn.classList.add("hidden");
        cashoutBtn.disabled = true;
      }
    }

    const flameFill = document.getElementById("hilo-streak-bar-fill");
    if (flameFill) {
      flameFill.style.width = `${Math.min(100, this.streak * 20)}%`;
    }
  }

  _renderHistory() {
    renderHistoryStrip(
      "hilo-fan",
      this.history.map((num) => ({
        label: String(num),
        variant: "is-card",
      }))
    );
  }

  /**
   * Calculate how many cards would win for a given tip (excluding current)
   * @param {'H'|'L'} tip
   * @returns {number} count of winning cards (0–9)
   */
  getWinningCount(tip) {
    if (tip === "H") return 10 - this.currentNumber;
    if (tip === "L") return this.currentNumber - 1;
    return 0;
  }

  /**
   * Calculate the payout multiplier for a given tip
   * 9 possible outcomes (same card excluded), winCount winners
   * Formula: (9 / winCount) * 0.95
   */
  getMultiplier(tip) {
    const winCount = this.getWinningCount(tip);
    if (winCount <= 0) return 0;
    return Math.round((9 / winCount) * 0.95 * 100) / 100;
  }

  _finalizePlay(isWin, stepMultiplier, betAmount, originalNumber, nextNumber, onComplete) {
    this.isAnimating = false;
    this.history.unshift(originalNumber);
    if (this.history.length > 4) this.history.pop();
    this._renderHistory();
    if (!this.isStreakActive) {
      this.streakBet = betAmount;
    }

    if (isWin) {
      this.streak += 1;
      sound.playHiloStreak?.(this.streak);
      this.currentMultiplier = Math.round(this.currentMultiplier * stepMultiplier * 100) / 100;
      this.isStreakActive = true;
      const potentialWin = Math.round(this.streakBet * this.currentMultiplier);
      this.updateStreakUI();
      onComplete({
        isWin: true,
        isStreakContinue: true,
        streak: this.streak,
        multiplier: this.currentMultiplier,
        potentialWin,
        winAmount: 0,
        bet: this.streakBet,
        resultText: `${originalNumber}→${nextNumber}`,
      });
    } else {
      if (sound.playHiloLoss) sound.playHiloLoss();
      else sound.playLoss();
      const bet = this.streakBet || betAmount;
      const lostStreak = this.streak;
      this.resetStreak();
      onComplete({
        isWin: false,
        isStreakContinue: false,
        lostStreak,
        winAmount: 0,
        bet,
        resultText: `${originalNumber}→${nextNumber}`,
      });
    }
  }

  cashOut() {
    if (!this.isStreakActive || this.streak <= 0 || this.isAnimating) return null;
    const winAmount = Math.round(this.streakBet * this.currentMultiplier);
    const streak = this.streak;
    const multiplier = this.currentMultiplier;
    const bet = this.streakBet;
    this.resetStreak();
    sound.playHiloCashout?.();
    return {
      isWin: true,
      winAmount,
      bet,
      streak,
      multiplier,
      resultText: `Série ${streak}× (${multiplier}×)`,
    };
  }

  play(tip, betAmount, onComplete) {
    if (this.isAnimating) return;
    const stepMultiplier = this.getMultiplier(tip);
    if (stepMultiplier <= 0) return;

    this.isAnimating = true;
    if (sound.playHiloFlip) sound.playHiloFlip();
    else sound.playCardFlip();

    // Next card: 1–10, always different from current
    let nextNumber;
    do {
      nextNumber = Math.floor(Math.random() * 10) + 1;
    } while (nextNumber === this.currentNumber);

    let isWin = false;
    if (tip === "H" && nextNumber > this.currentNumber) isWin = true;
    if (tip === "L" && nextNumber < this.currentNumber) isWin = true;

    const originalNumber = this.currentNumber;
    const card = document.getElementById("hilo-current-card");

    if (card) {
      gsap.set(card, { transformPerspective: 1000 });
      gsap.to(card, {
        rotationY: 90,
        duration: 0.3,
        ease: "power2.inOut",
        yoyo: true,
        repeat: 1,
        onRepeat: () => {
          this.currentNumber = nextNumber;
          this.updateCardDisplay(nextNumber);
        },
        onComplete: () => {
          card.classList.remove("hilo-card-pop");
          void card.offsetWidth;
          card.classList.add("hilo-card-pop");
          this._finalizePlay(isWin, stepMultiplier, betAmount, originalNumber, nextNumber, onComplete);
        },
      });
    } else {
      this.currentNumber = nextNumber;
      this._finalizePlay(isWin, stepMultiplier, betAmount, originalNumber, nextNumber, onComplete);
    }
  }

  async playAsync(tip, betAmount) {
    return new Promise((resolve) => {
      this.play(tip, betAmount, resolve);
    });
  }
}
