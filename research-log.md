# 🎮 IT ENGINEER SIM — Research & Decision Log

**Project:** 2D "IT system engineer" office-build puzzle game
**Workspace:** `C:\GLM-game` · **Last updated:** 2026-12-07
**LLM plan:** z.ai GLM Flash models (direct API, **no OpenRouter**, **no Python**)

---

## 1. Model plan — z.ai GLM (direct endpoint only)

**API endpoint:** `POST https://api.z.ai/api/paas/v4/chat/completions` (OpenAI-compatible)
**Auth:** `Authorization: Bearer $ZAI_API_KEY`

| Model | Input $/1M | Output $/1M | Status | Use in game |
|---|---|---|---|---|
| `glm-4.7-flash` | **FREE** | **FREE** | ✅ default | hints / validation |
| `glm-5.3-flash` | $0.15 | $0.50 | upgrade path | smarter hints (optional) |
| `glm-5.3-flashx` | $0.37 | $1.25 | heavy reasoning | not needed |
| `glm-4.6v-flash` | FREE | FREE | future | vision (screenshot checks) |

Runtime usage: **2–3 calls per level** (hint + feedback) ≈ **20k–30k tokens per full playthrough ≈ $0.00** with the free flash model.

---

## 2. MCP tooling (constraint: **no Python**)

| MCP Server | Language | License | Verdict |
|---|---|---|---|
| **mcp-for-blender** (ahujasid, 37.8k★) | **Python** (`uvx mcp-for-blender`) | GPL-3.0 | ❌ **excluded** — requires Python. Optional local-only dev tool in a separate container if ever needed. |
| **godot-mcp** (Coding-Solo, 6.9k★) | **Node/TS** (`npx @coding-solo/godot-mcp`) | MIT | ✅ **kept** — dev-time scene/asset validation only |
| unity-mcp (CoplayDev, 16.5k★) | C# | various | ❌ requires Unity Editor |

**Decision:** godot-mcp only, dev-time. The shipped game **never** calls MCP at runtime — runtime talks only to z.ai.

## 3. Language choice — Rust vs TypeScript (no Python)

| Criterion | TypeScript ✅ | Rust |
|---|---|---|
| 2D web game (drag-drop puzzle) | Phaser 3 / PixiJS — HTML5 native ✅ | Bevy→WASM, 2–6 MB bundle, manual UI ❌ |
| HF Spaces deployment | `static` or `docker` (node) ✅ | Docker only |
| z.ai API client | `fetch` — trivial ✅ | reqwest — more boilerplate |
| MCP compatibility | godot-mcp is Node ✅ | no Rust game MCP exists ❌ |
| GLM iteration cost | few retries ✅ | borrow-checker loops = 2–4× tokens ❌ |
| Build/HMR speed | Vite < 1 s ✅ | 1–3 min compile ❌ |
| Runtime perf / binary size | sufficient | faster / smaller (unneeded) |

**Verdict: TypeScript everywhere** — Phaser 3 + Vite client, zero-runtime-dependency Node server (bundled by esbuild). No Python anywhere in the stack.

---

## 4. Hosting — Hugging Face Spaces

- Free CPU hardware: **4 vCPU / 15 GB RAM / 50 GB disk**, auto-sleep when idle.
- This game: `sdk: docker`, `app_port: 7860`. Node serves static client + `/api` proxy — **ZAI_API_KEY stays server-side** (never in the browser).
- Free asset pipeline: HF Spaces image models (FLUX / Qwen-Image) → PNG sprites. MVP uses runtime-generated Phaser textures (no external assets needed).

---

## 5. Architecture

```
Browser (Phaser 3 client, 960x640)
   │  drag-drop puzzle · MCQ modal · 5:00 timer · green/red feedback
   │  fetch /api/hint
   ▼
Node server (dist/server/index.js, zero deps, port 7860)
   ├─ static: dist/client (Vite build)
   ├─ POST /api/hint  ──►  z.ai GLM  (https://api.z.ai/api/paas/v4)
   │                        fallback static hints if key missing/error
   └─ GET  /api/health
Deploy: local `docker compose up` → same image → HF Space (sdk: docker)
```

---

## 6. Level design (each level: puzzle box + MCQs, 5:00 limit)

