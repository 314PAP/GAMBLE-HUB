# GambleHub — Refactoring Progress & Handoff

## Completed Steps
1. **Project Rules Sync:** Added 400-line warning / 500-line hard ceiling, deduplication, `CLASS_MAP.md`, and `DOCS_PROGRESS.md` rules to `AGENTS.md`.
2. **Living Docs Created:** Created `CLASS_MAP.md` and `DOCS_PROGRESS.md`.
3. **CSS Modularization (Batch 1):** Extracted `BetSlider` styles (150 lines) from `src/css/_buttons.css` (653 → 502 lines) into `src/css/_bet-slider.css` and imported it in `src/css/main.css`.
4. **CSS Modularization (Batch 2):** Extracted `.btn-num` color variants, states, and pulse keyframes (90 lines) from `src/css/_buttons.css` (502 → 415 lines) into `src/css/_number-buttons.css` and imported it in `src/css/main.css`.
5. **Game Config Extraction:** Extracted `DISPLAY_STATES` and `GAME_CONFIG` from `src/games.js` (486 → 472 lines) into `src/games/config.js` with re-exports in `src/games.js`.
6. **Autoplay Extraction:** Extracted `toggleAutoPlay` and `stopAutoPlay` from `src/games.js` (472 → 439 lines) into `src/games/autoPlay.js`.
7. **UI Result Animations Extraction:** Extracted `triggerWinConfetti`, `cancelWinConfetti`, `animateWinResult`, and `animateLossBalance` from `src/ui.js` (467 → 307 lines) into `src/ui/resultAnimations.js`.
8. **Controls Lock Extraction:** Extracted `lockGameControls` from `src/games.js` (439 → 402 lines) into `src/games/controlsLock.js`.
9. **CSS Modularization (Batch 3):** Extracted `_modals.css` (133 lines) from `src/css/_panels.css` (406 → 273 lines) and `_bet-buttons.css` (117 lines) from `src/css/_buttons.css` (415 → 298 lines), importing both in `src/css/main.css`.
10. **Result Boxes Extraction:** Extracted `clearAllResultBoxes` from `src/games.js` (402 → 390 lines) into `src/games/resultBoxes.js`.
11. **UI Test Guards:** Added defensive DOM guards in `src/animations/infoToggle.js` and `src/ui.js`, fixing all 10 failures in `tests/ui.test.js`.
12. **Post-Audit Improvements & Cleanup:**
    - Removed `.kilo/` directory completely.
    - Updated `vitest.config.js` to exclude `node_modules/**` so `npm run test` runs cleanly (17/17 files, 140/140 tests).
    - Fixed `gameConfig` resolution in `src/games.js` (`processGameResult`).
    - Updated `submitScore` in `src/api.js` to only overwrite `leaderboard/{username}` when `balance` exceeds the player's previous best.
13. **CI/CD, E2E & Firebase / Service Worker Fix:**
    - Removed duplicate `.github/workflows/deploy.yml` (which lacked Firebase secrets and overwrote GitHub Pages deployments).
    - Passed `VITE_FIREBASE_*` directly in the `Build` step `env:` of `.github/workflows/pages.yml`.
    - Added `webServer` to `playwright.config.ts` and updated selectors in `tests/e2e/main-flow.spec.ts` (`#screen-login.active`, `#screen-register.active`, `Nový Hráč`, `#login-sound-toggle`).
    - Switched `public/sw.js` navigation requests to network-first and waited for `controllerchange` before reloading in `src/main.js`.
    - Updated `src/ui/Leaderboard.js` to always render the `🌐 Online` / `💾 Lokální` badge even when scores are empty.
14. **Step 1 — Daily Bonus & Bankruptcy Bailout:**
    - Upgraded `claimDailyBonus` in `src/db.js` with streak tracking (Day 1–7, 250–550 coins) and `getDailyBonusStatus`.
    - Added `getBailoutStatus` and `claimBailout` (+200 coins with 3-min cooldown when balance is 0) in `src/db.js`.
    - Wired `#hub-daily-bonus-btn` and `#socka-bailout-btn` in `index.html`, `src/ui.js`, `src/games.js`, and `src/events/globalHandlers.js`.
    - Added unit tests in `tests/db.test.js` (142/142 passing).
15. **Step 2 — Roulette Side Bets:**
    - Added `ROULETTE_SIDE_BETS` and `evaluateRouletteBet` in `src/games/guessing.js` (Red/Black, Even/Odd, 1–18/19–35 at 2×; Dozens 1–12, 13–24, 25–35 at 3×; 0 loses side bets).
    - Added `#roulette-side-bets` UI in `index.html`, control locking in `src/games/controlsLock.js`, handler `vsaditRuletaVedlejsi` in `src/events/globalHandlers.js`, and updated `src/ui/gameInfo.js`.
    - Added unit tests in `tests/guessing.test.js` and updated `tests/gameInfo.test.js` (144/144 passing).
