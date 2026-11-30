import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flag, Heart, Timer } from "lucide-react";

import { MAZE_CONFIG } from "@/config";
import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import { canStepMaze, parseMazeLayout, type MazePoint } from "@/games/gameLogic";
import type { GameProps } from "@/games/types";
import { useInstantPress } from "@/games/useInstantPress";

function getVisibleKeys(center: MazePoint, rows: number, cols: number, radius: number): string[] {
  const keys: string[] = [];
  for (let row = Math.max(0, center.row - radius); row <= Math.min(rows - 1, center.row + radius); row += 1) {
    for (let col = Math.max(0, center.col - radius); col <= Math.min(cols - 1, center.col + radius); col += 1) {
      keys.push(`${row},${col}`);
    }
  }
  return keys;
}

export default function GameMaze({ onWin, onLose }: GameProps) {
  const maze = useMemo(() => parseMazeLayout(MAZE_CONFIG.layout), []);
  const [player, setPlayer] = useState<MazePoint>(maze.start);
  const playerRef = useRef<MazePoint>(maze.start);
  const [checkpoint, setCheckpoint] = useState(0);
  const checkpointRef = useRef(0);
  const respawnRef = useRef<MazePoint>(maze.start);
  const [hearts, setHearts] = useState<number>(MAZE_CONFIG.lives);
  const heartsRef = useRef<number>(MAZE_CONFIG.lives);
  const [timeLeft, setTimeLeft] = useState<number>(MAZE_CONFIG.timeLimitSec);
  const [seen, setSeen] = useState<Set<string>>(
    () => new Set(getVisibleKeys(maze.start, maze.rows, maze.cols, MAZE_CONFIG.visibilityRadius)),
  );
  const [message, setMessage] = useState("8 cuts aur checkpoints paar karke Exit gate tak pahuncho!");
  const [won, setWon] = useState(false);
  const finishedRef = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  const endTimeoutRef = useRef<number | undefined>(undefined);
  const bindPress = useInstantPress();

  useEffect(() => () => {
    if (endTimeoutRef.current !== undefined) window.clearTimeout(endTimeoutRef.current);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (finishedRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishedRef.current = true;
          setMessage("Waqt khatam ho gaya!");
          playSound("lose");
          endTimeoutRef.current = window.setTimeout(onLose, MAZE_CONFIG.failPauseMs);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onLose]);

  const revealAround = useCallback(
    (point: MazePoint) => {
      const newlyVisible = getVisibleKeys(point, maze.rows, maze.cols, MAZE_CONFIG.visibilityRadius);
      setSeen((prev) => {
        const next = new Set(prev);
        for (const key of newlyVisible) next.add(key);
        return next;
      });
    },
    [maze.cols, maze.rows],
  );

  const stepTo = useCallback(
    (dr: number, dc: number) => {
      if (finishedRef.current) return;
      const nextRow = playerRef.current.row + dr;
      const nextCol = playerRef.current.col + dc;
      if (!canStepMaze(maze, nextRow, nextCol)) return;

      const cell = maze.grid[nextRow]?.[nextCol];
      if (!cell) return;
      const nextPoint: MazePoint = { row: nextRow, col: nextCol };
      revealAround(nextPoint);

      if (cell.kind === "trap") {
        const remainingHearts = Math.max(0, heartsRef.current - 1);
        heartsRef.current = remainingHearts;
        setHearts(remainingHearts);
        playSound("lose");
        if (remainingHearts === 0) {
          finishedRef.current = true;
          playerRef.current = nextPoint;
          setPlayer(nextPoint);
          setMessage("Sabhi jaan khatam! Rasta phir se try karo.");
          endTimeoutRef.current = window.setTimeout(onLose, MAZE_CONFIG.failPauseMs);
          return;
        }
        const respawn = respawnRef.current;
        playerRef.current = respawn;
        setPlayer(respawn);
        revealAround(respawn);
        setMessage(
          checkpointRef.current > 0
            ? `Galat cut! Checkpoint ${checkpointRef.current} par wapas aaye.`
            : "Galat cut! Start par wapas aaye.",
        );
        return;
      }

      playerRef.current = nextPoint;
      setPlayer(nextPoint);

      if (cell.kind === "checkpoint" && cell.checkpointNumber && cell.checkpointNumber > checkpointRef.current) {
        checkpointRef.current = cell.checkpointNumber;
        respawnRef.current = nextPoint;
        setCheckpoint(cell.checkpointNumber);
        setMessage(`🚩 Checkpoint ${cell.checkpointNumber} / ${MAZE_CONFIG.totalCuts} saved!`);
        playSound("flip");
        return;
      }

      if (cell.kind === "exit") {
        finishedRef.current = true;
        setWon(true);
        setMessage("Sabhi cuts paar! Exit gate khul gaya!");
        playSound("win");
        endTimeoutRef.current = window.setTimeout(onWin, MAZE_CONFIG.winPauseMs);
        return;
      }

      playSound("step");
    },
    [maze, onLose, onWin, revealAround],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "arrowup" || key === "w") {
        event.preventDefault();
        stepTo(-1, 0);
      } else if (key === "arrowdown" || key === "s") {
        event.preventDefault();
        stepTo(1, 0);
      } else if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        stepTo(0, -1);
      } else if (key === "arrowright" || key === "d") {
        event.preventDefault();
        stepTo(0, 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [stepTo]);

  const progressPercent = Math.min(100, (checkpoint / MAZE_CONFIG.totalCuts) * 100);

  return (
    <section className="game-shell maze-game" aria-label="Hell maze escape">
      <div className="game-topline">
        <div>
          <span className="eyebrow">LOCK 01 · THE ASHEN MAZE</span>
          <h2 className="game-heading">Cross the 8 cuts</h2>
        </div>
        <span className={`stage-badge maze-timer${timeLeft <= 15 ? " maze-timer-low" : ""}`} aria-live="polite">
          <Timer aria-hidden="true" /> {timeLeft}s
        </span>
      </div>

      <div
        className="maze-progress"
        role="progressbar"
        aria-label="Checkpoints cleared"
        aria-valuemin={0}
        aria-valuemax={MAZE_CONFIG.totalCuts}
        aria-valuenow={checkpoint}
      >
        <span style={{ width: `${progressPercent}%` }} />
      </div>

      <div className="maze-status" aria-live="polite">
        <span className="maze-cp-count">
          <Flag aria-hidden="true" /> CHECKPOINT <strong>{checkpoint} / {MAZE_CONFIG.totalCuts}</strong>
        </span>
        <span className="maze-hearts" aria-label={`${hearts} hearts remaining`}>
          {Array.from({ length: MAZE_CONFIG.lives }, (_, index) => (
            <Heart key={index} aria-hidden="true" className={index < hearts ? "boss-heart-on" : "boss-heart-off"} />
          ))}
        </span>
      </div>

      <div
        className="maze-board"
        style={{ gridTemplateColumns: `repeat(${maze.cols}, minmax(0, 1fr))` }}
        aria-label="Maze grid"
        onTouchStart={(event) => {
          swipedRef.current = false;
          const touch = event.changedTouches[0];
          touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchMove={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          if (!start || !touch) return;
          const deltaX = touch.clientX - start.x;
          const deltaY = touch.clientY - start.y;
          if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 18) return;
          swipedRef.current = true;
          touchStart.current = { x: touch.clientX, y: touch.clientY };
          if (Math.abs(deltaX) > Math.abs(deltaY)) stepTo(0, deltaX < 0 ? -1 : 1);
          else stepTo(deltaY < 0 ? -1 : 1, 0);
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (swipedRef.current || !start || !touch) return;
          const deltaX = touch.clientX - start.x;
          const deltaY = touch.clientY - start.y;
          if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 18) return;
          swipedRef.current = true;
          if (Math.abs(deltaX) > Math.abs(deltaY)) stepTo(0, deltaX < 0 ? -1 : 1);
          else stepTo(deltaY < 0 ? -1 : 1, 0);
        }}
      >
        {maze.grid.flatMap((rowCells, row) =>
          rowCells.map((cell, col) => {
            const key = `${row},${col}`;
            const isPlayer = player.row === row && player.col === col;
            const isLit =
              Math.max(Math.abs(row - player.row), Math.abs(col - player.col)) <= MAZE_CONFIG.visibilityRadius;
            const isSeen = seen.has(key);
            const isExitHint = cell.kind === "exit";
            const isAdjacent = Math.abs(row - player.row) + Math.abs(col - player.col) === 1;
            const isClaimedCp =
              cell.kind === "checkpoint" && cell.checkpointNumber !== undefined && cell.checkpointNumber <= checkpoint;

            let glyph = "";
            if (isPlayer) glyph = won ? "🎉" : "🏃";
            else if (isLit || isSeen || isExitHint) {
              if (cell.kind === "exit") glyph = "🔓";
              else if (cell.kind === "trap") glyph = "🌋";
              else if (cell.kind === "checkpoint") glyph = isClaimedCp ? "✓" : String(cell.checkpointNumber ?? "");
              else if (cell.kind === "start") glyph = "🚪";
            }

            const visibilityClass = isLit
              ? " maze-cell-lit"
              : isSeen
                ? " maze-cell-seen"
                : isExitHint
                  ? " maze-cell-exit-hint"
                  : " maze-cell-fog";

            return (
              <button
                key={key}
                type="button"
                tabIndex={isAdjacent && cell.kind !== "wall" ? 0 : -1}
                aria-label={
                  isPlayer
                    ? "Player position"
                    : cell.kind === "exit"
                      ? "Exit gate"
                      : cell.kind === "checkpoint"
                        ? `Checkpoint ${cell.checkpointNumber}`
                        : `Maze tile ${row + 1}-${col + 1}`
                }
                disabled={!isAdjacent || cell.kind === "wall" || won}
                onClick={() => {
                  if (swipedRef.current) {
                    swipedRef.current = false;
                    return;
                  }
                  if (isAdjacent) stepTo(row - player.row, col - player.col);
                }}
                className={`maze-cell maze-cell-${cell.kind}${visibilityClass}${isPlayer ? " maze-cell-player" : ""}${isClaimedCp ? " maze-cell-cp-done" : ""}${isAdjacent && cell.kind !== "wall" ? " maze-cell-step" : ""}`}
              >
                {glyph}
              </button>
            );
          }),
        )}
      </div>

      <p className="maze-message" role="status">{message}</p>

      <div className="maze-dpad" aria-label="Maze direction controls">
        <Button variant="outline" className="maze-dpad-up" aria-label="Move up" {...bindPress(() => stepTo(-1, 0), won)}>
          <ArrowUp />
        </Button>
        <Button variant="outline" className="maze-dpad-left" aria-label="Move left" {...bindPress(() => stepTo(0, -1), won)}>
          <ArrowLeft />
        </Button>
        <Button variant="outline" className="maze-dpad-down" aria-label="Move down" {...bindPress(() => stepTo(1, 0), won)}>
          <ArrowDown />
        </Button>
        <Button variant="outline" className="maze-dpad-right" aria-label="Move right" {...bindPress(() => stepTo(0, 1), won)}>
          <ArrowRight />
        </Button>
      </div>
      <p className="maze-hint">Swipe, arrow keys / WASD, ya saamne ke tile par tap karo</p>
    </section>
  );
}
