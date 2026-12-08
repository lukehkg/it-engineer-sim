---
title: IT Engineer Sim
emoji: 🖥️
colorFrom: blue
colorTo: green
sdk: docker
app_port: 7860
pinned: false
---

# 🖥️ IT Engineer Sim — Office Help Desk

**Cooking Mama-style office IT repair game.** Everyone in the office needs IT help — fix tickets one by one before your hearts run out!

🎮 **Play now:** [uklukie-ai-game-engineer.hf.space](https://uklukie-ai-game-engineer.hf.space)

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
- **❄️ Freeze Time / 🐢 Slow Moment** — two golden buttons with a shared 25s cooldown
- **Speed ramp** — tickets spawn faster with every completed fix (8s → 3.5s)
- **3 hearts** — expired patience or failed fix = heart lost
- **5:00 shift** — final score → grade S/A/B/C → TOP 10 leaderboard

## Tech Stack

- **Phaser 3** (2D canvas game engine) + **TypeScript** + **Vite**
- **Node 22** zero-dependency server (esbuild bundle): AI hints via z.ai GLM with offline fallbacks, score persistence, static hosting
- **Docker** → deployed on **Hugging Face Spaces** (`sdk: docker`, port 7860)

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
ZAI_API_KEY=...            # platform 1 — z.ai
ZAI_API_BASE=https://api.z.ai/api/paas/v4
ZAI_MODEL=glm-4.7-flash
HF_TOKEN=...               # platform 2 — Hugging Face (deploy only)
```

Without `ZAI_API_KEY` the game still runs — the hint endpoint falls back to built-in static hints.

## Controls

- **WASD / arrows** to walk the office, **tap a ticket** to serve it.
- Mini-game: click **DO IT!** steps and pick the right quiz answers before the timer drains.
- ❄️ / 🐢 golden buttons freeze or slow the whole office — 25s shared cooldown.
- 3 hearts, 5:00 shift. Survive it, then claim your TOP 10 spot.

## Deploy to Hugging Face Spaces

1. Create a Space → SDK: **Docker**.
2. Push this repo (README front-matter already configured: `sdk: docker`, `app_port: 7860`).
3. In Space settings → **Secrets** → add `ZAI_API_KEY`.
4. Game goes live at `https://<user>-<space>.hf.space`.

## Roadmap

- [ ] Server-side leaderboard sync for the desk game (points-based)
- [ ] More offices / difficulty levels, sound effects
- [ ] GLM-generated dynamic tickets

---
_Built with GLM Flash (z.ai) + Cline — see [log.md](log.md) for the full development history._