16. **Step 3 — Hi-Lo Streaks & Cash Out:**
    - Added streak tracking (`streak`, `currentMultiplier`, `streakBet`, `isStreakActive`), `cashOut()`, and `updateStreakUI()` in `src/games/hilo.js` (with impossible-guess button disabling and dynamic step multipliers).
    - Added `#hilo-streak-info` and `#btn-hilo-cashout` in `index.html`, control locking in `src/games/controlsLock.js`, `cashOutHilo()` + auto-cashout on game switch in `src/games.js`, and `window.cashOutHiLo` in `src/events/globalHandlers.js`.
    - Added streak & cashOut unit tests in `tests/hilo.test.js` (147/147 passing).
17. **Step 4 — New Game: Mines 5×5:**
    - Created `src/games/mines.js` (`MinesGame` with 5×5 grid, 1/3/5/10 mine presets, progressive 5%-edge multiplier formula, tile reveal, and Cash Out) and `src/css/_mines.css` imported in `src/css/main.css`.
    - Registered game ID `7` in `src/games/config.js`, `src/games/resultBoxes.js`, `src/games/controlsLock.js`, `src/games.js`, `src/events/globalHandlers.js`, `src/ui/gameInfo.js`, and `index.html`.
    - Added `tests/mines.test.js` and updated `tests/gameInfo.test.js` & `tests/gameManager.test.js` (153/153 passing).
18. **Step 5 — Achievements & Milestones:**
    - Created `src/achievements.js` (`ACHIEVEMENTS`, `evaluateAchievements`, `getPlayerAchievements`) persisted under `c_achiv` in `localStorage`.
    - Hooked evaluation & neon toast alerts into `GameManager.processGameResult` (`src/games.js`) and bankruptcy bailout (`src/events/globalHandlers.js`).
    - Rendered unlocked/locked achievement badges in `src/ui/Stats.js` and `#modal-achievements-data` in `index.html`.
    - Added `tests/achievements.test.js` (157/157 passing).
19. **Step 6 — Stats Charts, Per-Game Analytics & Bet UX:**
    - Extended `recordMatch` in `src/db.js` to track `perGame` stats (`wins`, `losses`, `totalBet`, `totalWon`, `highestWin`) and `balanceHistory` (last 25 snapshots).
    - Integrated tree-shaken `chart.js` line chart (`#stats-balance-chart`) and per-game ROI breakdown (`#modal-pergame-stats`) in `src/ui/Stats.js` and `index.html`.
    - Added `1/2×` and `2×` quick-bet buttons (`nasobSazku`) and keyboard shortcut hint in `index.html` + `src/events/globalHandlers.js`, and fixed `#screen-game` + added `H`/`L`/`M`/`Space` shortcuts in `src/events/keyboardShortcuts.js`.
    - Added unit test in `tests/db.test.js` (158/158 passing).
20. **Step 7 — Technical Cleanup & Modularization:**
    - Removed unused `lucide` dependency from `package.json`.
    - Extracted `src/games/resultProcessor.js`, `src/games/screenSetup.js`, `src/events/uiHandlers.js`, and `src/swRegister.js` so all JS files in `src/` are ≤ 377 lines (well under the 400-line warning threshold).
    - Added zero-dependency `htmlPartialsPlugin` in `vite.config.js` and split `index.html` (1235 → 341 lines) into `src/partials/screen-game.html` and `src/partials/modals.html`.
21. **Step 8 — Online Fairness, Auth & Live Big-Win Feed:**
    - Added Firebase Anonymous Auth (`_initAuth`) and `isValidScoreSubmission` jump/bounds validation in `src/api.js`, plus `firestore.rules` for `leaderboard`, `matches`, and `visits`.
    - Created `src/liveFeed.js` wiring `src/clientWebSocket.js` (when `VITE_WS_URL` is configured) and `BroadcastChannel` for live big-win notifications, hooked into `src/main.js` and `src/games/resultProcessor.js`.
    - Added `tests/liveFeed.test.js` (161/161 passing).
22. **Step 9 — E2E Verification & Documentation Sync:**
    - Installed Playwright Chromium (`npx playwright install chromium`) and added `E2E_PORT` override (default `5173`) to `playwright.config.ts`.
    - Moved `initServiceWorker` and `initLiveFeed` imports to the top of `src/main.js`.
    - Updated `.gitignore` (`playwright-report/`, `test-results/`), `AGENTS.md`, and `README.md` to match the 7-game architecture and Step 4–8 modules.
23. **Step 10 — Bundle Optimization (Lazy-Loaded `chart.js`):**
    - Replaced static `chart.js` import in `src/ui/Stats.js` with a dynamic `import("chart.js")` loader (`loadChart`) guarded by `_chartRenderId` to avoid stale renders.
    - Split `chart-*.js` (`153.34 kB` / `53.88 kB` gzip) out of `index-*.js` (`387.75 kB` → `235.23 kB` / `61.38 kB` gzip).
