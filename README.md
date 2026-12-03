# Neon Fighter - 2D Fighting Game

A browser-based 2D fighting game built with vanilla HTML5 Canvas, CSS3, and native ES Modules (JavaScript ES6+). No frameworks, no build step — serve via local HTTP and play.

![Game Preview](https://img.shields.io/badge/Play-Online-brightgreen) ![License](https://img.shields.io/badge/License-MIT-blue) ![Status](https://img.shields.io/badge/Status-Active-success)

---

## ✨ Features

- **6 Unique Characters** — Striker, Titan, Shadow, Mage, Wrestler, Assassin with distinct stats, weapons, and playstyles
- **4 Parallax Stages** — Neon City, Ancient Dojo, Void Arena, Sunset Rooftop with animated backgrounds
- **Best of 3 Rounds** — Match decided by 2 round wins; round-win dots shown in the HUD
- **Physics-Based Combat** — Asymmetric gravity (faster fall), snappy braking, landing squash, knockback, air juggles (max 3 hits), hit pause, screen shake
- **Class-Specific EX Skills** — Spend 30 EX on a unique move (see below)
- **Guard Crush** — Holding block >3s shatters the shield and staggers you for ~1.25s
- **Dash** — Double-tap a movement key for a quick burst
- **Smart AI** — Adjustable difficulty (easier in 1P mode), reactive blocking, state-based behavior
- **Multiple Input Methods** — Keyboard, Dual Gamepad (Gamepad API), Mobile Touch Controls
- **Polished UI & Persistence** — Smooth HP/EX bars, damage numbers, KO slow-mo, low-HP pulse warning, plus saved settings and last selected characters/stage (`localStorage`)
- **Synthesized Audio & BGM** — Web Audio API SFX and a 16-step synthwave BGM loop (togglable in Settings)
- **Debug Hitbox Overlay** — Press `F1` to inspect hurtboxes, melee reach zones, and projectile hitboxes live
- **Procedural Vector Fighters** — All fighters drawn at runtime with per-class weapon models (idle, run, jump, attack, hit, block, shoot)

---

## 🎮 Controls

### Player 1 (Keyboard)
| Action | Key |
|--------|-----|
| Move Left | `A` |
| Move Right | `D` |
| Dash | Double-tap `A` / `D` |
| Jump | `W` |
| Block | `S` (hold) |
| Attack | `J` |
| EX Skill (30 EX) | `K` |
| Pause | `P` / `ESC` |
| Restart | `R` |
| Hitbox Debug | `F1` |

### Player 2 (Keyboard) — Local 2P Mode
| Action | Key |
|--------|-----|
| Move Left | `←` |
| Move Right | `→` |
| Dash | Double-tap `←` / `→` |
| Jump | `↑` |
| Block | `↓` (hold) |
| Attack | `0` (Numpad) |
| EX Skill (30 EX) | `1` (Numpad) |

### Gamepad (Dual Supported)
| Action | Button |
|--------|--------|
| Move | Left Stick |
| Jump / Block | Left Stick Up / Down |
| Attack | **A / Cross** (Button 0) |
| EX Skill | **B / Circle** (Button 1) |
| Block | **LB / L1** (Button 6) |
| Pause | **Start / Options** (Button 9) |
| Restart | **Select / Share** (Button 8) |

*Player 1 = first connected gamepad, Player 2 = second gamepad (2P mode only)*

### Mobile Touch
- **Left side** — Virtual joystick for movement
- **Right side** — Action buttons (Attack, EX Skill, Block, Jump)
- Auto-shows on screens ≤ 768px

---

## 👥 Characters

| Class | HP | Speed | Jump | Damage | Weapon | Archetype |
|-------|----|-------|------|--------|--------|-----------|
| **Striker** | 100 | 5.0 | 16 | 10 | Saber | Balanced |
| **Titan** | 130 | 3.5 | 14 | 16 | Greatsword | Heavy / Power |
| **Shadow** | 85 | 6.8 | 18 | 6.5 | Twin Daggers | Speed / Rushdown |
| **Mage** | 80 | 4.0 | 15 | 8 | Staff | Zoner / Projectile |
| **Wrestler** | 150 | 3.0 | 12 | 22 | Gauntlets | Grappler / Tank |
| **Assassin** | 70 | 8.0 | 20 | 9 | Claws | Speed / High Mobility |

---

## 🏟 Stages

| Stage | Theme | Ambient Color |
|-------|-------|---------------|
| **Neon City** | Cyberpunk nightscape | Blue/Cyan |
| **Ancient Dojo** | Traditional training hall | Orange/Amber |
| **Void Arena** | Dark cosmic void | Purple/Magenta |
| **Sunset Rooftop** | Golden hour rooftop | Gold/Amber |

Each stage has unique parallax layers, ambient particles, and neon ground lines.

---

## 🚀 How to Run

```bash
# Serve via local HTTP (required for ES Modules & Gamepad API)
npx serve .
# or
python3 -m http.server 8000
# then open http://localhost:8000
```

**Note:** Native `<script type="module">` imports and the Gamepad API require HTTP/HTTPS (`localhost`) — opening `index.html` directly via `file://` will fail module CORS checks.

### Running Tests

```bash
node test.js
```

`test.js` dynamically imports the live ES modules (`fighters/`, `game/`, `input/`) and runs assert-based checks.

---

## 🛠 Tech Stack

- **HTML5 Canvas** — 2D rendering
- **CSS3** — Flexbox, Grid, animations, backdrop-filter, responsive design
- **Vanilla JavaScript (ES6+)** — Game loop, physics, input, AI, procedural vector fighters
- **Web Audio API** — Synthesized sound effects (slash, hit, block, jump, projectile, win) + 16-step synthwave BGM loop
- **Gamepad API** — Dual controller support
- **Touch Events** — Mobile virtual controls

No dependencies, no build tools, no transpilation.

---

## 📁 Project Structure

```
.
├── index.html          # Main HTML structure, menus, HUD, touch controls
├── main.js             # ES module entry point (boots the game)
├── style.css           # All styling (responsive, animations, themes)
├── test.js             # Assert-based self-check linked to ES modules (node test.js)
├── game/
│   ├── state.js        # Single shared mutable state + preference sanitization
│   ├── physics.js      # Gravity, friction, combat rules & hitbox geometry
│   ├── audio.js        # Web Audio synth SFX + 16-step BGM loop
│   └── game.js         # Engine: loop, round flow, combat, HUD, localStorage prefs
├── fighters/
│   ├── classes.js      # Character class stats (6 fighters)
│   ├── stages.js       # Stage theme data (4 stages)
│   └── fighter.js      # Player/enemy templates & createFighter()
├── input/
│   ├── keyboard.js     # Keyboard, double-tap dash, F1 debug toggle & menu routing
│   ├── gamepad.js      # Gamepad polling + menu nav
│   ├── navigation.js   # Grid-aware focus navigation
│   └── touch.js        # Mobile joystick + buttons
├── ai/
│   └── enemy.js        # CPU opponent state machine
└── render/
    ├── background.js   # Stage background + parallax
    ├── fighter.js      # Procedural vector fighter drawing
    ├── projectiles.js  # Projectile update + draw
    ├── trail.js        # Weapon swing trail
    ├── particles.js    # Particles + damage numbers
    ├── debug.js        # F1 hitbox/hurtbox debug overlay
    └── preview.js      # Character-select preview rendering
```

---

## 🎯 Gameplay Mechanics

- **Health** — Depletes on hit; chip damage (1 HP) on block
- **EX Meter** — Passive gain (0.05/frame) + bonus on hit/block; max 100
- **Class EX Skill** — Costs 30 EX, unique per weapon (see table below)
- **Guard Crush** — Blocking continuously for 3s (180 frames) breaks your guard: shield shatters, 1.25s stagger. Shield glows red as a warning after 2s
- **Dash** — Double-tap left/right within 260ms for a fast burst
- **Air Juggles** — Max 3 hits, decaying launch height
- **Hit Pause** — 6-30 frames freeze on impact for impact feel
- **KO Slow-Mo** — Dramatic slowdown before each round result
- **Best of 3** — First to 2 round wins takes the match
- **Round Timer** — 99 seconds, time-up decides by remaining HP

### Class EX Skills (30 EX each)
| Class | Weapon | EX Skill | Effect |
|-------|--------|----------|--------|
| **Striker** | Saber | Laser Wave | Fast piercing projectile (18 dmg) |
| **Titan** | Greatsword | Ground Shockwave | Low ground wave, heavy chip/knockback (22 dmg) |
| **Shadow** | Twin Daggers | Shadow Step | Teleport behind foe + critical backstab (18 dmg) |
| **Mage** | Staff | Triple Arcane Bolt | 3 staggered magic orbs (8 dmg each) |
| **Wrestler** | Gauntlets | Command Grab | Unblockable rush tackle + slam (24 dmg) |
| **Assassin** | Claws | Sonic Claw Dash | Fast dash-through slash + air launch (20 dmg) |

---

## 🤝 Contributing

1. Fork the repo
2. Create feature branch (`git checkout -b feature/awesome`)
3. Commit changes (`git commit -am 'Add awesome feature'`)
4. Push (`git push origin feature/awesome`)
5. Open Pull Request

---

## 📜 License

MIT License — free to use, modify, distribute.

---

## 🙏 Credits

- Fonts: **Orbitron** & **Inter** (Google Fonts)
- Sound: Synthesized SFX & BGM via Web Audio API (no external assets)
- Fighters: Procedurally drawn as vectors at runtime (no image assets)

---

**Play now:** Serve locally (`npx serve .`) → Select Character → Select Stage → FIGHT! 🥊