import gsap from "gsap";

const FX_ATTR = "data-arcade-fx";
const pendingCleanupTimers = new Set();

/**
 * Returns true when the user prefers reduced motion.
 */
export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Tag a transient fixed FX overlay and schedule guaranteed DOM removal as a fallback
 * in case a GSAP tween is interrupted, throttled, or fails to fire onComplete.
 * @param {HTMLElement} el
 * @param {number} maxMs
 */
export function trackArcadeOverlay(el, maxMs = 2500) {
  if (!el) return;
  el.setAttribute?.(FX_ATTR, "1");
  const timer = setTimeout(() => {
    pendingCleanupTimers.delete(timer);
    try {
      gsap.killTweensOf?.(el);
    } catch {
      // Ignore GSAP cleanup errors in minimal DOM environments
    }
    el.remove?.();
  }, maxMs);
  pendingCleanupTimers.add(timer);
}

/**
 * Immediately kill and remove all active transient FX overlays from the DOM.
 * Safe to call on screen transitions so particles never leak into Hub or other games.
 */
export function clearArcadeOverlays() {
  for (const timer of pendingCleanupTimers) {
    clearTimeout(timer);
  }
  pendingCleanupTimers.clear();

  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return;
  const overlays = document.querySelectorAll(`[${FX_ATTR}="1"]`);
  overlays.forEach((el) => {
    try {
      gsap.killTweensOf?.(el);
    } catch {
      // Ignore GSAP cleanup errors
    }
    el.remove?.();
  });
}

/**
 * Spawn a floating arcade text banner (e.g. "+500 🪙", "JACKPOT!").
 * @param {string} text
 * @param {object} [options]
 * @param {string} [options.color]
 * @param {number} [options.yOffset]
 * @param {string} [options.fontSize]
 */
export function spawnFloatingText(text, options = {}) {
  if (typeof document === "undefined" || !document.body || prefersReducedMotion()) return;

  const {
    color = "var(--neon-gold)",
    yOffset = -90,
    fontSize = "1.35rem",
  } = options;

  const el = document.createElement("div");
  el.textContent = text;
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `
    position: fixed;
    left: 50%;
    top: 48%;
    transform: translate(-50%, -50%);
    pointer-events: none;
    z-index: 1300;
    font-family: 'Press Start 2P', monospace;
    font-size: ${fontSize};
    font-weight: bold;
    color: ${color};
    text-shadow: 0 0 10px ${color}, 0 2px 6px rgba(0, 0, 0, 0.85);
    white-space: nowrap;
  `;
  document.body.appendChild(el);
  trackArcadeOverlay(el, 1800);

  gsap.fromTo(
    el,
    { opacity: 0, scale: 0.5, y: 10 },
    {
      opacity: 1,
      scale: 1.15,
      y: yOffset * 0.4,
      duration: 0.25,
      ease: "back.out(2)",
      onComplete: () => {
        gsap.to(el, {
          opacity: 0,
          scale: 0.9,
          y: yOffset,
          duration: 0.75,
          delay: 0.35,
          ease: "power2.in",
          onComplete: () => el.remove(),
        });
      },
    },
  );
}

/**
 * Trigger a brief neon screen-edge flash overlay.
 * @param {string} [color]
 * @param {number} [duration]
 */
