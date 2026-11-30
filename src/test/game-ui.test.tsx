import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BOSS_CONFIG, BULLET_CONFIG, GAME_TAUNT, RIDDLE_CONFIG, RIDDLES } from "@/config";
import BulletMoment from "@/games/BulletMoment";
import GameBoss from "@/games/GameBoss";
import GameMaze from "@/games/GameMaze";
import GameRiddle from "@/games/GameRiddle";

describe("Game UI and animations", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders the Demon Lord fight with rules, hero attack popups, dodge, and win flow", () => {
    vi.useFakeTimers();
    // Keep boss posture at "open" during random posture ticks so 5 strikes defeat it deterministically.
    vi.spyOn(Math, "random").mockReturnValue(0.95);
    const onWin = vi.fn();
    const onLose = vi.fn();

    render(<GameBoss initialPhase="fight" onWin={onWin} onLose={onLose} />);

    expect(screen.getByText("FIGHT RULES")).toBeInTheDocument();
    expect(screen.getByText("DEMON LORD")).toBeInTheDocument();
    expect(screen.getByText("HERO")).toBeInTheDocument();

    const fireBtn = screen.getByRole("button", { name: /Fireball burn/i });
    fireEvent.click(fireBtn);

    expect(screen.getByText("-20 HP", { selector: ".boss-popup" })).toBeInTheDocument();
    expect(screen.getByText("80 / 100")).toBeInTheDocument();

    // Advance into an incoming fireball and dodge it with Space.
    act(() => {
      vi.advanceTimersByTime(BOSS_CONFIG.attackEveryMs + 10);
    });
    expect(screen.getByRole("button", { name: /DODGE FIREBALL/i })).toBeEnabled();

    fireEvent.keyDown(window, { code: "Space" });
    expect(screen.getByText("DODGED!", { selector: ".boss-popup" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(BOSS_CONFIG.projectileWarningMs);
    });
    expect(screen.getByLabelText("3 hero hearts remaining")).toBeInTheDocument();

    // Land the remaining 4 Fireball hits to defeat the boss.
    for (let hit = 0; hit < 4; hit += 1) {
      fireEvent.click(fireBtn);
    }
    expect(screen.getByText("0 / 100")).toBeInTheDocument();
    expect(screen.getByText("DEFEATED")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(BOSS_CONFIG.winPauseMs);
    });
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(onLose).not.toHaveBeenCalled();
  });

  it("triggers hero hurt animation and calls onLose when 3 fireballs land", () => {
    vi.useFakeTimers();
    const onWin = vi.fn();
    const onLose = vi.fn();

    render(<GameBoss initialPhase="fight" onWin={onWin} onLose={onLose} />);

    for (let strike = 0; strike < BOSS_CONFIG.lives; strike += 1) {
      act(() => {
        vi.advanceTimersByTime(BOSS_CONFIG.attackEveryMs);
      });
      act(() => {
        vi.advanceTimersByTime(BOSS_CONFIG.projectileWarningMs);
      });
    }

    expect(screen.getByLabelText("0 hero hearts remaining")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(BOSS_CONFIG.failPauseMs);
    });
    expect(onLose).toHaveBeenCalledTimes(1);
    expect(onWin).not.toHaveBeenCalled();
  });

  it("moves through maze checkpoints and respawns at the last checkpoint on trap", () => {
    vi.useFakeTimers();
    const onWin = vi.fn();
    const onLose = vi.fn();

    render(<GameMaze onWin={onWin} onLose={onLose} />);

    const rightBtn = screen.getByRole("button", { name: "Move right" });
    fireEvent.click(rightBtn);
    fireEvent.click(rightBtn);

    expect(screen.getByText(/Checkpoint 1 \/ 8 saved/i)).toBeInTheDocument();

    // Two more steps right hit the first wrong-cut trap (row 9, col 5) and respawn at Checkpoint 1.
    fireEvent.click(rightBtn);
    fireEvent.click(rightBtn);

    expect(screen.getByText(/Checkpoint 1 par wapas aaye/i)).toBeInTheDocument();
    expect(screen.getByLabelText("2 hearts remaining")).toBeInTheDocument();
    expect(onLose).not.toHaveBeenCalled();
  });

  it("shows the updated taunt when a bullet shot misses", () => {
    vi.useFakeTimers();
    const onHit = vi.fn();
    const onMiss = vi.fn();

    render(<BulletMoment lockIndex={0} onHit={onHit} onMiss={onMiss} />);

    // Fire immediately near the left edge (position 8% vs target 50%).
    fireEvent.click(screen.getByRole("button", { name: /Fire one round/i }));
    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.getByText(GAME_TAUNT)).toBeInTheDocument();
    expect(onHit).not.toHaveBeenCalled();
  });

  it("plays the lock-shattering animation on a direct hit and calls onHit", () => {
    vi.useFakeTimers();
    const onHit = vi.fn();
    const onMiss = vi.fn();

    const { container } = render(<BulletMoment lockIndex={0} onHit={onHit} onMiss={onMiss} />);

    // Crosshair starts at 8% and advances 0.24% per 16ms tick on Lock 1, reaching 50% after 2800ms.
    act(() => {
      vi.advanceTimersByTime(2800);
    });

    fireEvent.click(screen.getByRole("button", { name: /Fire one round/i }));
    expect(container.querySelector(".bullet-slug")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(BULLET_CONFIG.shotResultDelayMs);
    });

    expect(screen.getByText("LOCK SHATTERED")).toBeInTheDocument();
    expect(container.querySelector(".lock-shatter-scene")).toBeInTheDocument();
    expect(container.querySelectorAll(".lock-shard")).toHaveLength(6);
    expect(onHit).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(BULLET_CONFIG.winPauseMs);
    });
    expect(onHit).toHaveBeenCalledTimes(1);
    expect(onMiss).not.toHaveBeenCalled();
  });

  it("collects falling stones in Boss Phase 1 when the hero stands in the matching lane", () => {
    vi.useFakeTimers();
    const onWin = vi.fn();
    const onLose = vi.fn();

    render(<GameBoss initialPhase="runup" onWin={onWin} onLose={onLose} />);

    // First planned stone always starts in lane 1 (center, where hero starts).
    // Advance enough ticks for the stone to fall from stoneStartY (6) into catchMinY (72).
    for (let step = 0; step < 50; step += 1) {
      act(() => {
        vi.advanceTimersByTime(BOSS_CONFIG.runupTickMs);
      });
    }

    expect(screen.getByText(/stone utha liya!/i)).toBeInTheDocument();
  });

  it("shows the riddle answer for 5 seconds on a wrong choice and then calls onLose", () => {
    vi.useFakeTimers();
    const onWin = vi.fn();
    const onLose = vi.fn();

    render(<GameRiddle onWin={onWin} onLose={onLose} />);

    const questionEl = screen.getByText((_, node) => node?.className === "riddle-question");
    const currentRiddle = RIDDLES.find((riddle) => riddle.question === questionEl.textContent);
    expect(currentRiddle).toBeDefined();

    const wrongIndex = currentRiddle!.choices.findIndex((_, index) => index !== currentRiddle!.answer);
    const wrongChoice = currentRiddle!.choices[wrongIndex]!;
    const correctChoice = currentRiddle!.choices[currentRiddle!.answer]!;

    fireEvent.click(screen.getByRole("button", { name: new RegExp(wrongChoice) }));

    expect(screen.getByText("Yeh jawab nahi — sahi jawab:")).toBeInTheDocument();
    expect(screen.getByText(correctChoice, { selector: ".riddle-answer" })).toBeInTheDocument();
    expect(screen.getByText(currentRiddle!.explanation)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Dobara try karo/i })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(RIDDLE_CONFIG.wrongAnswerPauseMs - 1);
    });
    expect(onLose).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(RIDDLE_CONFIG.wrongAnswerPauseMs).toBe(5000);
    expect(onLose).toHaveBeenCalledTimes(1);
    expect(onWin).not.toHaveBeenCalled();
  });

  it("fires immediately on pointerDown on the bullet stage without double-triggering on click", () => {
    vi.useFakeTimers();
    const onHit = vi.fn();
    const onMiss = vi.fn();

    const { container } = render(<BulletMoment lockIndex={0} onHit={onHit} onMiss={onMiss} />);

    act(() => {
      vi.advanceTimersByTime(2800);
    });

    const stage = container.querySelector(".bullet-stage")!;
    fireEvent.pointerDown(stage, { button: 0, pointerType: "touch" });
    fireEvent.click(stage);

    expect(screen.getByText("ROUND SPENT")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(BULLET_CONFIG.shotResultDelayMs);
    });
    expect(screen.getByText("LOCK SHATTERED")).toBeInTheDocument();
  });

  it("moves immediately on pointerDown D-pad tap and touchMove swipe in GameMaze", () => {
    const onWin = vi.fn();
    const onLose = vi.fn();

    const { container } = render(<GameMaze onWin={onWin} onLose={onLose} />);

    // Tap "Move right" via pointerDown + click -> should move only once (not twice) onto row 9, col 2.
    const rightBtn = screen.getByRole("button", { name: "Move right" });
    fireEvent.pointerDown(rightBtn, { button: 0, pointerType: "touch" });
    fireEvent.click(rightBtn);
    expect(screen.queryByText(/Checkpoint 1 \/ 8 saved/i)).not.toBeInTheDocument();

    // Immediate swipe right via touchMove (without waiting for touchEnd) moves onto Checkpoint 1 (row 9, col 3).
    const board = container.querySelector(".maze-board")!;
    fireEvent.touchStart(board, { changedTouches: [{ clientX: 50, clientY: 50 }] });
    fireEvent.touchMove(board, { changedTouches: [{ clientX: 80, clientY: 50 }] });

    expect(screen.getByText(/Checkpoint 1 \/ 8 saved/i)).toBeInTheDocument();
  });
});