24. **Step 11 — Expanded E2E Test Suite (`tests/e2e/gameplay.spec.ts`):**
    - Added 4 new E2E tests (8 runs across `chromium` and `Mobile Chrome`) covering player registration, Daily Bonus claim, Mines 5×5 round start, Slots controls, and Stats/Explorer modals (`18/18` E2E tests passing).
25. **Step 12 — New Game: Crash (ID 8):**
    - Created `src/games/crash.js` (`CrashGame` with 4% house edge crash point generator, exponential climb curve, and Cash Out) and `src/css/_crash.css` imported in `src/css/main.css`.
    - Registered game ID `8` in `src/games/config.js`, `src/games/resultBoxes.js`, `src/games/controlsLock.js`, `src/games/screenSetup.js`, `src/games.js`, `src/events/globalHandlers.js`, `src/ui/gameInfo.js`, `src/partials/screen-game.html`, and `index.html`.
    - Added `tests/crash.test.js` and updated `tests/gameInfo.test.js` & `tests/gameManager.test.js` (165/165 unit tests passing).
26. **Step 13 — UI Polish, Abbrev Modal Fix & Crash E2E:**
    - Fixed Mines 5×5 grid sizing (`width: min(100%, 230px, 31dvh)`) in `src/css/_mines.css`, added `#mines-area`/`#crash-area` to `src/css/_layout.css`, and switched `#mines-area .game-main` to `overflow-y-auto` with `Počet min:` label in `src/partials/screen-game.html` so mine count buttons and `START HRY` never overlap or clip.
    - Raised `#abbrev-modal` z-index (`z-[500]` → `z-[1100]`) in `src/partials/modals.html` so it opens above SweetAlert2 info modals, and clarified Mines 5×5 instructions in `src/ui/gameInfo.js`.
    - Removed emoji icons (`💣`, `🚀`) from hub game buttons in `index.html` for visual consistency.
    - Added Crash E2E test in `tests/e2e/gameplay.spec.ts` (`20/20` E2E tests passing).

## Current State ("Kde jsme skončili")
- All `.js` and `.css` files in `src/` are under 378 lines (`src/sound.js` 377, `src/games.js` 363, `src/events/globalHandlers.js` 362, `src/ui.js` 345).
- `index.html` is 346 lines with `src/partials/screen-game.html` and `src/partials/modals.html`.
- `npm run lint`: 0 errors, 0 warnings.
- `npm run test`: 21/21 test files passed (165/165 tests).
- `npm run test:e2e`: 20/20 Playwright tests passed (Chromium + Mobile Chrome).
- `npm run build`: clean production build with lazy-loaded `chart.js`.

## Planned Roadmap
- [x] **Step 14 — Console Hygiene & Global `Číselné zkratky`:**
  - Silence expected `auth/configuration-not-found` in `src/api.js` and guard `reg.update()` against `InvalidStateError` in `src/swRegister.js`.
  - Move `📊 Číselné zkratky` out of every game's info modal (`src/ui/gameInfo.js`) into a single global location (Stats / Hub) so game info modals stay concise.
  - Sync `CLASS_MAP.md` line counts.
- [x] **Step 15 — New Game: Blackjack (ID 9):**
  - Implement `src/games/blackjack.js` (`Hit`, `Stand`, `Double`, `Blackjack 2.5×`, dealer AI to 17) + `src/css/_blackjack.css` reusing card flip styles.
  - Register in `config.js`, `screenSetup.js`, `controlsLock.js`, `resultBoxes.js`, `games.js`, `globalHandlers.js`, `gameInfo.js`, `screen-game.html`, `index.html`, plus unit tests (`tests/blackjack.test.js`, 171/171 passing).
- [x] **Step 16 — New Game: Kolo štěstí / Wheel (ID 10) & Daily Missions:**
  - Implemented `src/games/wheel.js` (`WheelGame`, Low/Medium/High risk, GSAP spin) + `src/css/_wheel.css` and `src/missions.js` (daily missions `c_missions` with coin rewards), plus unit tests (`tests/wheel.test.js`, `tests/missions.test.js`).
- [x] **Step 17 — Game History Strip, Mobile Ergonomics & Audio/Visual Juice:**
  - Added mobile touch-target improvements (`< 400px`) in `src/css/_bet-buttons.css` and dedicated Mines/Crash audio cues (`playDiamond`, `playExplosion`, `playCrashTick`) in `src/sound.js`.
- [x] **Step 18 — Provably Fair Seeds (Local Verification):**
  - Created `src/fairness.js` (`sha256Hex`, `generateFairSeedPair`, `verifyFairSeed`) with unit tests (`tests/fairness.test.js`).
