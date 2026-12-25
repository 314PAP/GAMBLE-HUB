import gsap from "gsap";

import { sound } from "../sound.js";
import { formatLargeNumber } from "../utils.js";

export const WHEEL_SEGMENTS = {
  low: [0, 1.2, 1.5, 0, 1.2, 2, 1.2, 0],
  medium: [0, 1.5, 0, 2, 0, 3, 1.5, 0],
  high: [0, 0, 5, 0, 0, 10, 0, 0],
};

export class WheelGame {
  constructor() {
    this.risk = "medium";
    this.isSpinning = false;
    this.currentRotation = 0;
  }

  init() {
    this.isSpinning = false;
    this.renderSegments();
    this.setRisk(this.risk);
  }

  setRisk(risk) {
    if (!WHEEL_SEGMENTS[risk] || this.isSpinning) return;
    this.risk = risk;
    document.querySelectorAll(".wheel-risk-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.risk === risk);
    });
    this.renderSegments();
  }

  renderSegments() {
    const labelsEl = document.getElementById("wheel-labels");
    const spinnerEl = document.getElementById("wheel-spinner");
    if (!labelsEl) return;
    const segments = WHEEL_SEGMENTS[this.risk];
    const step = 360 / segments.length;

    if (spinnerEl) {
      const stops = segments
        .map((mult, i) => {
          const start = i * step;
          const end = (i + 1) * step;
          const color =
            mult === 0
              ? "rgba(190, 24, 68, 0.34)"
              : mult >= 5
                ? "rgba(255, 215, 0, 0.38)"
                : mult >= 2
                  ? "rgba(168, 85, 247, 0.42)"
                  : "rgba(0, 212, 255, 0.28)";
          return `${color} ${start}deg ${end - 1.2}deg, rgba(0, 243, 255, 0.55) ${end - 1.2}deg ${end}deg`;
        })
        .join(", ");
      spinnerEl.style.background = `radial-gradient(circle, rgba(5, 5, 16, 0.55) 0%, transparent 62%), conic-gradient(${stops})`;
    }

    labelsEl.innerHTML = segments
      .map((mult, i) => {
        const angle = i * step + step / 2;
        const cls = mult === 0 ? "wheel-seg-zero" : mult >= 5 ? "wheel-seg-high" : "wheel-seg-win";
        return `<span class="wheel-label ${cls}" style="transform: rotate(${angle}deg) translateY(-33cqi)">${mult}×</span>`;
      })
      .join("");
  }

  async spinAsync(bet) {
    if (this.isSpinning) return null;
    this.isSpinning = true;

    const segments = WHEEL_SEGMENTS[this.risk];
    const index = Math.floor(Math.random() * segments.length);
    const multiplier = segments[index];
    const step = 360 / segments.length;
    const targetAngle = 360 - (index * step + step / 2);
    const extraSpins = 360 * 4;
    const nextRotation = this.currentRotation + extraSpins + ((targetAngle - (this.currentRotation % 360) + 360) % 360);
    this.currentRotation = nextRotation;

    if (sound.playWheelStart) sound.playWheelStart();
    else sound.playSpin?.();

    const spinner = document.getElementById("wheel-spinner");
    const wrapper = spinner?.closest(".wheel-wrapper");
    const pointer = wrapper?.querySelector(".wheel-pointer");
    wrapper?.classList.remove("is-win-flash");
    wrapper?.classList.add("is-spinning");
    if (spinner) {
      let lastSeg = -1;
      await new Promise((resolve) => {
        gsap.to(spinner, {
          rotation: nextRotation,
          duration: 2.2,
          ease: "power3.out",
          onUpdate: () => {
            const rot = Number(gsap.getProperty(spinner, "rotation")) || 0;
            const seg = Math.floor((((360 - (rot % 360)) % 360) + 360) % 360 / step);
            if (seg !== lastSeg) {
              lastSeg = seg;
              sound.playWheelTick?.();
              if (pointer) {
                pointer.classList.remove("is-tick");
                void pointer.offsetWidth;
                pointer.classList.add("is-tick");
                setTimeout(() => pointer.classList.remove("is-tick"), 75);
              }
            }
          },
          onComplete: resolve,
        });
      });
    }
    wrapper?.classList.remove("is-spinning");

    this.isSpinning = false;
    const winAmount = Math.round(bet * multiplier);
    const isWin = winAmount > 0;
    if (isWin) {
      wrapper?.classList.add("is-win-flash");
      setTimeout(() => wrapper?.classList.remove("is-win-flash"), 950);
      sound.playWheelWin?.();
    } else sound.playWheelLoss?.();
    const resultText = isWin
      ? `Kolo štěstí: ${multiplier}× (+${formatLargeNumber(winAmount)})`
      : `Kolo štěstí: 0× (Prohra)`;

    return { isWin, winAmount, multiplier, resultText, bet };
  }
}
