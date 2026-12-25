// Shared vector graphics & lightweight UI helpers for all games (zero duplication).

const SVG_WRAP = (inner, extraClass = "") =>
  `<svg class="slot-cell-svg ${extraClass}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;

export const SLOT_SYMBOL_SVGS = {
  "🍒": SVG_WRAP(`
    <path d="M22 36C23 23 28 15 33 11C37 18 41 26 42 36" stroke="url(#ghCherryStem)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M33 11C37 7 44 7 48 11C43 13 38 13 33 11Z" fill="rgba(0,255,157,0.28)" stroke="#00ff9d" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="21" cy="43" r="10.5" fill="url(#ghCherryGlow)" stroke="#ff2e7e" stroke-width="2.4"/>
    <path d="M16 39A6 6 0 0 1 21 36.5" stroke="#ffd6e5" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
    <circle cx="43" cy="43" r="10.5" fill="url(#ghCherryGlow)" stroke="#ff2e7e" stroke-width="2.4"/>
    <path d="M38 39A6 6 0 0 1 43 36.5" stroke="#ffd6e5" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
  `, "svg-cherry"),

  "🔔": SVG_WRAP(`
    <circle cx="32" cy="11.5" r="3.8" fill="rgba(255,215,0,0.32)" stroke="#ffe066" stroke-width="2.2"/>
    <path d="M17 44C17 28 22 15.5 32 15.5C42 15.5 47 28 47 44L52.5 48.5H11.5L17 44Z" fill="url(#ghBellFill)" stroke="#ffd700" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M22.5 32C22.5 25 25.5 20.5 29.5 19.5" stroke="#fff8cc" stroke-width="2.2" stroke-linecap="round" opacity="0.88"/>
    <path d="M17 43.5H47" stroke="#ff9f1c" stroke-width="1.8" opacity="0.7"/>
    <circle cx="32" cy="52.5" r="4.5" fill="rgba(255,159,28,0.45)" stroke="#ffd700" stroke-width="2.2"/>
  `, "svg-bell"),

  "🍋": SVG_WRAP(`
    <path d="M12.5 41C10 38 11.5 29 19 21.5C27.5 13 38.5 11.5 45.5 13.5C49.5 14.8 53 16 53 18.5C53 21.5 52 31.5 43.5 40C35.5 48 25 50 18 47.5C15 46.5 13.5 44 12.5 41Z" fill="url(#ghLemonFill)" stroke="#d9ff2e" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M20 26C25.5 20.5 34.5 18 41 19.5" stroke="#f7ffcf" stroke-width="2.2" stroke-linecap="round" opacity="0.88"/>
    <path d="M41 15C45 9.5 51.5 10.5 53 15.5C47.5 18 43 17.5 41 15Z" fill="rgba(0,255,157,0.3)" stroke="#00ff9d" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M21 41C27 42.5 35 40 41 34" stroke="#a8ff00" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>
  `, "svg-lemon"),

  "⭐": SVG_WRAP(`
    <path d="M32 7.5L39.4 22.4L55.8 24.8L43.9 36.4L46.7 52.8L32 45L17.3 52.8L20.1 36.4L8.2 24.8L24.6 22.4L32 7.5Z" fill="url(#ghStarFill)" stroke="#ffd700" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M32 16L36.2 24.5L45.6 25.9L38.8 32.5L40.4 41.8L32 37.4L23.6 41.8L25.2 32.5L18.4 25.9L27.8 24.5L32 16Z" stroke="#fff3b0" stroke-width="1.4" stroke-linejoin="round" opacity="0.7"/>
  `, "svg-star"),

  "💎": SVG_WRAP(`
    <polygon points="18,15 46,15 56,28 32,54 8,28" fill="url(#ghGemFill)" stroke="#00f3ff" stroke-width="2.4" stroke-linejoin="round"/>
    <polyline points="8,28 56,28" stroke="#67e8f9" stroke-width="1.8" opacity="0.85"/>
    <polyline points="18,15 24,28 32,54 40,28 46,15" stroke="#a5f3fc" stroke-width="1.6" stroke-linejoin="round" opacity="0.8"/>
    <polygon points="24,28 32,15 40,28" fill="rgba(224,242,254,0.22)"/>
    <path d="M22 20H34" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.9"/>
  `, "svg-diamond"),

  "7️⃣": SVG_WRAP(`
    <rect x="8.5" y="8.5" width="47" height="47" rx="12" fill="rgba(28,5,34,0.9)" stroke="url(#ghSevenRim)" stroke-width="2.6"/>
    <rect x="13" y="13" width="38" height="38" rx="8.5" stroke="rgba(255,42,122,0.35)" stroke-width="1.2"/>
    <path d="M20 20H44L30.5 46.5" stroke="url(#ghSevenCore)" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M20 20H44L30.5 46.5" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
  `, "svg-seven"),
};

/**
 * Return crisp uniform SVG markup for a slot machine symbol.
 * @param {string} sym
 * @returns {string}
 */
export function getSlotSymbolSvg(sym) {
  return SLOT_SYMBOL_SVGS[sym] || `<span>${sym}</span>`;
}

/**
 * Convert a 3-cell winning line index array (0..8) into SVG coordinates (viewBox 0 0 300 300).
 * @param {number[]} line
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function getSlotPaylineCoords(line) {
  const center = (idx) => ({
    x: (idx % 3) * 100 + 50,
    y: Math.floor(idx / 3) * 100 + 50,
  });
  const a = center(line[0]);
  const b = center(line[2]);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}

/**
 * Shared compact pill strip renderer used by Crash, Roulette, and Hi-Low.
 * @param {string} elementId
 * @param {Array<{label: string, variant: string}>} items
 */
export function renderHistoryStrip(elementId, items) {
  if (typeof document === "undefined") return;
  const el = document.getElementById(elementId);
  if (!el) return;
  if (!items || items.length === 0) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = items
    .map((item) => `<span class="history-pill ${item.variant}">${item.label}</span>`)
    .join("");
}

/**
 * 3x3 grid pip positions for standard dice faces 1..6.
 */
const DIE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/**
 * Return HTML for the 9-cell pip face of a die (1..6).
 * @param {number} value
 * @returns {string}
 */
export function getDiePipHtml(value) {
  const active = DIE_PIPS[value] || DIE_PIPS[1];
  let html = "";
  for (let i = 0; i < 9; i++) {
    html += active.includes(i) ? '<span class="dice-pip is-on"></span>' : '<span class="dice-pip"></span>';
  }
  return html;
}

/**
 * Target 3D CSS Euler rotation (deg) that brings face `value` (1..6) forward.
 */
export const DIE_FACE_ROTATIONS = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

/**
 * Shared Roulette number color helper.
 * @param {number} num
 * @param {number[]} redNums
 * @returns {"is-green"|"is-red"|"is-black"}
 */
export function getRoulettePillVariant(num, redNums) {
  if (num === 0) return "is-green";
  return redNums.includes(num) ? "is-red" : "is-black";
}
