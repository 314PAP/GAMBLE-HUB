import { sound } from "../sound.js";
import { formatLargeNumber as formatNumber } from "../utils.js";

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/**
 * Create and shuffle a standard 52-card deck.
 * @returns {Array<{rank: string, suit: string}>}
 */
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Calculate the best Blackjack hand value (Aces count as 11 or 1).
 * @param {Array<{rank: string, suit: string}>} cards
 * @returns {number}
 */
export function handValue(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === "A") {
      total += 11;
      aces += 1;
    } else if (["K", "Q", "J"].includes(card.rank)) {
      total += 10;
    } else {
      total += Number(card.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

/**
 * Check if a 2-card hand is a natural Blackjack (21).
 * @param {Array<{rank: string, suit: string}>} cards
 * @returns {boolean}
 */
export function isBlackjack(cards) {
  return cards.length === 2 && handValue(cards) === 21;
}

export class BlackjackGame {
  constructor(gameManager) {
    this.gm = gameManager;
    this.deck = [];
    this.playerHand = [];
    this.dealerHand = [];
    this.bet = 0;
    this.isRoundActive = false;
    this.hideDealerHole = true;
  }

  init() {
    this.deck = [];
    this.playerHand = [];
    this.dealerHand = [];
    this.bet = 0;
    this.isRoundActive = false;
    this.hideDealerHole = true;
    this.render();
    this._updateButtons();
  }

  start(bet) {
    if (this.isRoundActive) return false;
    this.bet = bet;
    this.deck = createDeck();
    this.playerHand = [this.deck.pop(), this.deck.pop()];
    this.dealerHand = [this.deck.pop(), this.deck.pop()];
    this.isRoundActive = true;
    this.hideDealerHole = true;
    this.lastOutcome = null;

    if (sound.playBlackjackDeal) sound.playBlackjackDeal();
    else sound.playCard();
    this.render();

    const playerBJ = isBlackjack(this.playerHand);
    const dealerBJ = isBlackjack(this.dealerHand);

    if (playerBJ || dealerBJ) {
      this.hideDealerHole = false;
      this.isRoundActive = false;
      this.render();
      if (playerBJ && dealerBJ) {
        sound.playBlackjackPush?.();
        this.lastOutcome = { isPush: true, isWin: true, text: "Remíza (Blackjack vs Blackjack)" };
        this._settle(this.bet, true, "Remíza (Blackjack vs Blackjack) — sázka vrácena", false);
      } else if (playerBJ) {
        sound.playBlackjackNatural?.();
        this.lastOutcome = { isPush: false, isWin: true, text: "BLACKJACK! Výhra 2.5×" };
        this._settle(Math.floor(this.bet * 2.5), true, "BLACKJACK! Výhra 2.5×", true);
      } else {
        sound.playBlackjackBust?.();
        this.lastOutcome = { isPush: false, isWin: false, text: "Krupiér má Blackjack!" };
        this._settle(0, false, "Krupiér má Blackjack!", false);
      }
      this.render();
      return true;
    }

    this._updateButtons();
    return true;
  }

  hit() {
    if (!this.isRoundActive) return false;
    this.playerHand.push(this.deck.pop());
    if (sound.playBlackjackHit) sound.playBlackjackHit();
    else sound.playCard();

    const val = handValue(this.playerHand);
    if (val > 21) {
      sound.playBlackjackBust?.();
      this.hideDealerHole = false;
      this.isRoundActive = false;
      this.lastOutcome = { isPush: false, isWin: false, text: `Přestřeleno (${val})!` };
      this.render();
      this._settle(0, false, `Přestřeleno (${val})!`, false);
      return true;
    }

    this.render();
    this._updateButtons();
    return true;
  }

  stand() {
    if (!this.isRoundActive) return false;
    this.hideDealerHole = false;
    this.isRoundActive = false;
    sound.playBlackjackStand?.();

    while (handValue(this.dealerHand) < 17) {
      this.dealerHand.push(this.deck.pop());
    }

    const pVal = handValue(this.playerHand);
    const dVal = handValue(this.dealerHand);

    if (dVal > 21 || pVal > dVal) {
      sound.playBlackjackWin?.();
      this.lastOutcome = { isPush: false, isWin: true, text: `Výhra! (${pVal} vs ${dVal})` };
      this.render();
      this._settle(this.bet * 2, true, `Výhra! (${pVal} vs ${dVal})`, false);
    } else if (pVal === dVal) {
      sound.playBlackjackPush?.();
      this.lastOutcome = { isPush: true, isWin: true, text: `Remíza (${pVal} vs ${dVal})` };
      this.render();
      this._settle(this.bet, true, `Remíza (${pVal} vs ${dVal}) — sázka vrácena`, false);
    } else {
      sound.playBlackjackBust?.();
      this.lastOutcome = { isPush: false, isWin: false, text: `Prohra (${pVal} vs ${dVal})` };
      this.render();
      this._settle(0, false, `Prohra (${pVal} vs ${dVal})`, false);
    }
    return true;
  }

  doubleDown() {
    if (!this.isRoundActive || this.playerHand.length !== 2) return false;
    const user = this.gm?.currentPlayer || this.gm?.ui?.aktualniHrac;
    if (!user) return false;
    const balance = this.gm.db.getPlayerBalance
      ? this.gm.db.getPlayerBalance(user)
      : this.gm.db.getBalance
        ? this.gm.db.getBalance(user)
        : this.gm.db.getUserBalance(user);
    if (balance < this.bet) {
      this.gm.ui.showAlert("warning", "Nedostatek peněz", "Pro Double nemáš dostatek mincí.");
      return false;
    }

    const nextBalance = balance - this.bet;
    if (this.gm.db.updatePlayerBalance) {
      this.gm.db.updatePlayerBalance(user, nextBalance);
    } else if (this.gm.db.updateBalance) {
      this.gm.db.updateBalance(user, -this.bet);
    } else {
      this.gm.db.updateUserBalance(user, -this.bet);
    }
    if (this.gm.ui.updateMiniProfile) {
      this.gm.ui.updateMiniProfile(user, nextBalance);
    } else if (this.gm.ui.updateBalanceDisplay) {
      this.gm.ui.updateBalanceDisplay(nextBalance);
    }
    this.bet *= 2;

    this.playerHand.push(this.deck.pop());
    if (sound.playBlackjackDouble) sound.playBlackjackDouble();
    else sound.playCard();

    const pVal = handValue(this.playerHand);
    if (pVal > 21) {
      sound.playBlackjackBust?.();
      this.hideDealerHole = false;
      this.isRoundActive = false;
      this.lastOutcome = { isPush: false, isWin: false, text: `Double přestřeleno (${pVal})!` };
      this.render();
      this._settle(0, false, `Double přestřeleno (${pVal})!`, false);
      return true;
    }

    return this.stand();
  }

  _settle(winAmount, isWin, text, isJackpot = false) {
    this._updateButtons();
    if (this.gm?.processGameResult) {
      this.gm.processGameResult(isWin, winAmount, "Blackjack", text, isJackpot, this.bet);
    }
  }

  _updateButtons() {
    const dealBtn = document.getElementById("btn-bj-deal");
    const hitBtn = document.getElementById("btn-bj-hit");
    const standBtn = document.getElementById("btn-bj-stand");
    const doubleBtn = document.getElementById("btn-bj-double");

    if (dealBtn) dealBtn.disabled = this.isRoundActive;
    if (hitBtn) hitBtn.disabled = !this.isRoundActive;
    if (standBtn) standBtn.disabled = !this.isRoundActive;
    if (doubleBtn) doubleBtn.disabled = !this.isRoundActive || this.playerHand.length !== 2;
  }

  render() {
    const renderCard = (card, isHidden = false) => {
      if (isHidden) {
        return '<div class="bj-card bj-card-hidden" aria-label="Skrytá karta"><span class="bj-card-back-emblem" aria-hidden="true">✦</span></div>';
      }
      const isRed = card.suit === "♥" || card.suit === "♦";
      return `<div class="bj-card ${isRed ? "bj-card-red" : ""}" aria-label="${card.rank}${card.suit}"><span class="bj-corner top">${card.rank}<small>${card.suit}</small></span><span class="bj-suit-center" aria-hidden="true">${card.suit}</span><span class="bj-corner bottom" aria-hidden="true">${card.rank}<small>${card.suit}</small></span></div>`;
    };

    const dealerEl = document.getElementById("bj-dealer-hand");
    const playerEl = document.getElementById("bj-player-hand");
    const dealerScoreEl = document.getElementById("bj-dealer-score");
    const playerScoreEl = document.getElementById("bj-player-score");
    const statusEl = document.getElementById("bj-status-info");
    const chipEl = document.getElementById("bj-bet-chip");

    if (dealerEl) {
      dealerEl.classList.toggle("is-fanned", this.dealerHand.length >= 4);
      dealerEl.innerHTML = this.dealerHand
        .map((c, idx) => renderCard(c, idx === 1 && this.hideDealerHole))
        .join("");
    }

    if (playerEl) {
      playerEl.classList.toggle("is-fanned", this.playerHand.length >= 4);
      playerEl.innerHTML = this.playerHand.map((c) => renderCard(c, false)).join("");
    }

    if (chipEl) {
      if (this.bet > 0) {
        chipEl.textContent = formatNumber(this.bet);
        chipEl.classList.remove("hidden");
      } else {
        chipEl.classList.add("hidden");
      }
    }

    const deckShoeEl = document.getElementById("bj-deck-shoe");
    if (deckShoeEl) {
      deckShoeEl.textContent = String(this.deck.length || 52);
    }

    if (dealerScoreEl) {
      const dScore = this.dealerHand.length === 0 ? 0 : handValue(this.dealerHand);
      if (this.dealerHand.length === 0) {
        dealerScoreEl.textContent = "0";
      } else if (this.hideDealerHole) {
        dealerScoreEl.textContent = `${handValue([this.dealerHand[0]])} + ?`;
      } else {
        dealerScoreEl.textContent = String(dScore);
      }
      dealerScoreEl.classList.toggle("is-21", !this.hideDealerHole && dScore === 21);
      dealerScoreEl.classList.toggle("is-bust", !this.hideDealerHole && dScore > 21);
    }

    if (playerScoreEl) {
      const pScore = handValue(this.playerHand);
      playerScoreEl.textContent = String(pScore);
      playerScoreEl.classList.toggle("is-21", pScore === 21);
      playerScoreEl.classList.toggle("is-bust", pScore > 21);
    }

    if (statusEl) {
      if (this.isRoundActive) {
        statusEl.className = "text-xs text-neon-cyan font-semibold";
        statusEl.textContent = `Sázka: ${formatNumber(this.bet)} | Zvol HIT, STAND nebo DOUBLE`;
      } else if (this.lastOutcome) {
        if (this.lastOutcome.isPush) {
          statusEl.className = "text-xs text-neon-gold font-bold";
          statusEl.textContent = `🤝 REMÍZA — ${this.lastOutcome.text}`;
        } else if (this.lastOutcome.isWin) {
          statusEl.className = "text-xs text-neon-green font-bold";
          statusEl.textContent = `🏆 VÝHRA! ${this.lastOutcome.text}`;
        } else {
          statusEl.className = "text-xs text-neon-red font-bold";
          statusEl.textContent = `💀 PROHRA — ${this.lastOutcome.text}`;
        }
      } else {
        statusEl.className = "text-xs text-text-muted";
        statusEl.textContent = "Vsaď si a klikni na ROZDAT";
      }
    }
  }
}