export function triggerScreenFlash(color = "rgba(255, 215, 0, 0.35)", duration = 0.45) {
  if (typeof document === "undefined" || !document.body || prefersReducedMotion()) return;

  const overlay = document.createElement("div");
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 1250;
    box-shadow: inset 0 0 90px 25px ${color};
    background: radial-gradient(circle, transparent 55%, ${color} 100%);
    opacity: 0;
  `;
  document.body.appendChild(overlay);
  trackArcadeOverlay(overlay, Math.max(900, Math.round(duration * 1000) + 450));

  gsap.to(overlay, {
    opacity: 1,
    duration: duration * 0.25,
    ease: "power2.out",
    onComplete: () => {
      gsap.to(overlay, {
        opacity: 0,
        duration: duration * 0.75,
        ease: "power2.in",
        onComplete: () => overlay.remove(),
      });
    },
  });
}

/**
 * Shake the active game screen for impact (jackpot, mine explosion, crash).
 * @param {number} [intensity]
 * @param {number} [duration]
 */
export function triggerCameraShake(intensity = 8, duration = 0.4) {
  if (typeof document === "undefined" || prefersReducedMotion()) return;
  const target = document.getElementById("screen-game") || document.body;
  if (!target) return;

  gsap.killTweensOf(target, "x,y");
  const resetTransform = () => gsap.set(target, { clearProps: "transform" });
  const tl = gsap.timeline({
    onComplete: resetTransform,
    onInterrupt: resetTransform,
  });

  const steps = 6;
  const stepDur = duration / steps;
  for (let i = 0; i < steps; i++) {
    const decay = 1 - i / steps;
    const dx = (Math.random() * 2 - 1) * intensity * decay;
    const dy = (Math.random() * 2 - 1) * intensity * decay;
    tl.to(target, { x: dx, y: dy, duration: stepDur, ease: "none" });
  }
  tl.to(target, { x: 0, y: 0, duration: stepDur, ease: "power1.out" });
}

/**
 * Spawn an arcade coin & sparkle shower across the viewport.
 * @param {number} [count]
 */
export function spawnCoinShower(count = 22) {
  if (typeof document === "undefined" || !document.body || prefersReducedMotion()) return;

  const icons = ["🪙", "💰", "✨", "💎", "⭐"];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.textContent = icons[i % icons.length];
    p.setAttribute("aria-hidden", "true");
    const startX = Math.random() * 100;
    p.style.cssText = `
      position: fixed;
      left: ${startX}vw;
      top: -40px;
      pointer-events: none;
      z-index: 1220;
      font-size: ${1.1 + Math.random() * 0.8}rem;
    `;
    document.body.appendChild(p);

    const driftX = (Math.random() - 0.5) * 140;
    const fallY = (typeof window !== "undefined" ? window.innerHeight : 800) + 80;
    const dur = 1.4 + Math.random() * 1.1;
    const delay = Math.random() * 0.45;
    trackArcadeOverlay(p, Math.round((dur + delay) * 1000) + 450);

    gsap.to(p, {
      x: driftX,
      y: fallY,
      rotation: (Math.random() - 0.5) * 720,
      opacity: 0.9,
      duration: dur,
      delay,
      ease: "power1.in",
      onComplete: () => p.remove(),
    });
  }
}

/**
 * Quick chip-toss bounce animation on a bet button.
 * @param {HTMLElement|null} element
 */
export function animateBetChip(element) {
  if (!element || prefersReducedMotion()) return;
  gsap.fromTo(
    element,
    { scale: 0.9 },
    { scale: 1, duration: 0.25, ease: "back.out(2.5)" },
  );
}

/**
 * Spawn an expanding neon shockwave ring centered on the viewport.
 * @param {string} [color]
 * @param {number} [maxScale]
 * @param {number} [duration]
 */
export function spawnShockwaveRing(
  color = "var(--neon-gold)",
  maxScale = 9,
  duration = 0.65,
) {
  if (typeof document === "undefined" || !document.body || prefersReducedMotion()) return;

  const ring = document.createElement("div");
  ring.className = "arcade-shockwave";
  ring.setAttribute("aria-hidden", "true");
  ring.style.borderColor = color;
  ring.style.boxShadow = `0 0 28px ${color}, inset 0 0 20px ${color}`;
  document.body.appendChild(ring);
  trackArcadeOverlay(ring, Math.max(900, Math.round(duration * 1000) + 400));

  gsap.fromTo(
    ring,
    { scale: 0.4, opacity: 0.95 },
    {
      scale: maxScale,
      opacity: 0,
      duration,
      ease: "power2.out",
      onComplete: () => ring.remove(),
    },
  );
}

let cabinetStrobeTimer = null;

/**
 * Flash the main arcade cabinet border for wins, jackpots, or losses.
 * @param {"win"|"jackpot"|"loss"} [mode]
 */
export function triggerCabinetStrobe(mode = "win") {
  if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
  const cabinet = document.querySelector("main.container");
  if (!cabinet?.classList) return;

  const classes = ["cabinet-win-strobe", "cabinet-jackpot-strobe", "cabinet-loss-pulse"];
  cabinet.classList.remove(...classes);

  // Force reflow so rapid consecutive rounds re-trigger CSS animations cleanly
  void cabinet.offsetWidth;

  const classMap = {
    jackpot: { cls: "cabinet-jackpot-strobe", ms: 1450 },
    loss: { cls: "cabinet-loss-pulse", ms: 500 },
    win: { cls: "cabinet-win-strobe", ms: 800 },
  };
  const cfg = classMap[mode] || classMap.win;
  cabinet.classList.add(cfg.cls);

  if (cabinetStrobeTimer) clearTimeout(cabinetStrobeTimer);
  cabinetStrobeTimer = setTimeout(() => {
    cabinet.classList.remove(cfg.cls);
    cabinetStrobeTimer = null;
  }, cfg.ms);
}