- [x] **Step 19 — Haptics (`src/haptics.js`):**
  - Added `vibrate`, `vibrateTap`, `vibrateWin`, `vibrateLoss` wired into `src/games/resultProcessor.js` with unit tests (`tests/haptics.test.js`).
- [x] **Step 20 — VIP / XP Progression (`src/vip.js`):**
  - Added `VIP_LEVELS`, `getPlayerVip`, `addPlayerXp` (`c_vip` in `localStorage`) wired into `src/games/resultProcessor.js` with Level-Up alerts and unit tests (`tests/vip.test.js`).
- [x] **Step 21 — Production Console & Network Fixes:**
  - Redirected missing `8bit-select` sound in `src/soundIndex.js` to existing `click-retro.mp3` (eliminating 404).
  - Gated `signInAnonymously` in `src/api.js` behind `VITE_FIREBASE_ANON_AUTH === "true"` to prevent `400` requests on `identitytoolkit.googleapis.com`.
- [x] **Step 22 — Mines 5×5 Responsiveness & `START HRY` Button Width:**
  - Constrained `START HRY` / `VYBRAT` buttons in `src/partials/screen-game.html` (`max-w-[240px]`) and tightened `.mines-grid` sizing in `src/css/_mines.css`.
- [x] **Step 23 — `Číselné zkratky`, Keyboard Hints & CSS Cleanup:**
  - Moved the always-visible keyboard shortcut footer from `src/partials/screen-game.html` into `#abbrev-modal` in `src/partials/modals.html`.
- [x] **Step 24 — Redesign `Hádanka 1-5` (Chrome-style Glass Circle) & Remove `Hádanka 1-10`:**
  - Removed `Hádanka 1-10` (ID 1) from `index.html`, `src/games/config.js`, and `src/ui/gameInfo.js`.
  - Redesigned `Hádanka 1-5` (ID 2) in `src/games/guessing.js` & `src/css/_number-buttons.css` into a glowing glass circle with `5` in the center and `1–4` as 4 surrounding colored segments.
- [x] **Step 25 — Hub VIP Badge, Daily Missions Widget, Live Ticker & Wheel Tick Audio:**
  - Created `src/ui/hubWidgets.js` (`renderHubVip`, `renderHubMissions`, `pushLiveTicker`) and wired `#hub-vip-badge`, `#hub-missions-widget`, and `#hub-live-ticker` into `index.html` and `src/ui.js`.
  - Added segment-crossing tick audio (`sound.playCrashTick`) during GSAP spin in `src/games/wheel.js` and redesigned `src/css/_wheel.css`.
- [x] **Step 26 — Provably Fair Modal, Single-Win Popup Verification & Expanded E2E:**
  - Added `#fairness-modal` in `src/partials/modals.html` and `otevriFairnessModal` / `obnovitFairnessSeed` in `src/events/uiHandlers.js` using `src/fairness.js`.
  - Verified `animateWinResult` in `src/ui/resultAnimations.js` displays only the single-round win amount (`+winAmount`), never the total balance.
  - Added E2E tests for Blackjack, Wheel of Fortune, and Guessing 1–5 in `tests/e2e/gameplay.spec.ts`.
- [x] **Step 27 — Audit, Unique Per-Game Audio & Proportional Responsiveness (Slots Preserved):**
  - Added missing `playTone()` and noise helper in new `src/gameSounds.js` (extracted from `src/sound.js`, bringing `src/sound.js` back under 400 lines) with distinct audio palettes for Guessing 1–5, Roulette, Dice, Hi-Lo, Mines, Crash, Blackjack, and Wheel of Fortune. Slots (`src/games/slots.js`, `src/css/_slot.css`, and slot sounds) left completely untouched.
  - Fixed `sound.isMuted` method check bug in `src/soundEffects.js`.
  - Fixed live runtime bugs: `new BlackjackGame(this)` + positional `_settle` call, Dice bet-check order before `_startRound`, nonexistent `updateBalance`/`getBalance`/`updateBalanceDisplay` calls in `resultProcessor.js` and `ui.js`, and missing area hides in `globalHandlers.js`.
  - Fixed root viewport clipping bug (`min-height: 100dvh` → `height: 100%`) in `_arcade-ui.css`, added `#blackjack-area`/`#wheel-area` to `_layout.css`, fixed Wheel label positioning (`-70px` → `-33cqi` container query), and applied fluid `clamp()` sizing across all non-slot games and bet buttons.
  - Verified GitHub Pages workflow, `vercel.json`, `vite.config.js`, `src/soundIndex.js`, and `src/api.js` remain intact.
