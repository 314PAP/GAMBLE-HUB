import gsap from "gsap";

import { sound } from "../sound";
import { DIE_FACE_ROTATIONS, getDiePipHtml } from "../ui/gameSymbols.js";

export class DiceGame {
  constructor() {
    this.isPlaying = false;
    this.selectedNumber = null;
    this.currentValue = 1;
  }

  init() {
    this.selectedNumber = null;
    this.currentValue = Math.floor(Math.random() * 6) + 1;
    this._buildCubeFaces();
    this.render();
    this.clearSelection();
  }

  _buildCubeFaces() {
    if (typeof document === "undefined") return;
    const cube = document.getElementById("dice-cube");
    if (!cube || cube.dataset.built === "1") return;
    cube.innerHTML = [1, 2, 3, 4, 5, 6]
      .map((val) => `<div class="dice-face dice-face-${val}" aria-hidden="true">${getDiePipHtml(val)}</div>`)
      .join("");
    cube.dataset.built = "1";
  }

  render() {
    if (typeof document === "undefined") return;
    const display = document.getElementById("dice-display");
    if (display) {
      display.textContent = this.currentValue;
    }
    const cube = document.getElementById("dice-cube");
    if (cube) {
      const rot = DIE_FACE_ROTATIONS[this.currentValue] || DIE_FACE_ROTATIONS[1];
      cube.style.transform = `rotateX(${rot.x - 18}deg) rotateY(${rot.y + 24}deg)`;
    }
  }

  selectNumber(num) {
    if (this.isPlaying) return;

    this.clearSelection();
    this.selectedNumber = num;

    if (typeof document !== "undefined") {
      document.querySelectorAll(".dice-num-btn").forEach((btn) => {
        btn.classList.toggle("selected", parseInt(btn.dataset.num) === num);
      });
    }

    if (sound.playDiceSelect) sound.playDiceSelect();
    else sound.playClick();
  }

  clearSelection() {
    this.selectedNumber = null;
    if (typeof document === "undefined") return;
    document.querySelectorAll(".dice-num-btn").forEach((btn) => btn.classList.remove("selected"));
    const frame = document.getElementById("dice-frame");
    if (frame) frame.classList.remove("win");
  }

  roll(onComplete) {
    if (this.isPlaying || this.selectedNumber === null) return;
    this.isPlaying = true;

    const frame = document.getElementById("dice-frame");
    const display = document.getElementById("dice-display");
    const cube = document.getElementById("dice-cube");
    const finalValue = Math.floor(Math.random() * 6) + 1;

    cube?.classList.add("is-rolling");
    sound.playDiceShake?.();

    const tl = gsap.timeline({
      onComplete: () => {
        cube?.classList.remove("is-rolling");
        this.currentValue = finalValue;
        this.render();

        const isWin = this.selectedNumber === finalValue;

        if (isWin && frame) {
          frame.classList.add("win");
          setTimeout(() => frame.classList.remove("win"), 2000);
          sound.playDiceWin?.();
        } else if (isWin) {
          sound.playDiceWin?.();
        } else {
          sound.playDiceLoss?.();
        }

        this.isPlaying = false;

        onComplete({
          isWin,
          winAmount: isWin ? 6 : 0,
          resultText: `${finalValue}`,
          selectedNum: this.selectedNumber,
          diceValue: finalValue,
        });
      },
    });

    for (let i = 0; i < 12; i++) {
      tl.call(
        () => {
          const val = Math.floor(Math.random() * 6) + 1;
          if (display) display.textContent = val;
          this.currentValue = val;
        },
        null,
        i * 0.1,
      );
    }
  }

  rollAsync() {
    return new Promise((resolve) => {
      this.roll(resolve);
    });
  }
}
