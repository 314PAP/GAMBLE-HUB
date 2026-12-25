import gsap from "gsap";

import { sound } from "../sound";
import { getSlotPaylineCoords, getSlotSymbolSvg } from "../ui/gameSymbols.js";
import { formatLargeNumber } from "../utils.js";

const symbolClasses = {
  "🍒": "sym-cherry",
  "🔔": "sym-bell",
  "🍋": "sym-lemon",
  "⭐": "sym-star",
  "💎": "sym-diamond",
  "7️⃣": "sym-seven",
};

export class SlotMachineGame {
  constructor(symbols, winningLines) {
    this.symbols = symbols;
    this.winningLines = winningLines;
    this.isSpinning = false;
    this.currentMatrix = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣", "🔔", "🍒", "🍋"];
  }

  initReels() {
    this.renderReels();
  }

  renderReels() {
    document.querySelectorAll(".slot-reel-container").forEach((container) => {
      gsap.killTweensOf(container);
      if (container.parentElement) {
        gsap.killTweensOf(container.parentElement);
        gsap.set(container.parentElement, { filter: "none" });
      }
      container.style.height = "100%";
      gsap.set(container, { y: 0 });
    });
    for (let r = 0; r < 3; r++) {
      const container = document.getElementById(`reel-container-${r}`);
      if (!container) continue;

      container.style.height = "100%";
      container.innerHTML = "";
      const items = [this.currentMatrix[r], this.currentMatrix[r + 3], this.currentMatrix[r + 6]];

      items.forEach((sym) => {
        const cell = document.createElement("div");
        cell.className = `slot-cell ${symbolClasses[sym] || "sym-default"}`;
        cell.dataset.symbol = sym;
        cell.innerHTML = getSlotSymbolSvg(sym);
        container.appendChild(cell);
      });
    }
  }

  spin(betAmount, userBalance, onComplete) {
    if (this.isSpinning) return;
    this.isSpinning = true;
    sound.playSpin();
    // Preload reel-stop audio so the first reel stop doesn't lag behind network fetch
    if (typeof Audio !== "undefined") {
      try {
        new Audio(`${import.meta.env.BASE_URL}sounds/sfx/slot-reel-stop.wav`).load();
      } catch {
        /* ignore */
      }
    }

    const finalMatrix = [];
    for (let i = 0; i < 9; i++) {
      finalMatrix.push(this.symbols[Math.floor(Math.random() * this.symbols.length)]);
    }

    let completedReels = 0;

    const machineEl = document.querySelector?.(".slot-machine");
    const paylineSvg = document.getElementById("slot-payline-svg");
    machineEl?.classList.remove("is-winning");
    machineEl?.classList.add("is-spinning");
    if (paylineSvg) paylineSvg.innerHTML = "";

    document.querySelectorAll(".slot-cell").forEach((cell) => {
      cell.classList.remove("win-active");
    });
    document.querySelectorAll(".slot-reel").forEach((reel) => {
      reel.classList.remove("is-anticipation");
    });

    // Anticipation: detect if reels 0 and 1 already share a matching symbol on any line
    const hasAnticipation = this.winningLines.some((line) => {
      const a = line.find((idx) => idx % 3 === 0);
      const b = line.find((idx) => idx % 3 === 1);
      return a !== undefined && b !== undefined && finalMatrix[a] === finalMatrix[b];
    });

    for (let r = 0; r < 3; r++) {
      const container = document.getElementById(`reel-container-${r}`);
      if (!container) continue;

      const reelParent = container.parentElement;
      gsap.killTweensOf(container);
      gsap.killTweensOf(reelParent);
      const singleCellHeight = Math.max(40, reelParent.clientHeight / 3);

      const currentReelSymbols = [
        this.currentMatrix[r],
        this.currentMatrix[r + 3],
        this.currentMatrix[r + 6],
      ];
      const finalReelSymbols = [finalMatrix[r], finalMatrix[r + 3], finalMatrix[r + 6]];

      const isAnticipatedReel = r === 2 && hasAnticipation;
      const numIntermediates = 15 + r * 5 + (isAnticipatedReel ? 10 : 0);
      const spinSymbols = [...currentReelSymbols];

      for (let i = 0; i < numIntermediates; i++) {
        spinSymbols.push(this.symbols[Math.floor(Math.random() * this.symbols.length)]);
      }
      spinSymbols.push(...finalReelSymbols);

      container.style.height = "auto";
      container.innerHTML = "";
      spinSymbols.forEach((sym) => {
        const cell = document.createElement("div");
        cell.className = `slot-cell ${symbolClasses[sym] || "sym-default"}`;
        cell.dataset.symbol = sym;
        cell.style.height = `${singleCellHeight}px`;
        cell.style.flex = `0 0 ${singleCellHeight}px`;
        cell.innerHTML = getSlotSymbolSvg(sym);
        container.appendChild(cell);
      });

      const targetY = -((spinSymbols.length - 3) * singleCellHeight);

      gsap.set(container, { y: 0 });
      gsap.set(reelParent, { filter: "blur(1.5px)" });

      gsap.to(container, {
        y: targetY,
        duration: 1.5 + r * 0.4 + (isAnticipatedReel ? 0.65 : 0),
        ease: "power2.inOut",
        onUpdate: function () {
          const progress = this.progress();
          if (progress > 0.7) {
            const currentBlur = (1 - progress) * 5;
            gsap.set(reelParent, { filter: `blur(${Math.max(0, currentBlur)}px)` });
          }
        },
        onComplete: () => {
          gsap.set(reelParent, { filter: "none" });
          reelParent?.classList.remove("is-anticipation");
          sound.playSlotReelStop();

          if (r === 1 && hasAnticipation) {
            document.getElementById("reel-container-2")?.parentElement?.classList.add("is-anticipation");
          }

          completedReels++;
          if (completedReels === 3) {
            machineEl?.classList.remove("is-spinning");
            this.currentMatrix = finalMatrix;
            this.renderReels();
            this.isSpinning = false;
            this.checkWinnings(betAmount, onComplete);
          }
        },
      });
    }
  }

