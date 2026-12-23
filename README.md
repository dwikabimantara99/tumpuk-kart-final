# TUMPUK — Volcanic Island Spice-Stack Kart Racer

![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/dwikabimantara99/tumpuk-kart-final/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/dwikabimantara99/tumpuk-kart-final/reward.svg)

Original offline 3D kart racer built for the [make.fun best kart racer game bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

## Core Mechanic: TUMPUK
Every spice pickup stacks a crate onto your kart's low rear rack (up to 6 crates, each adding **+2.8% top speed** while increasing cornering sway). Riding the glowing **apex racing line** stabilizes the stack; taking a hard corner poorly or taking an item hit topples the crates and triggers an exact **single 360° spin** (`0.72s`) followed by `1.6s` recovery invulnerability.

## Features
- **8 sunlit volcanic island tracks × 2 directions = 16 layouts**, **2 Grand Prix Cups**, **48 medals**
- **8 distinct original racers** with saturated colors, unique chassis shapes, and balanced stats
- **3-tier intentional drift** (Cyan / Amber / Magenta sparks + skidmarks + FOV boost + speed lines)
- **9 original rank-conditioned comeback items** with `1.5s` incoming telegraph arcs
- **2 discoverable risk-reward shortcuts per track** with visible archways, ramps, and gold minimap routes
- **100% offline static HTML5 + Three.js** — zero network requests, Web Audio procedural synth, keyboard + mouse controls

## Controls
- **Drive / Steer**: `W/A/S/D` or `Arrow Keys` (or hold & move **Mouse** to steer)
- **Drift**: `Shift` (hold while steering through corners to charge Tier 1–3 boost)
- **Use Item**: `Space`, `E`, or **Left Click**
- **Pause / Restart**: `Esc` / `P` to pause, `R` to quick restart

## Local Play & Dossier Build
```bash
node serve.ts
MAKEFUN_OUTPUT_DIR=out node main.ts
```
