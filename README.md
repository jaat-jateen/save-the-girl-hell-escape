# Save the Girl: Hell Escape

Build a mobile-friendly web game app called "Save the Girl" using React + TypeScript + Tailwind. No backend. All progress saved in localStorage ($0 cost). Dark hell theme: black/deep-red background, lava-orange glow, floating embers, bold fonts. Pure WebAudio for all sounds and retro sound effects (no external audio files).

Title screen:
- "Save the Girl" with subtitle / badge "A Jateen Hell Production".
- Start button and Continue button (if saved progress exists in localStorage).
- Short intro: the villain locked the girl in a cage with 4 locks. Beat each game to break a lock.

Hub screen:
- Girl trapped in a cage (emoji/CSS) with 4 locks in a row. Locked = glowing red, broken = green.
- Strict sequential order: Lock 1 -> Lock 2 -> Lock 3 -> Lock 4.

Game 1 (Lock 1 - Runner):
- 3-lane vertical runner (Temple Run style).
- Controls: touch left/right lane buttons or swipe for mobile, arrow keys/A-D for desktop.
- Obstacles: lava puddles on lanes, and top wizard/dragon shooting vertical fireballs down lanes (with flashing lane warning before strike).
- Target distance: 1000 meters to win, with gradual speed increase.

Game 2 (Lock 2 - Memory Flip Cards):
- 24 cards grid with 3 progressive stages:
  - Stage 1: match pairs (2 of a kind)
  - Stage 2: match triplets (3 of a kind)
  - Stage 3: match quads (4 of a kind)
- Front of cards: displays both icon/emoji AND bold label (🔥 HELLFIRE, 💀 DEMON SKULL, 🗝️ SKELETON KEY, ⛓️ IRON CHAINS, 🗡️ CURSED DAGGER, 😈 HORNED BEAST, 🩸 BLOOD DROP, 🕯️ RITUAL CANDLE, 🐍 HELL SERPENT, 🦇 CAVE BAT, 👁️ EVIL EYE, 💔 BROKEN HEART).
- Back of all cards: bold glowing fiery text "JATEEN HELL".

Game 3 (Lock 3 - Riddle Game):
- Pool of 20+ witty, hell-themed riddles in Hindi/Hinglish.
- Exactly 3 riddles per attempt, guaranteed strictly unique (no repeating questions in the round).
- 4 multiple-choice options per question.
- Wrong answer triggers villain taunt "ghee kkhatam ho gya kyya?" with retry.

Game 4 (Lock 4 - Boss Fight):
- Modular placeholder component in `src/games/GameBoss.tsx` with props `{ onWin: () => void; onLose: () => void }` and "Simulate Win" / "Simulate Lose" buttons, cleanly isolated so custom boss fight mechanics can be added later.

Bullet Moment (after each mini-game win):
- 1 gun, exactly 1 bullet. Moving crosshair over the lock. Heartbeat WebAudio sound and slow-mo.
- Tap/click or Space to shoot. If timed right, lock breaks with animation and WebAudio blast.
- After breaking, girl says dialogue:
  - Lock 1: "Shabaash! Bas teen aur!"
  - Lock 2: "Tum kar sakte ho, aage badho!"
  - Lock 3: "Bas ek aur, main intezaar kar rahi hoon!"
  - Lock 4: leads to final scene.
- If miss: villain taunt "ghee kkhatam ho gya kyya?" (behavior controlled by `BULLET_MISS_MODE` in `src/config.ts`).

Ending Scene:
- Cage opens, girl is free, celebration confetti, bold text "Tumne bacha liya!", and Play Again button.

All tunable values in `src/config.ts`. Clean architecture, mobile-first touch UI.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6af69d94-099c-4e94-baeb-f1214e525dda).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