- [x] **Step 28 — Container-Query Proportional Responsiveness & Landscape Layout (All 9 Viewports Verified):**
  - Replaced `dvh`-based size guesses with `container-type: size` on every non-slot `.game-main` and pinned action buttons, prompts, and mode selectors into `.game-actions` / top bars outside `.game-main` (`src/partials/screen-game.html`, `_layout.css`, `_wheel.css`, `_mines.css`, `_crash.css`, `_blackjack.css`, `_dice.css`, `_hilo.css`, `_number-buttons.css`).
  - Added real `.btn-sm` modifier in `_buttons.css` and switched Wheel risk buttons from `flex-wrap` to a crisp `grid-cols-3` row with full `.wheel-pointer` top clearance.
  - Removed `sm:min-h-[500px]` on `<main>` (`index.html`), switched Hub nav to symmetric 2-column grid (4-column in landscape), added 2-column landscape layout (`@media (max-height: 500px) and (orientation: landscape)`) in `src/css/main.css`, locked Mines grid to 5 equal rows, removed double frame around Hádanka 1–5 chrome wheel, floated result overlays cleanly in `_modals.css`, and fixed `Lv.1 undefined%` VIP badge progress calculation in `src/vip.js`.
  - Fixed `#bet-area` stray `.grid` class and `DISPLAY_STATES[1]` fallback in `src/games/screenSetup.js`.
  - Slots (`src/games/slots.js`, `src/css/_slot.css`, `#slots-area` reels), GitHub Pages workflow, `vercel.json`, `vite.config.js`, `src/api.js`, `firestore.rules`, and `src/soundIndex.js` left untouched.
  - Verified with Playwright across 9 viewports (`320×568`, `360×640`, `390×844`, `412×915`, `844×390`, `768×1024`, `1280×720`, `1366×768`, `1920×1080`) and all 9 games with zero clipping or overflow.
- [x] **Step 29 — Firebase Score Saving Fix for GitHub Pages:**
  - Added `VITE_FIREBASE_ANON_AUTH=true` to both `"Create .env from secrets"` and `"Build"` `env:` in `.github/workflows/pages.yml` (kept as the single Pages workflow).
  - Verified `src/api.js` and `firestore.rules` require only player `username` + anonymous Firebase Auth (zero Google sign-in dependency).
  - Updated `src/api.js` (`_ensureAuth`, `lastAuthError`, `formatScoreSaveError`, structured `{ ok, code, message }` results from `submitScore`/`submitMatch`), `src/games/resultProcessor.js` (`notifyScoreSaveError` throttled warning toast), and `src/ui.js` (optional `duration` parameter on `showAlert`) so write failures display a clear Czech alert instead of failing silently in console.
  - Added unit tests in `tests/api.test.js`.
- [x] **Step 30 — Eliminate White Unstyled Flash (FOUC) on Reload/Restart:**
  - Added `theme-color`, `color-scheme: dark`, and layer-ordered critical dark inline styles (`@layer theme, base, components, utilities`) in `index.html` `<head>` hiding inactive `.screen`, `.modal`, and `.hidden` elements immediately before `main.css` loads.
  - Switched initial `.active` class in `index.html` from `#screen-login` to `#screen-splash` so the login screen never flashes prior to splash initialization.
  - Added `background: #030008` and `color-scheme: dark` to `html` in `src/css/_reset.css`.
- [x] **Step 31 — Fix GAMBLE HUB Splash Title Glitch Before Animation:**
  - Moved `Orbitron`/`Outfit` Google Fonts loading from CSS `@import` into preconnected `<link>` tags in `index.html` `<head>`.
  - Started `#screen-splash` at `opacity: 0` in critical inline `@layer base` CSS and waited briefly (max 200 ms) for `Orbitron` before calling `ui.showScreen('screen-splash')` in `src/main.js` so the title never flashes unstyled, snaps font, or blinks `1 → 0 → 1`.
  - Moved `drop-shadow` from `.splash-logo-title` onto `.splash-logo-container`, added `padding`/`line-height: 1.15`/`filter: none`/`will-change: background-position`, and smoothed `@keyframes logoShine` in `src/css/_typography.css` to eliminate the Chromium `background-clip: text` artifact.
- [x] **Step 32 — Clean Console Warnings, Debug Logs & Duplicate `#fairness-modal`:**
  - Fixed `tests/api.test.js` (`createTestApi` helper) so CI builds with Firebase `.env` secrets call `_initAuth()` only once (`6/6` passing both locally and with simulated CI env vars).
  - Silenced expected local-only Firebase warning and removed startup `console.debug` spam in `src/api.js`, `src/main.js`, `src/ui/Leaderboard.js`, and `vite.config.js`.
  - Removed 4 duplicate `#fairness-modal` blocks from `src/partials/modals.html` (515 → 383 lines) and set `chunkSizeWarningLimit: 600` in `vite.config.js`.
