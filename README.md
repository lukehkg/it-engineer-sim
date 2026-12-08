# 🖥️ IT Engineer Sim — Office Help Desk

🎮 **Play now:** [https://game.ai-daily.uk/](https://game.ai-daily.uk/)

**Cooking Mama-style office IT repair game.** Everyone in the office needs IT help — fix tickets one by one before your hearts run out! Fix **5 cases** and a **🤖 BOT helper joins you for 3 minutes**.

📄 **License:** MIT — you are free to **copy, download, modify, share, and play offline**. See [LICENSE](LICENSE).

---

## Screenshots

| Menu | Office + Bot Helper |
|------|---------------------|
| ![Menu](docs/screenshots/01-menu.jpeg) | ![Office](docs/screenshots/02-office-bot.jpeg) |
| **Fix Mini-Game** | **Who Fixed Most?** |
| ![Mini-game](docs/screenshots/03-minigame.jpeg) | ![Ranking](docs/screenshots/04-ranking.jpeg) |
| **🧠 AI Quiz** | |
| ![AI Quiz](docs/screenshots/06-quiz-question.jpeg) | |

---

## The Game

You are the office IT Engineer. Coworkers raise help tickets:

| Ticket | Steps |
|--------|-------|
| 🖱️ Give Mouse | grab mouse → plug USB → debug cursor |
| 📶 Set Wi-Fi | router lights → open Wi-Fi list → pick WPA2/WPA3 |
| 🔌 Plug Cable | pick RJ-45 → click into PC → check the switch end |
| 🖥️ Restart PC | save file → proper restart → quiz |
| 🖨️ Fix Printer | open tray → remove jam → UNC path quiz |
| 🔥 Server Fire | extinguisher → swap PSU → power on → quiz |

- **Cooking Mama loop** — each ticket is a timed step mini-game; faster = higher quality = more points
- **🤖 Bot helpers** — every 5 player fixes recruits a temporary bot for 3 minutes (max 4)
- **🧠 AI Quiz** — from the main menu, pick a topic (Hardware / Network / Web / Mixed) and answer **fresh questions written by AI** every round; streaks give bonus points, personal best saved. Works fully offline via a built-in question pool.
- **❄️ Freeze Time / 🐢 Slow Moment** — two golden buttons with a shared 25s cooldown
- **Speed ramp** — tickets spawn faster with every completed fix (8s → 3.5s)
- **3 hearts** — expired patience or failed fix = heart lost
- **5:00 shift** — final score → grade S/A/B/C → TOP 10 leaderboard

## Tech Stack

- **Phaser 3** (2D canvas game engine) + **TypeScript** + **Vite**
- **Node 22** zero-dependency server (esbuild bundle): AI hints via z.ai GLM with offline fallbacks, score persistence, static hosting
- **Docker** deployment (port 7860)

## Project Layout

```
src/
├── scenes/        MenuScene · OfficeHubScene · FixMiniGameScene · GameOverScene
├── entities/      ITGuy (player) · Coworker (NPC + desk + patience bubble)
├── ui/            TicketQueue · GoldenButtons · HUD · theme · scores
├── data/          tickets.ts — ticket + step definitions
├── main.ts        Phaser boot
server/index.ts    /api/hint (GLM) · /api/scores (leaderboard) · static client
archive/           v1.0 2D build-puzzle game (kept for reference)
plan.md · log.md   design doc + development log
```

## Quick start (local Docker)

```bash
# 1. put your keys in .env (ZAI_API_KEY + HF_TOKEN)
# 2. build & run
docker compose up --build -d
# 3. play → http://localhost:7860
```

## Quick start (no Docker)

```bash
npm install
npm run build
npm start          # serves on http://localhost:7860
```

## Environment (`.env`)

```
ZAI_API_KEY=...            # z.ai — GLM hint generation
ZAI_API_BASE=https://api.z.ai/api/paas/v4
ZAI_MODEL=glm-4.7-flash
```

Without `ZAI_API_KEY` the game still runs — the hint endpoint falls back to built-in static hints.

## Controls

- **WASD / arrows** to walk the office, **tap a ticket** to serve it.
- Mini-game: click **DO IT!** steps and pick the right quiz answers before the timer drains.
- ❄️ / 🐢 golden buttons freeze or slow the whole office — 25s shared cooldown.
- 3 hearts, 5:00 shift. Survive it, then claim your TOP 10 spot.

## Play Offline 🎒

The game is **fully self-contained** — copy it anywhere and play without internet:

1. **Download:** on GitHub click **Code → Download ZIP** (or `git clone https://github.com/lukehkg/it-engineer-sim.git`).
2. **Run** — pick one:
   - **Node.js (v22+):** `npm install` → `npm run build` → `npm start` → open http://localhost:7860
   - **Docker:** `docker compose up --build -d` → open http://localhost:7860
3. **No API key needed.** Without a z.ai key the hint button falls back to built-in tips, and your TOP 10 leaderboard is saved in your browser (localStorage) — everything works 100% offline after build.

You may copy the game to USB sticks, shared drives, or kiosk machines, modify it, and share it — MIT license covers all of it. Please keep the copyright notice.

## License

Released under the **[MIT License](LICENSE)** — free to copy, download, modify, distribute, and play offline, for personal or commercial use. Just keep the copyright notice.

## Roadmap

- [ ] Server-side leaderboard sync for the desk game (points-based)
- [ ] More offices / difficulty levels, sound effects
- [ ] GLM-generated dynamic tickets

---

_Built with GLM Flash (z.ai) + Cline — see [log.md](log.md) for the full development history._
