import gsap from "gsap";
import confetti from "canvas-confetti";
import DOMPurify from "dompurify";

import { formatLargeNumber } from "../utils.js";
import { prefersReducedMotion, trackArcadeOverlay } from "../arcadeEffects.js";

/**
 * Trigger win confetti (normal burst or jackpot explosion).
 * @param {import('../ui.js').GameUI} ui
 * @param {boolean} isJackpot
 */
export function triggerWinConfetti(ui, isJackpot) {
  cancelWinConfetti(ui);

  const neonColors = ["#ffd700", "#ff007f", "#00f0ff", "#39ff14", "#bd00ff"];

  if (isJackpot) {
    const duration = 2600;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 34, spread: 360, ticks: 65, zIndex: 1000, colors: neonColors };

    ui._confettiInterval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        cancelWinConfetti(ui);
        return;
      }

      const particleCount = Math.max(1, Math.floor(55 * (timeLeft / duration)));
      confetti({
        ...defaults,
        particleCount,
        origin: { x: Math.random() * 0.3, y: Math.random() - 0.2 },
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: Math.random() * 0.3 + 0.7, y: Math.random() - 0.2 },
      });
    }, 230);
  } else {
    confetti({
      particleCount: 90,
      spread: 78,
      origin: { y: 0.7 },
      colors: neonColors,
    });
  }
}

/**
 * Cancel any active jackpot confetti interval.
 * @param {import('../ui.js').GameUI} ui
 */
export function cancelWinConfetti(ui) {
  if (ui._confettiInterval) {
    clearInterval(ui._confettiInterval);
    ui._confettiInterval = null;
  }
}

/**
 * Animate the win result banner with GSAP.
 */
export function animateWinResult(
  resBox,
  winAmount,
  resultText,
  isJackpot,
  _resultContainerClass = "game-result",
  resultColor = "var(--neon-orange)",
) {
  if (!resBox) return;

  gsap.killTweensOf(resBox);
  resBox.classList.remove("hidden");
  resBox.classList.add("block");
  resBox.classList.remove("visibility-hidden");
  resBox.innerHTML = `
    <span class="font-['Orbitron',sans-serif] text-neon-gold text-2xl sm:text-3xl font-black tracking-[0.14em] text-glow-gold flex items-center justify-center gap-2 drop-shadow-[0_0_16px_rgba(255,215,0,0.85)]">
      <span class="win-amount-rollup tabular-nums">+${formatLargeNumber(winAmount)}</span>
      <svg class="coin-icon-svg w-[1.05em] h-[1.05em] shrink-0" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#goldGradient)"/><text x="12" y="17" font-size="12" font-weight="bold" text-anchor="middle" fill="#1a1a2e">$</text></svg>
      ${isJackpot ? "🔥" : ""}
    </span>
    <small class="font-['Orbitron',sans-serif] block mt-1 text-xs sm:text-sm font-bold tracking-[0.16em] uppercase leading-snug text-glow-orange drop-shadow-[0_0_10px_rgba(0,0,0,0.95)]" style="color:${resultColor}">${DOMPurify.sanitize(resultText)}</small>
  `;

  // Slot-machine win counter roll-up
  const amountEl = resBox.querySelector(".win-amount-rollup");
  if (amountEl && winAmount > 0) {
    const counter = { val: 0 };
    const finalLabel = `+${formatLargeNumber(winAmount)}`;
    gsap.to(counter, {
      val: winAmount,
      duration: isJackpot ? 0.85 : 0.45,
      ease: "power2.out",
      onUpdate: () => {
        amountEl.textContent = `+${formatLargeNumber(Math.round(counter.val))}`;
      },
      onComplete: () => {
        amountEl.textContent = finalLabel;
      },
    });
  }

  gsap.set(resBox, { opacity: 0, scale: 0.8, y: 20 });
  const multiplierEl = resBox.querySelector(".hilo-result-multiplier");
  const tl = gsap.timeline();
  tl.to(resBox, {
    opacity: 1,
    scale: 1,
    y: 0,
    duration: 0.4,
    ease: "back.out(1.7)",
  }).to(resBox, {
    opacity: 0,
    scale: 0.9,
    y: -10,
    duration: 0.5,
    ease: "power2.in",
    delay: 5.5,
    onComplete: () => {
      resBox.classList.add("hidden");
    },
  });

  if (multiplierEl) {
    tl.to(
      multiplierEl,
      { scale: 1.4, duration: 0.35, ease: "power2.out", delay: 2.2 },
      0,
    ).to(
      multiplierEl,
      { opacity: 0, scale: 1.1, duration: 0.4, ease: "power2.in", delay: 2.55 },
      0,
    );
  }

  // Spawn floating arcade coin & sparkle particles around the win banner
  const parent = resBox.parentElement;
  if (parent && !prefersReducedMotion()) {
    const icons = isJackpot
      ? ["🪙", "✨", "💎", "🔥", "⭐", "💰", "🌟", "✨", "💎", "🪙"]
      : ["🪙", "✨", "💎", "🪙", "⭐"];
    const half = (icons.length - 1) / 2;
    icons.forEach((icon, i) => {
      const p = document.createElement("span");
      p.textContent = icon;
      p.setAttribute("aria-hidden", "true");
      p.style.cssText = `position:fixed;left:50%;top:45%;pointer-events:none;z-index:1200;font-size:${isJackpot ? "1.4rem" : "1.25rem"};`;
      document.body.appendChild(p);
      const dx = (i - half) * (isJackpot ? 34 : 36) + (Math.random() * 26 - 13);
      const dy = -(isJackpot ? 95 : 70) - Math.random() * (isJackpot ? 75 : 50);
      const dur = (isJackpot ? 1.1 : 0.9) + Math.random() * 0.3;
      trackArcadeOverlay(p, Math.round(dur * 1000) + 450);
      gsap.fromTo(
        p,
        { x: 0, y: 0, scale: 0.5, opacity: 1 },
        {
          x: dx,
          y: dy,
          scale: isJackpot ? 1.4 : 1.25,
          opacity: 0,
          duration: dur,
          ease: "power2.out",
          onComplete: () => p.remove(),
        },
      );
    });
  }

  if (isJackpot) {
    tl.to(resBox, { scale: 1.08, duration: 0.35, ease: "power2.out", delay: 1.8 }, 0)
      .to(resBox, { x: 3, duration: 0.06, repeat: 6, yoyo: true, ease: "none", delay: 2.15 }, 0)
      .to(resBox, { scale: 1.03, duration: 0.25, ease: "power1.inOut", delay: 2.5 }, 0);
  }
}

/**
 * Animate balance elements on a loss.
 */
export function animateLossBalance() {
  const hubMoney = document.getElementById("hub-player-money");
  const gameMoney = document.getElementById("game-player-money");
  const elements = [hubMoney, gameMoney].filter((el) => el);

  if (elements.length === 0) return;

  gsap.killTweensOf(elements);
  gsap.fromTo(
    elements,
    {
      scale: 1,
      color: "var(--neon-green)",
      textShadow: "0 0 5px var(--neon-green-glow)",
    },
    {
      scale: 1.15,
      color: "var(--neon-pink)",
      textShadow: "0 0 15px var(--neon-pink-glow), 0 0 30px var(--neon-pink-glow)",
      duration: 0.15,
      ease: "power2.out",
      yoyo: true,
      repeat: 3,
      repeatDelay: 0.1,
    },
  );

  gsap.to(elements, {
    color: "var(--neon-green)",
    textShadow: "0 0 5px var(--neon-green-glow)",
    duration: 0.6,
    delay: 0.6,
  });
}
