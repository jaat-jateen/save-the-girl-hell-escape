import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Footprints, Shield, Sparkles, Zap } from "lucide-react";

import { RUNNER_CONFIG } from "@/config";
import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import type { GameProps } from "@/games/types";

type HazardKind = "lava" | "fire" | "spikes" | "blade" | "orb" | "shield";
type Hazard = { id: number; lane: number; meters: number; kind: HazardKind };
type RunnerState = {
  lane: number;
  distance: number;
  hazards: Hazard[];
  souls: number;
  shieldCharges: number;
  move: "run" | "jump" | "slide";
  moveUntil: number;
  dashUntil: number;
};

const initialRunner: RunnerState = {
  lane: 1,
  distance: 0,
  hazards: [],
  souls: 0,
  shieldCharges: 0,
  move: "run",
  moveUntil: 0,
  dashUntil: 0,
};

export default function GameRunner({ onWin, onLose }: GameProps) {
  const stateRef = useRef<RunnerState>(initialRunner);
  const nextHazardId = useRef(0);
  const lastLaneChange = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [runner, setRunner] = useState<RunnerState>(initialRunner);

  const moveLane = useCallback((direction: number) => {
    const now = performance.now();
    if (now - lastLaneChange.current < RUNNER_CONFIG.laneChangeCooldownMs) return;
    lastLaneChange.current = now;
    const current = stateRef.current;
    const lane = Math.max(0, Math.min(RUNNER_CONFIG.laneCount - 1, current.lane + direction));
    if (lane === current.lane) return;
    const next = { ...current, lane };
    stateRef.current = next;
    setRunner(next);
    playSound("step");
  }, []);

  const activateMove = useCallback((move: "jump" | "slide") => {
    const current = stateRef.current;
    const duration = move === "jump" ? RUNNER_CONFIG.jumpDurationMs : RUNNER_CONFIG.slideDurationMs;
    const next = { ...current, move, moveUntil: performance.now() + duration };
    stateRef.current = next;
    setRunner(next);
    playSound("step");
  }, []);

  const dash = useCallback(() => {
    const current = stateRef.current;
    const next = { ...current, dashUntil: performance.now() + RUNNER_CONFIG.dashDurationMs };
    stateRef.current = next;
    setRunner(next);
    playSound("win");
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        moveLane(-1);
      } else if (key === "arrowright" || key === "d") {
        event.preventDefault();
        moveLane(1);
      } else if (key === "arrowup" || key === "w") {
        event.preventDefault();
        activateMove("jump");
      } else if (key === "arrowdown" || key === "s") {
        event.preventDefault();
        activateMove("slide");
      } else if (key === " ") {
        event.preventDefault();
        dash();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activateMove, dash, moveLane]);

  useEffect(() => {
    let finished = false;
    let frames = 0;
    let tickHandle = 0;
    let spawnHandle = 0;
    const stop = () => {
      window.clearInterval(tickHandle);
      window.clearInterval(spawnHandle);
    };

    tickHandle = window.setInterval(() => {
      if (finished) return;
      const current = stateRef.current;
      const now = performance.now();
      const speed = RUNNER_CONFIG.startSpeed +
        Math.floor(current.distance / RUNNER_CONFIG.speedGainEveryMeters) * RUNNER_CONFIG.speedGain;
      const nextDistance = Math.min(
        RUNNER_CONFIG.targetMeters,
        current.distance + speed * (RUNNER_CONFIG.tickMs / 1000),
      );
      const move = now < current.moveUntil ? current.move : "run";
      const dashActive = now < current.dashUntil;
      const movingHazards = current.hazards
        .map((hazard) => ({ ...hazard, meters: hazard.meters - speed * (RUNNER_CONFIG.tickMs / 1000) }));
      const hazards: Hazard[] = [];
      let souls = current.souls;
      let shieldCharges = current.shieldCharges;
      let hit = false;

      movingHazards.forEach((hazard) => {
        if (hazard.lane === current.lane && hazard.meters <= RUNNER_CONFIG.collisionDistance) {
          if (hazard.kind === "orb") {
            souls += 1;
            playSound("win");
            return;
          }
          if (hazard.kind === "shield") {
            shieldCharges = Math.min(RUNNER_CONFIG.shieldBlocks, shieldCharges + 1);
            playSound("win");
            return;
          }
          const avoidedByMove = (hazard.kind === "spikes" && move === "jump") ||
            (hazard.kind === "blade" && move === "slide");
          if (dashActive || avoidedByMove) return;
          if (shieldCharges > 0) {
            shieldCharges -= 1;
            playSound("step");
            return;
          }
          hit = true;
        }
        if (hazard.meters > -RUNNER_CONFIG.collisionDistance) hazards.push(hazard);
      });

      const nextState: RunnerState = {
        ...current,
        distance: nextDistance,
        hazards,
        souls,
        shieldCharges,
        move,
      };
      stateRef.current = nextState;
      if (hit) {
        finished = true;
        stop();
        setRunner(nextState);
        playSound("lose");
        onLose();
        return;
      }
      if (nextDistance >= RUNNER_CONFIG.targetMeters) {
        finished = true;
        stop();
        setRunner(nextState);
        playSound("win");
        onWin();
        return;
      }
      frames += 1;
      if (frames % RUNNER_CONFIG.updateEveryTicks === 0) setRunner(nextState);
    }, RUNNER_CONFIG.tickMs);

    spawnHandle = window.setInterval(() => {
      if (finished) return;
      const current = stateRef.current;
      const roll = Math.random();
      const kind: HazardKind = roll < RUNNER_CONFIG.orbChance
        ? "orb"
          : roll < RUNNER_CONFIG.orbChance + RUNNER_CONFIG.shieldChance
          ? "shield"
            : roll < RUNNER_CONFIG.orbChance + RUNNER_CONFIG.shieldChance + RUNNER_CONFIG.spikeChance
            ? "spikes"
              : roll < RUNNER_CONFIG.orbChance + RUNNER_CONFIG.shieldChance + RUNNER_CONFIG.spikeChance + RUNNER_CONFIG.bladeChance
              ? "blade"
              : Math.random() < RUNNER_CONFIG.fireballChance ? "fire" : "lava";
      const hazard: Hazard = {
        id: nextHazardId.current++,
        lane: Math.floor(Math.random() * RUNNER_CONFIG.laneCount),
        meters: RUNNER_CONFIG.obstacleStartMeters,
        kind,
      };
      const nextState = { ...current, hazards: [...current.hazards, hazard] };
      stateRef.current = nextState;
      setRunner(nextState);
    }, RUNNER_CONFIG.spawnEveryMs);

    return stop;
  }, [onLose, onWin]);

  const percent = Math.min(100, (runner.distance / RUNNER_CONFIG.targetMeters) * 100);
  const dashActive = runner.dashUntil > performance.now();

  return (
    <section className="game-shell runner-game" aria-label="Lava lane runner">
      <div className="game-topline">
        <div>
          <span className="eyebrow">LOCK 01 · THE ASHEN GATE</span>
          <h2 className="game-heading">Run for your life</h2>
        </div>
        <div className="runner-distance" aria-live="polite">
          <strong>{Math.floor(runner.distance)}</strong><span> / {RUNNER_CONFIG.targetMeters} M</span>
        </div>
      </div>
      <div className="runner-progress" role="progressbar" aria-label="Distance to the gate" aria-valuemin={0} aria-valuemax={RUNNER_CONFIG.targetMeters} aria-valuenow={Math.floor(runner.distance)}>
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="runner-status" aria-live="polite">
        <span><Sparkles aria-hidden="true" /> SOULS <strong>{runner.souls}</strong></span>
        <span className={runner.shieldCharges > 0 ? "runner-shield-ready" : ""}><Shield aria-hidden="true" /> SHIELD <strong>{runner.shieldCharges > 0 ? "READY" : "—"}</strong></span>
        <span className={dashActive ? "runner-dash-ready" : ""}><Zap aria-hidden="true" /> {dashActive ? "HELL DASH" : "DASH"}</span>
      </div>

      <div
        className="runner-stage"
        aria-label="Three running lanes"
        onTouchStart={(event) => {
          const touch = event.changedTouches[0];
          touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const touch = event.changedTouches[0];
          touchStart.current = null;
          if (!start || !touch) return;
          const deltaX = touch.clientX - start.x;
          const deltaY = touch.clientY - start.y;
          if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) <= 28) return;
          if (Math.abs(deltaX) > Math.abs(deltaY)) moveLane(deltaX < 0 ? -1 : 1);
          else activateMove(deltaY < 0 ? "jump" : "slide");
        }}
      >
        {Array.from({ length: RUNNER_CONFIG.laneCount }, (_, lane) => {
          const warned = runner.hazards.some((hazard) => hazard.lane === lane && hazard.kind !== "orb" && hazard.kind !== "shield" && hazard.meters <= RUNNER_CONFIG.hazardWarningMeters);
          return <div key={lane} className={`runner-lane${warned ? " runner-lane-warning" : ""}`} />;
        })}
        <div className="runner-demon" aria-hidden="true">🐉</div>
        {runner.hazards.map((hazard) => {
          const top = Math.min(86, Math.max(14, 14 + ((RUNNER_CONFIG.obstacleStartMeters - hazard.meters) / RUNNER_CONFIG.obstacleStartMeters) * 70));
          const icon = hazard.kind === "fire" ? "🔥"
            : hazard.kind === "lava" ? "🌋"
              : hazard.kind === "spikes" ? "🔺"
                : hazard.kind === "blade" ? "🪓"
                  : hazard.kind === "orb" ? "🔮" : "🛡️";
          return (
            <div
              key={hazard.id}
              className={`runner-hazard runner-hazard-${hazard.kind}`}
              style={{ left: `${(hazard.lane + 0.5) * 33.333}%`, top: `${top}%` }}
              aria-hidden="true"
            >
              {icon}
            </div>
          );
        })}
        <div className={`runner-player runner-player-${runner.move}${dashActive ? " runner-player-dashing" : ""}`} style={{ left: `${(runner.lane + 0.5) * 33.333}%` }} aria-label={`Runner in lane ${runner.lane + 1}`}>
          <Footprints aria-hidden="true" />
          <span>{runner.move === "jump" ? "JUMP" : runner.move === "slide" ? "SLIDE" : "YOU"}</span>
        </div>
      </div>

      <div className="runner-lane-controls" aria-label="Change lanes">
        <Button variant="outline" className="touch-control" aria-label="Move left" onClick={() => moveLane(-1)}><ArrowLeft /></Button>
        <p><span>← →</span> dodge · swipe up to jump</p>
        <Button variant="outline" className="touch-control" aria-label="Move right" onClick={() => moveLane(1)}><ArrowRight /></Button>
      </div>
      <div className="runner-action-controls" aria-label="Runner actions">
        <Button variant="outline" className="runner-action-button" onClick={() => activateMove("jump")}><ArrowUp aria-hidden="true" /> Jump</Button>
        <Button variant="outline" className="runner-action-button" onClick={() => activateMove("slide")}><ArrowDown aria-hidden="true" /> Slide</Button>
        <Button className="runner-action-button runner-dash-button" onClick={dash}><Zap aria-hidden="true" /> Dash</Button>
      </div>
    </section>
  );
}