- [x] **Step 33 — Arcade Visual FX & Non-Slot Game Polish (Slots & Deployment Preserved):**
  - Enhanced global cabinet atmosphere (`src/css/_arcade-ui.css`, `src/css/_buttons.css`) with animated cyber grid drift, ambient neon spotlights, sweeping cabinet glass sheen, glossy button/card hover sweeps, cabinet win/jackpot/loss strobe animations, `.arcade-shockwave` overlay, `tabular-nums`, and crisp `focus-visible` outlines.
  - Added `spawnShockwaveRing()` and `triggerCabinetStrobe()` in `src/arcadeEffects.js` and wired them into `src/games/resultProcessor.js` for win, jackpot (double ring + 32-coin shower), loss, and hot streak events.
  - Added slot-machine win counter roll-up and vibrant neon confetti/jackpot particle bursts in `src/ui/resultAnimations.js`.
  - Upgraded visuals and animations across all non-slot games (`_wheel.css` marquee bulb rim & pointer tick, `_mines.css` 3D bevel/pop/blast, `_crash.css` radar grid/climb pulse/shimmer bar/impact shake, `_blackjack.css` emerald velvet felt/gold stitch/deal pop/hidden card shimmer, `_dice.css` dual-color win strobe, `_hilo.css` holographic foil sweep, `_number-buttons.css` specular chrome wheel segments & hub pulse).
  - Preserved Slots (`src/games/slots.js`, `src/css/_slot.css`, `#slots-area`), Firebase (`src/api.js`, `firestore.rules`), GitHub Pages (`.github/workflows/pages.yml` with `VITE_FIREBASE_ANON_AUTH=true`), `vercel.json`, and container-query responsive layouts across devices.
- [x] **Step 34 — Collapsible Header Menus, Emoji-Free Action Buttons & Mobile Proportional Sizing:**
  - Created `src/css/_header-menu.css` and moved Hub (`#hub-daily-bonus-btn`, `#hub-sound-toggle`, `#hub-music-toggle`) and Game (`#btn-game-info`, `#global-sound-toggle`, `#global-music-toggle`, `#global-theme-toggle`) utility buttons into clean collapsible dropdown menus (`#hub-menu-toggle` / `#game-menu-toggle`) with outside-click and `Escape` closing (`src/events/uiHandlers.js`) and green bonus-ready dot indicator (`src/ui.js`).
  - Removed boxy/white Android emoji icons (`🃏`, `💰`, `▶`, `🚀`, `🎡`) from non-slot game buttons in `src/partials/screen-game.html`, `src/games/crash.js`, `src/games/mines.js`, and `src/games/hilo.js`.
  - Replaced `rem`-dependent heights/paddings/fonts with `clamp(px, vw/dvh, px)` across `.btn`, `.bet-btn`, `.mines-count-btn`, `.game-title`, Hub mission cards (`src/ui/hubWidgets.js`), and Hub game stack (`index.html`), plus added `text-size-adjust: 100%` in `src/css/_reset.css` so mobile Chrome text zoom can no longer distort buttons or clip titles/icons.
  - Updated `tests/e2e/gameplay.spec.ts` to open `#hub-menu-toggle` before clicking `#hub-daily-bonus-btn`.
- [x] **Step 35 — Slot Reel Proportional Symbol Sizing & AUTO Bet-Button Fix:**
  - Added `container-type: size` on `.slot-reel` and switched `.slot-cell` font-size to `clamp(18px, min(56cqi, 21cqh), 52px)` with `flex: 0 0 calc(100% / 3)` and `overflow: hidden` in `src/css/_slot.css` so symbols never touch or overlap across any viewport or zoomed mobile font size.
  - Moved `will-change: transform` from individual `.slot-cell` elements onto `.slot-reel-container` (3 layers instead of ~84) and reduced mobile spin blur (`blur(1.5px)` cleared to `none`) with `gsap.killTweensOf` and explicit `flex-basis` cell heights in `src/games/slots.js` to stop blank/clipping GPU reel layers on Android Chrome.
  - Fixed `stopBetButtonsGlow()` in `src/animations/ui.js` to use `clearProps: "backgroundColor,borderColor"` instead of setting `transparent`, preventing preset bet buttons from turning invisible after stopping AUTO.
- [x] **Step 36 — Cross-Game Graphical Upgrades (Zero Duplication, Zero `!important`):**
  - Created shared `src/ui/gameSymbols.js` (uniform neon SVG slot symbols, payline SVG geometry, shared `renderHistoryStrip` pill renderer, 3D die pip generator, and roulette color helper) and `src/css/_game-fx.css` (imported in `src/css/main.css` with `prefers-reduced-motion` support).
  - Upgraded **Automat** (vector SVG symbols, marquee LED rim, SVG winning paylines, reel-2 anticipation glow), **Crash** (live SVG climb graph + area/tip, overdrive atmosphere tiers, recent multipliers strip), **Wheel** (flapper tick deflection, landing golden ring), **Roulette** (spinning horizontal number strip, last-6 history), **Hádanka 1–5** (charging arc ring, winning segment pop), **Blackjack** (inline deck shoe counter clearing score badge, 21/bust pill states), **Hi-Low** (mini card fan trail, escalating streak glow bar), **Kostka** (true 3D isometric CSS cube with 6 pip faces & shadow), **Miny** (sonar reveal ring, translucent unrevealed ghost mines), and reactive per-game cabinet accent theming (`data-active-game`).
  - Paused GSAP border tween inside active games (`src/games/screenSetup.js`) and restored it on Hub return (`src/events/globalHandlers.js`).
