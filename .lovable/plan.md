# Save the Girl

Build the requested mobile-first, single-page game with a bold charcoal-and-lava visual style, responsive controls, and no backend.

## Player experience
- Replace the blank home page with a title screen, ordered four-lock hub, playable game screens, one-bullet lock challenges, game-over retry, and a celebratory ending.
- Save broken locks locally and offer Continue when saved progress is available.
- Implement the runner, staged card matching, unique Hinglish riddle rounds, and an isolated boss placeholder.
- Add keyboard/touch play and synthesized WebAudio effects; keep all tuning values in `src/config.ts`.

## Technical details
- Keep route-level flow/progression in the home route; isolate each game in `src/games/` with `onWin`/`onLose` callbacks.
- Keep deterministic game rules and configuration testable, use semantic design tokens and Tailwind, and avoid external media or services.
- Add route-specific metadata and tests for the requested progression and game rules; update root `AGENTS.md` with the structural decision.