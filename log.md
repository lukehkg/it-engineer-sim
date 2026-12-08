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
- **Deploy lesson 2:** PowerShell multi-line commit message broke command parsing → commit was created BEFORE the new file was fully copied into the deploy clone; `Copy-Item -Recurse -Force` dir-merge also silently skipped the new `src/entities/BotHelper.ts`. Fix: robocopy /MIR for deploy clones + single-line commit messages + always `git cat-file -e HEAD:<newfile>` before pushing.

## 2026-12-08 — v2.1: Bot Helpers + fix-count ranking

- **New feature:** every **5 player-fixed cases** recruits a **🤖 BOT helper for 3 minutes** (max 4 concurrent, BOT-1..BOT-4).
  - `src/entities/BotHelper.ts` — walks to unclaimed tickets, 4s work bar, completes at 85% quality; name tag floats over the robot; join/leave toasts.
  - Tickets claimed by a bot are locked (player gets "BOT-1 IS ALREADY ON IT!").
  - Bots use scaled time (freeze/slow pause them); the 3-minute lifetime is real time.
- **Ranking = who fixed most cases:** GameOver now shows "WHO FIXED MOST?" — CASES fixed per worker (player name vs BOT-1..4) + points, sorted by cases. Persistent local TOP 10 aggregated per worker, with legacy-data self-heal (duplicate names merged).
- HUD: 🤖 bot counter badge.
- **Docs scrub:** removed all deploy-platform mentions from `README.md` (incl. front-matter) and `.env.example`; GitHub-facing README now links only the GitHub repo.
- **GitHub:** pushed to https://github.com/lukehkg/it-engineer-sim (public).
- **Verified live:** BOT-1 recruited → walked → fixed autonomously (93 pts) → stats + rank table correct; leaderboard aggregation clean after self-heal (LUKE 16f vs BOT-1 12f, no duplicates).

## 2026-12-08 — v2.1.1: layout fixes

- **Caption overlap:** "OFFICE HELP DESK — fix 5 cases…" was hidden behind the golden buttons + HUD panel → moved beside/below them (`x210, y80`), text shortened.
- **Patience bar overlap:** bar covered the speech-bubble tail → moved down to `y-72` (between tail and coworker head).
- **Bubble readability:** bubbles widened `124×48 → 140×52`, label wrap width `74 → 88` — ticket names no longer wrap awkwardly.
- Fixed screenshot committed; verified live on game.ai-daily.uk (new bundle index-D0yxWJr4.js contains all fixes).

## 2026-12-08 — v2.2: AI Quiz on the main menu

- **Main menu → 🧠 AI QUIZ** — topic selection (HARDWARE / NETWORK / WEB / MIXED), then **GLM writes 5 fresh multiple-choice questions** via the new `POST /api/quiz` endpoint (`server/index.ts`: strict JSON prompt → parse + shape validation → validated questions; on any failure the server falls back to a built-in offline pool, and the client has a second offline pool in `src/data/quizFallback.ts` so the mode works even on static hosting).
- **QuizScene** (`src/scenes/QuizScene.ts`): animated "AI is writing your questions" loading state, A–D choice buttons, correct/wrong flash + explanation line, streak bonus (+25 per extra streak step), score, results panel with personal-best save (`it-sim-quiz-best`).
- Menu: new purple **AI QUIZ** button wired to the scene; `main.ts` registers `QuizScene`.
- Hardening: `pick()` tolerates null text objects; GLM JSON validated before use (invalid → fallback pool).
- **Verified:** local GLM generation returned 5 real questions per topic (e.g. "What does 'RAM' stand for?" with 4 valid choices); answering through the real click path awards +100 & streak; deployed to game.ai-daily.uk and confirmed live (new bundle index-DZorlMXS.js, quiz scene boots and generates on the domain).