- [x] **Step 37 — Startup Flash Fix, Code Audit, Login Dropdown & Cohesive Neon Redesigns:**
  - Fixed `#info-panel` (`"Jak se hraje"`) startup flash by adding `hidden` in `src/partials/modals.html` and hiding `.info-panel`, `.delete-confirm-dialog`, and `.header-menu-dropdown` in `index.html` critical `@layer base` CSS.
  - Wrapped Login `#login-sound-toggle` / `#login-music-toggle` inside the unified collapsible `.header-menu-wrap` dropdown (`#login-menu-toggle`, `#login-header-menu`) and registered it in `HEADER_MENUS` (`src/events/uiHandlers.js`); updated `tests/e2e/main-flow.spec.ts`.
  - Redesigned **Automat** bezel (`.slot-marquee` dual-tone glowing neon gradient rim replacing yellow dots) and all 6 `SLOT_SYMBOL_SVGS` as luminous neon-glass vectors referencing shared gradients moved into `index.html` `<svg class="svg-defs">` (eliminating duplicate IDs). Removed dead `.slot-cell.sym-*` text-shadow rules from `src/css/_slot.css` and removed the last non-reduced-motion `!important` from `src/css/_arcade-ui.css`.
  - Fixed **Ruleta 0–35** clipping across all viewports (`320×568`, `390×844`, `844×390`, `1280×720`) by sizing `.roulette-frame` inside flex column bounds (`flex: 1 1 0; min-height: 0; aspect-ratio: 1 / 1`) with compact strip height (`14px` breathing room above `#roulette-side-bets`).
  - Upgraded **Hi-Low** with a live win-probability split bar (`#hilo-prob-low-bar`/`#hilo-prob-high-bar`), neon-glass playing card with corner rank/suit and streak aura tiers, centered round-1 stage (`.hilo-fan:empty { display: none; }`), and inline button multiplier chips.
  - Upgraded **Blackjack** to authentic `5:7` playing cards (`70×98px`) with corner rank/suit, ornate diamond-mesh back, neon-emerald felt arc, center `#bj-bet-chip` badge, and 4+ card fanning.
  - Converted **Kostka 1–6** into a frameless floating holographic neon-glass 3D cube (`border: 0px`) with resting isometric tilt (`-18° X, +24° Y`), glowing pips, and floating neon ground shadow.
  - Polished **Kolo štěstí** into a cohesive neon design with a spinning cyan/magenta/pink/gold rim, deep neon wedge gradients with cyan spokes, glowing cyan pointer, and dark-obsidian neon metallic hub.
  - Verified `compile_applet`, `lint_applet`, `npm run test` (30/30 files, 205/205 tests), and live Chromium visual checks via `playwright-cli` (`issues: []`, `dupSvgIds: []`, zero clipping).
- [x] **Step 38 — Removed Stuck Green Ring/Star Overlays & Verified Samsung S24 Ultra Landscape:**
  - Removed all `spawnShockwaveRing(...)` calls from `src/games/resultProcessor.js` (the centered green `#39ff14` `.arcade-shockwave` ring that stayed visible over Ruleta and Hub).
  - Hardened `src/arcadeEffects.js` and `src/ui/resultAnimations.js` with `prefersReducedMotion()`, `trackArcadeOverlay()` (`data-arcade-fx="1"` + guaranteed `setTimeout` DOM removal fallback), and `clearArcadeOverlays()`, and hooked `clearArcadeOverlays()` + `cancelWinConfetti()` into `GameUI.showScreen()` (`src/ui.js`) so no floating particle/overlay can persist across screens.
  - Polished Samsung S24 Ultra landscape layout (`src/css/main.css`: `max-width: min(98vw, 960px)`, `overflow: hidden` on `#screen-game > .game-container:not(.hidden)`, single-line `#crash-status-info`, balanced Hub nav vertical spacing).
  - Added unit test in `tests/arcadeEffects.test.js` covering `trackArcadeOverlay` & `clearArcadeOverlays`.
  - Verified live in Chromium across `915×412`, `915×360` (tight landscape), and `412×915` (portrait) on Hub and all 9 games — zero console errors, zero overflow/clipping, zero lingering overlays after a live Ruleta win and return to Hub.
  - Verified `compile_applet`, `lint_applet`, and `npm run test` (30/30 files, 206/206 tests).
