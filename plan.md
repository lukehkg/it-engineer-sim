# plan.md — IT Engineer Sim: Office Help Desk (Cooking Mama Style)

**Project:** `C:\GLM-game\` · Phaser 3 · TypeScript · Vite · Node server · Docker → Hugging Face Space
**Goal:** Pivot from the 2D puzzle game to a Cooking Mama-style office IT repair game in 2 days.
**Reference:** https://www.reddit.com/r/CookingMama/comments/1wk10ia/anybody_else_still_remeber_the_cooking_mama_lets/
**Started:** 2026-12-08

---

## 1. Core Loop

1. **Office Hub** — top-down office with desks. Coworkers pop up with speech bubbles:
   "Give mouse", "Set Wi-Fi", "Plug cable", "Restart PC", "Fix printer", "Server smoking!".
2. **Tap a ticket** → IT Guy auto-walks to the desk → **Fix Mini-Game** opens (Cooking Mama style).
3. **Fix Mini-Game** — 3–4 timed steps. Correct + fast steps fill a quality bar; timeout/fail loses a heart.
4. **Golden Buttons** (HUD, 2 total):
   - ❄️ **FREEZE TIME** — timeScale 0 for 8s (tickets stop spawning, patience paused).
   - 🐢 **SLOW MOMENT** — timeScale 0.5 for 8s.
   - Each has a 25s cooldown, never both active.
5. **Speed up** — ticket spawn interval shrinks with every completed ticket (difficulty ramp).
6. **Game Over** — 3 hearts lost or shift timer ends → score = tickets × quality → submit → TOP 10 ranking.

## 2. Scoring

- `points = basePoints × quality` where quality = remaining step time fraction (0.5–1.0).
- Grade at game over: S ≥ 3000, A ≥ 2000, B ≥ 1200, C otherwise.
- Submits to existing `/api/scores` (name + totalSec) — reuse `mergeScores()` local+server merge.

## 3. Architecture

| File | Responsibility |
|------|----------------|
| `src/main.ts` | Phaser boot; scenes: Menu, OfficeHub, FixMiniGame (overlay), GameOver |
| `src/types.ts` | TicketDef, FixStep, ActiveTicket |
| `src/data/tickets.ts` | 6 ticket definitions with step sequences |
| `src/entities/ITGuy.ts` | player avatar, tween auto-walk + WASD movement |
| `src/entities/Coworker.ts` | desk + PC + person + speech bubble + patience bar |
| `src/ui/TicketQueue.ts` | right sidebar of active tickets (clickable) |
| `src/ui/GoldenButtons.ts` | freeze/slow power-ups with cooldown ring (registry timeScale) |
| `src/ui/HUD.ts` | hearts, score, shift timer, difficulty badge |
| `src/scenes/OfficeHubScene.ts` | office layout, spawner, manual tick loop honoring timeScale |
| `src/scenes/FixMiniGameScene.ts` | launched as overlay; pauses hub; step mini-game |
| `src/scenes/GameOverScene.ts` | score, name entry, submit, top-10 table |
| `src/scenes/MenuScene.ts` | title, PLAY, name plate, ranking shortcut |

**Timing model:** all timers are manual accumulators in `update(delta)` multiplied by `registry.get('timeScale')` — freeze/slow is exact and pause-safe.

## 4. Assets

- Reuse `public/assets/parts/*.png` where fitting; emoji icons for requests (mouse 🖱️, Wi-Fi 📶, cable 🔌, 🖨️, 🔥).
- Office furniture drawn with Phaser graphics (desks, PCs, floor) — pixel/ink theme kept.
- New empty dirs: `public/assets/office/`, `public/assets/characters/` for future art.

## 5. Sprint

| Block | Task | Status |
|-------|------|--------|
| D1 AM | Cleanup (~90 junk files), folder reorg, archive old scenes | ✅ done |
| D1 AM | plan.md + log.md | ✅ done |
| D1 PM | types, tickets data, entities, ui components, hub scene | ✅ done |
| D1 PM | mini-game scene, golden buttons, HUD | ✅ done |
| D1 PM | menu + game over scenes, main.ts wiring | ✅ done |
| D2 AM | typecheck + build + fix errors | ✅ done |
| D2 AM | local Docker verify with browser screenshots | ✅ done |
| D2 PM | deploy to HF + live verify | ✅ done |
| D2 PM | final log.md entry | ✅ done |

## 6. Risks

| Risk | Mitigation |
|------|-----------|
| Scope creep beyond 2 days | MVP = 6 ticket types, 3 hearts, 1 office layout |
| Freeze/slow exploits | 25s cooldown, never simultaneous |
| Old scenes break typecheck | archived outside `tsconfig include` (`src`, `server` only) |

## 7. Out of Scope (Phase 2 candidates)

- True 3D (Three.js) office — separate project phase
- More offices/levels, upgrades shop, sound, GLM-generated dynamic tickets