  spinAsync(betAmount, userBalance) {
    return new Promise((resolve) => {
      this.spin(betAmount, userBalance, resolve);
    });
  }

  checkWinnings(betAmount, onComplete) {
    let winAmount = 0;
    const winningCells = new Set();
    let isJackpot = false;
    const lineDetails = [];

    this.winningLines.forEach((line) => {
      const idx0 = line[0];
      const idx1 = line[1];
      const idx2 = line[2];

      if (
        this.currentMatrix[idx0] === this.currentMatrix[idx1] &&
        this.currentMatrix[idx1] === this.currentMatrix[idx2]
      ) {
        const multipliers = {
          "🍒": 2,
          "🔔": 5,
          "🍋": 8,
          "⭐": 15,
          "💎": 30,
          "7️⃣": 100,
        };
        const symbol = this.currentMatrix[idx0];
        const multiplier = multipliers[symbol] || 5;

        if (symbol === "7️⃣") isJackpot = true;

        const lineWin = betAmount * multiplier;
        winAmount += lineWin;

        lineDetails.push({
          line,
          symbol,
          multiplier,
          lineWin,
          betAmount,
        });

        line.forEach((cellIdx) => winningCells.add(cellIdx));
      }
    });

    const isWin = winAmount > 0;

    const winningLineCount = lineDetails.length;

    let resultText;
    if (isJackpot) {
      resultText = "🔥 JACKPOT 777! 🔥";
    } else {
      const symbols = [...new Set(lineDetails.map((d) => d.symbol))];
      const symbolNames = symbols.join(", ");
      const multiplierText = winningLineCount > 1 ? `×${winningLineCount}` : "";
      resultText = `3× ${symbolNames}${multiplierText}: +${formatLargeNumber(winAmount)} $`;
    }

    if (isWin) {
      sound.playWinBonus();
      if (typeof document !== "undefined") {
        document.querySelector?.(".slot-machine")?.classList.add("is-winning");
        const paylineSvg = document.getElementById("slot-payline-svg");
        if (paylineSvg) {
          paylineSvg.innerHTML = lineDetails
            .map((d) => {
              const { x1, y1, x2, y2 } = getSlotPaylineCoords(d.line);
              const cls = d.symbol === "7️⃣" ? "slot-payline-path is-jackpot" : "slot-payline-path";
              return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
            })
            .join("");
        }
        winningCells.forEach((cellIdx) => {
          const reel = cellIdx % 3;
          const row = Math.floor(cellIdx / 3);
          const container = document.getElementById(`reel-container-${reel}`);
          if (container) {
            const cells = container.getElementsByClassName("slot-cell");
            if (cells && cells[row]) {
              cells[row].classList.add("win-active");
            }
          }
        });
      }
    }

    onComplete({
      isWin,
      winAmount,
      isJackpot,
      betAmount,
      resultText: resultText,
    });
  }
}