- [x] **Step 39 — Mobile Fixes (Blackjack Fit, Mines Toast, Hádanka Circle, Hi-Low Neon Purple):**
  - Fixed **Blackjack** card clipping on mobile (`src/css/_blackjack.css`, `src/partials/screen-game.html`): made `.bj-hand-section` and `.bj-hand` flex proportionally (`flex: 1 1 0; min-height: 0; container-type: size;`), sized `.bj-card` from `.bj-hand` height (`min(94cqh, 96px)`) with `aspect-ratio: 5 / 7` and removed `container-type: inline-size` from `.bj-card` to prevent flex width collapse; enabled 4-column control bar from `340px`. Both dealer and player cards now fit cleanly on `320×568`, `360×640`, `390×844`, and `915×412`.
  - Fixed **Miny 5×5** grid shrinking on start (`src/partials/screen-game.html`, `src/css/_mines.css`, `src/games/mines.js`): moved `#mines-status-info` out of `.game-actions` into `#mines-area .game-main` as a floating translucent neon pill (`.mines-status-toast`) that appears briefly above the grid (`_showStatusToast`, auto-hides after `2.4s`) without shifting or shrinking the 5×5 board.
  - Fixed **Hádanka 1–5** oval distortion on narrow displays (`src/css/_layout.css`, `src/css/_number-buttons.css`): locked `.roulette-frame:has(.guess-chrome-wheel)` to strict 1:1 `width`/`height: min(90cqw, 90cqh, 300px)` (`flex: 0 0 auto`) and enforced `aspect-ratio: 1 / 1` on `.guess-chrome-wheel` (`ovalDiff: 0`, `centerDiff: 0` on `320×568`, `360×640`, `390×844`, `915×412`).
  - Redesigned **Hi-Low** card (`src/css/_hilo.css`, `src/css/_game-fx-cards.css`) from yellow/orange to luminous **neon purple/violet/magenta** (including matching streak bar gradient and foil sweep) so the gold win banner reads with high contrast.
  - Verified `compile_applet`, `lint_applet`, `npm run test` (30/30 files, 206/206 tests), and live Chromium mobile checks (`issues: []`).
- [x] **Step 40 — Unified Neon Purple Blackjack Cards & Corner Spacing Fix:**
  - Extracted shared neon purple playing card design tokens (`--card-purple-bg`, `--card-purple-border`, `--card-purple-inner-border`, `--card-purple-text`, `--card-purple-shadow`) into `src/css/_variables.css` and reused them in both `src/css/_hilo.css` and `src/css/_blackjack.css` to eliminate duplication.
  - Restyled all face-up **Blackjack** cards to match the Hi-Low neon purple deck with subtle inner hairline frame (`::before`) and harmonized purple card back (`.bj-card-hidden`), removing the pale white/blue vs pink mismatch and `.bj-card-red` class (`src/games/blackjack.js`, `src/css/_blackjack.css`).
  - Fixed corner rank-to-suit crowding (`.bj-corner`): added explicit flex `gap: clamp(2px, 3cqh, 3.5px)`, `line-height: 1`, refined corner/center font scaling, and `overflow: hidden` so ranks (`10`, `A`, `7`, `4`) and suits (`♠`, `♥`, `♦`, `♣`) have clear separation at `320×568`, `390×844`, and `915×412`.
  - Verified `compile_applet`, `lint_applet`, `npm run test` (30/30 files, 206/206 tests), and live Chromium screenshots across `390×844`, `320×568`, and `915×412` (`hasRedClass: 0`, clean rank-to-suit gap `1.8–2.1px`, zero clipping).
- [x] **Step 41 — Reliable Live In-App Update Button (`version.json` + Waiting SW):**
  - Updated `scripts/bump-version.js` to stamp a unique `buildId` (`${version}-${Date.now()}`) into `public/sw.js` `CACHE_NAME` and write `public/version.json` on every `npm run build`.
  - Updated `public/sw.js`: removed automatic `self.skipWaiting()` during `install` so new workers wait for player confirmation instead of reloading mid-game, and bypassed cache (`cache: 'no-store'`) for `version.json`.
  - Excluded `version.json` from the SPA rewrite in `vercel.json`.
  - Rebuilt `src/swRegister.js`: polls `./version.json` and SW updates every 60s (plus on `visibilitychange` and `online`), detects already-waiting workers on load, renders a persistent accessible neon banner (`role="status"`, **`AKTUALIZOVAT`** button, **`✕`** dismiss scoped to that `buildId` — no 30s auto-hide), waits for `controllerchange` after `SKIP_WAITING` before reloading, and only reloads on `controllerchange` when the player clicked Update.
  - Added responsive neon banner styles (`.sw-update-banner`, `.sw-update-btn`, `.sw-update-close`) in `src/css/_header-menu.css` with compact landscape sizing and `prefers-reduced-motion` support.
  - Added `tests/swRegister.test.js` (6 unit tests covering polling, baseline, dismiss semantics, `SKIP_WAITING` flow, and cache-clear fallback).