| Level | Puzzle sequence (8 parts) | MCQ topics |
|---|---|---|
| **1 — Build PC & Wi-Fi** | Motherboard → CPU → RAM → M.2 SSD → PSU → Router → RJ-45 → Wi-Fi setup | CPU socket, RAM volatility, router role, RJ-45, gateway IP, WPA2/3 |
| **2 — Rack Server & Windows Sharing** | Rack rails → chassis → patch to switch → Win admin account → SMB shared folder → shared printer → client connect → save & print test | SMB, share permissions, UNC path, standard user, port 445, add printer |
| **3 — Web Platform & DNS** | Domain → DNS A record → Nginx → frontend files → MySQL → firewall 80/443 → restart service → open in browser | A record, port 443, index.html, relational DB, launch order, nslookup |

Mechanic: drag parts from tray into numbered slots → **green** flash when correct / **red** when wrong; MCQ after each correct placement; hint button calls GLM.

---

## 7. Estimates

| Metric | Value |
|---|---|
| Player playtime | 3 × ≤5 min = **15 min max** |
| Runtime LLM calls | 2–3 / level |
| Runtime tokens / playthrough | 20k–30k |
| Runtime cost (glm-4.7-flash) | **$0.00** |
| Runtime cost (glm-5.3-flash) | ≈ $0.006 / playthrough |
| Dev build (agent) | ~12–20 agent-hours, 400k–900k tokens |
| HF Space hosting cost | $0 (free CPU tier) |

---

## 8. Changelog

- **2026-12-07** — initial research; GLM Flash pricing captured; OpenRouter rejected (z.ai direct); Python banned → mcp-for-blender excluded, godot-mcp kept; Rust vs TypeScript researched → **TypeScript chosen**; HF Docker Space plan set (port 7860); 3-level design drafted; local Docker-first workflow agreed.
- **2026-12-07 (build)** — full MVP built & verified locally:
  - ✅ `npm run typecheck` clean; Vite client build (346 kB gzip) + esbuild server (5.7 kB, zero runtime deps)
  - ✅ Menu render + level unlock progression (localStorage)
  - ✅ Level 1 full automated playthrough: 8/8 parts, all 6 MCQs, LEVEL CLEAR + best-time saved
  - ✅ Wrong drop → red flash + bounce back; correct drop → green + placement
  - ✅ 5:00 timer → TIME'S UP end panel (RETRY / NEXT LEVEL)
  - ✅ `POST /api/hint` proxy verified (fallback mode until `ZAI_API_KEY` is filled in `.env`)
  - ✅ `docker compose up --build -d` → container `glm-it-sim` Up, game served at `http://localhost:7860`
  - ⏭ Next: fill real keys in `.env` → GLM hints go live; push to HF Space (`sdk: docker`, add `ZAI_API_KEY` as Space secret)
