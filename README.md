# Save the Girl: Hell Escape

Build a mobile-friendly web game app called "Save the Girl" using React + TypeScript + Tailwind. No backend. All progress saved in localStorage ($0 cost). Dark hell theme: black/deep-red background, lava-orange glow, floating embers, bold fonts. Pure WebAudio for all sounds and retro sound effects (no external audio files).

Title screen:
- "Save the Girl" with subtitle / badge "Hell Escape Edition".
- Start button and Continue button (if saved progress exists in localStorage).
- Short intro: the villain locked the girl in a cage with 4 locks. Beat each game to break a lock.

Hub screen:
- Girl trapped in a cage (emoji/CSS) with 4 locks in a row. Locked = glowing red, broken = green.
- Strict sequential order: Lock 1 -> Lock 2 -> Lock 3 -> Lock 4.

Game 1 (Lock 1 - Hell Maze):
- 11x13 torchlight maze with 8 path cuts and numbered checkpoints (1 to 8) on the way to the exit.
- Controls: touch D-pad, swipe, adjacent-tile tap for mobile, and arrow keys/WASD for desktop.
- Traps on wrong cuts deduct 1 heart (3 hearts total) and respawn at the latest unlocked checkpoint; 75s timer.

Game 2 (Lock 2 - Memory Flip Cards):
- 24 cards grid with 3 progressive stages:
  - Stage 1: match pairs (2 of a kind)
  - Stage 2: match triplets (3 of a kind)
  - Stage 3: match quads (4 of a kind)
- Front of cards: displays both icon/emoji AND bold label (🔥 HELLFIRE, 💀 DEMON SKULL, 🗝️ SKELETON KEY, ⛓️ IRON CHAINS, 🗡️ CURSED DAGGER, 😈 HORNED BEAST, 🩸 BLOOD DROP, 🕯️ RITUAL CANDLE, 🐍 HELL SERPENT, 🦇 CAVE BAT, 👁️ EVIL EYE, 💔 BROKEN HEART).
- Back of all cards: bold glowing fiery text "HELL ESCAPE".

Game 3 (Lock 3 - Riddle Game):
- Pool of 24 witty, hell-themed riddles in Hindi/Hinglish.
- Exactly 3 riddles per attempt, guaranteed strictly unique (no repeating questions in the round).
- 4 multiple-choice options per question with answer explanations and retry on wrong answers.

Game 4 (Lock 4 - Boss Fight):
- Phase 1: 30 falling elemental stones (Fireball, Ice, Wind) across 3 lanes.
- Phase 2: Elemental boss battle (`100` HP, `20` damage per hit, `3` hero hearts, shield/teleport postures, and fireball dodging).

Bullet Moment (after each mini-game win):
- 1 gun, exactly 1 bullet. Moving crosshair over the lock. Heartbeat WebAudio sound and slow-mo.
- Tap/click or Space to shoot. If timed right, lock breaks with animation and WebAudio blast.
- After breaking, girl says dialogue:
  - Lock 1: "Shabaash! Bas teen aur!"
  - Lock 2: "Tum kar sakte ho, aage badho!"
  - Lock 3: "Bas ek aur, main intezaar kar rahi hoon!"
  - Lock 4: leads to final scene.
- If miss: villain taunt "Ghee Khatam!" (behavior controlled by `BULLET_MISS_MODE` in `src/config.ts`).

Ending Scene:
- Cage opens, girl is free, celebration confetti, bold text "Tumne bacha liya!", and Play Again button.

All tunable values in `src/config.ts`. Clean architecture, mobile-first touch UI.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
