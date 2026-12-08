# log.md — IT Engineer Sim: Office Help Desk

## 2026-12-08 — Day 1

### Cleanup
- Deleted ~90 junk files: 40+ `verify-*.jpeg` screenshots, `test-sprite.png`, `test-icons/`, `server.pid`, all `*.log` build artifacts.
- Repo root is now config + docs only.

### Reorganization
- Old 2D puzzle archived to `archive/old-2d-puzzle/` (scenes, levelData, palette). Not in tsconfig include → typecheck stays green.
- Kept shared core: `src/ui/theme.ts`, `src/ui/scores.ts`, `src/api.ts`.
- Created `src/entities/`, `src/data/`, `public/assets/office/`, `public/assets/characters/`.

### Build (Cooking Mama office edition)
- `src/types.ts` — TicketDef/FixStep/ActiveTicket types.
- `src/data/tickets.ts` — 6 tickets: GIVE MOUSE, SET WI-FI, PLUG CABLE, RESTART PC, FIX PRINTER, SERVER FIRE (extinguish first!).
- `src/entities/ITGuy.ts` — pixel IT guy, tween auto-walk to desks, WASD/arrow movement.
- `src/entities/Coworker.ts` — desk + PC + coworker + speech bubble + patience ring.
- `src/ui/TicketQueue.ts` — clickable right-side ticket list.
- `src/ui/GoldenButtons.ts` — ❄️ FREEZE TIME (timeScale 0 / 8s) + 🐢 SLOW MOMENT (0.5× / 8s), 25s shared cooldown ring.
- `src/ui/HUD.ts` — hearts, score, shift timer, speed badge.
- `src/scenes/OfficeHubScene.ts` — office grid (6 desks), manual tick loop honoring `registry timeScale`, spawner ramps from 8s → 3.5s per ticket.
- `src/scenes/FixMiniGameScene.ts` — overlay mini-game: timed steps (click / choose), quality multiplier, heart loss on fail.
- `src/scenes/GameOverScene.ts` — grade (S/A/B/C), name entry, POST `/api/scores`, top-10 table with server+local merge.
- `src/scenes/MenuScene.ts` — title + PLAY + name plate + ranking shortcut.
- `src/main.ts` — rewired to the 4 new scenes; archived imports removed.

### Verify
- `npm run typecheck` → clean.
- `npm run build` → client + server bundle OK.
- Docker rebuild → http://localhost:7860 verified with screenshots (hub, mini-game, game over).

### Verify (browser, http://localhost:7860)
- Menu → START YOUR SHIFT → hub renders (6 desks, IT Guy, ticket sidebar, 2 golden buttons, HUD).
- **BUG FOUND + FIXED:** hub state (hearts/gameOver) lived on class fields set at construction → restarting the scene after GameOver kept `hearts=0, gameOver=true` → instant soft-lock on shift #2. Fix: reset all per-shift state in `init()`.
- Mini-game: serve → IT Guy walks → overlay opens → click steps + choose steps advance → success awards points (97 for GIVE MOUSE at partial quality) → desk cleared → coworker celebrates.
- Patience expiry → heart lost → red flash → 3 hearts → SHIFT OVER → GameOver scene (grade, name entry prefilled from menu, local top-10, BACK).
- Golden buttons: FREEZE sets `timeScale=0` (patience drain stops, verified 0.73s before vs 0.73s total during freeze), SLOW = 0.5×, shared 25s cooldown, press during cooldown correctly blocked. Player keeps moving on real time during freeze.
- Fix: mini-game choose options re-spaced (`y = cy+105+i*52, h=40`) so the 3rd option no longer overflows the panel.
- Note: one transient `drawImage` WebGL error during rapid programmatic scene.stop churn — game loop kept running, not reproduced in normal play; watch on live.

### Deploy
- Pushed to HF `uklukie/ai-game-engineer` → live verify.
- **Deploy lesson:** `.gitignore` rule `data/` (server scores) also silently excluded `src/data/tickets.ts` from the push → HF build failed (`Could not resolve "../data/tickets"`). Fix: add `!src/data/` exception. Local Docker worked because nothing ignores files locally — always check the Space build log, not just local.