- **2026-12-07 (UI v2 — colorful redesign, inspired by BlendSwap #16342 "Set of Computer Components")**:
  - All fonts enlarged: menu title 58px, level titles 28px, MCQ question 20px, choices 17px, timer 32px, part labels 13px bold
  - `src/ui/palette.ts` — per-part vibrant color + emoji icon (24 parts), per-level accent themes (L1 green / L2 amber / L3 purple)
  - Gradient backgrounds per scene, confetti dots on menu, color-coded slot borders, glowing gradient canvas frame in `index.html`
  - Emoji rendering audit: this dev machine draws some emoji monochrome — swapped those (🔌→⚡, 🔗→🟡/🧵, 🗄️→🧰, 🛤️→🧲, 🗃️→📦); verified colored on-canvas
  - Re-verified in Docker build: colored tray cards, correct/wrong feedback, MCQ modal, timer all working
- **2026-12-07 (v0.3 — Labor-Power pixel style + fakes + ranking)**:
  - Full **pixel-art redesign** (ref: featurekreep.itch.io/labor-power): Press Start 2P + VT323 webfonts, warm cream/ink palette, chunky 4px ink borders + hard shadows, pixel confetti; MCQ / end panels / buttons / hints all restyled
  - **Fake decoy parts**: 3 per round (GAMING GPU, COFFEE MAKER, CRYPTO MINER, ...) — tray now 11 items in 2 rows; decoys red-flash + "FAKE PART!" toast and never count toward completion
  - **Top-10 ranking**: total time across 3 rounds; `SubmitScene` name entry (keyboard, max 10 chars) → `POST /api/scores` → persisted to `data/scores.json` (Docker volume `./data:/app/data` survives rebuilds); `RankingScene` renders top 10 with gold/silver/bronze chips; localStorage fallback when server unreachable
  - Verified live: menu, level with fakes, fake rejection, MCQ, ranking table with seeded demo scores
- **2026-12-08 (v1.0 — LIVE on Hugging Face)**:
  - Model fix: free `glm-4.7-flash` kept returning z.ai 1305 (service overloaded) → switched to **`glm-5.3-flash`** with `thinking:{type:"disabled"}` — hints confirmed live (`source: "glm"`) locally and on HF
  - Deployed to HF Space: **https://uklukie-ai-game-engineer.hf.space** (`sdk: docker`, port 7860)
  - Space secrets/variables set via HF API: `ZAI_API_KEY` (secret), `ZAI_MODEL=glm-5.3-flash` (variable)
  - Deploy method: git push of source (21 files) — Space builds from Dockerfile, no artifacts uploaded
  - Live checks passed: `/api/health` ok + glm-5.3-flash + key configured; `/api/hint` → source "glm" with real hint; page HTTP 200; game renders in browser
  - Note: `hf-deploy/` temp clone removed (contained token in .git/config). HF Space `data/` is ephemeral — leaderboard resets on rebuild unless persistent storage is added later
- **2026-12-08 (v1.1 — AI-generated graphics)**:
  - z.ai image API rejected (no balance on `glm-image`) and HF inference token returned 403 → used **Pollinations.ai (free, FLUX model)** to generate all game art
  - **33 part sprites + 1 menu banner** generated at 512px, cropped (removes watermark) and resized to 256px via System.Drawing; ~2.8 MB total
  - Batch job `gen-assets.ps1` (detached): sequential with 46s delay (free tier = 1 img/45s), 503 retries — full set in ~32 min
  - `LevelScene.preload()` loads `public/assets/parts/{slug}.png` per part; cards render AI sprite (white sticker on colored card) with emoji fallback if texture missing
  - Menu shows AI pixel-art office banner behind the title; fixed slots bug (fakes created phantom slots 9-11)
  - HF push required **git-lfs** (HF rejects plain-git binaries on Xet storage): `*.png` tracked, 34 files, 2.9 MB
  - Live-verified: banner loaded, sprites 11/11 on Round 1, assets HTTP 200 on `uklukie-ai-game-engineer.hf.space`
- **2026-12-08 (v1.2 — mobile auto-scaling)**:
  - Added Phaser `Scale.FIT` + `CENTER_BOTH` and a flex-fill `#gamewrap` (max 960×640, min 200px tall) — canvas now letterboxes into any screen
  - Portrait phones get a pixel-style "PLEASE ROTATE YOUR DEVICE" overlay (CSS media query)
  - Verified by emulated device: landscape 844×390 → canvas 482×321 fully visible; portrait → rotate hint; desktop unchanged at 960×640
  - Deploy lesson: robocopy silently skips forward-slash file patterns (`src/main.ts`) — use `Copy-Item` for individual files; HF clone needs `GIT_CLONE_PROTECTION_ACTIVE=false` when git-lfs hooks are installed
- **2026-12-08 (v1.3 — naming, cleaner UX, clearer text)**:
  - Removed both technical footer texts (page footer + in-menu credit line)
  - **Player naming on the first page**: "TAP HERE TO SET YOUR NAME" plate on the menu → pixel keyboard editor (A-Z 0-9, backspace, ENTER=OK, CANCEL); name stored in `it-sim-player` and auto-filled at score submit
  - **Ranking always shows something**: every submit is also stored in `it-sim-my-scores` (localStorage); `mergeScores()` merges server + local rows (dedup by timestamp) — table survives HF rebuild wipes
  - Text clarity: slot hints VT323 19→23px darker ink (#4a3a4a), part labels 19→22px, slot numbers 11→13px
  - Verified locally (menu plate, editor overlay, screenshots) and deployed to HF








