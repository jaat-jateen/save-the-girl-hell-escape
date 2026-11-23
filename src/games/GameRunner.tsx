import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Flame, Footprints } from "lucide-react";

import { RUNNER_CONFIG } from "@/config";
import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import type { GameProps } from "@/games/types";

type Hazard = { id: number; lane: number; meters: number; kind: "lava" | "fire" };
type RunnerState = { lane: number; distance: number; hazards: Hazard[] };

export default function GameRunner({ onWin, onLose }: GameProps) {
  const stateRef = useRef<RunnerState>({ lane: 1, distance: 0, hazards: [] });
  const nextHazardId = useRef(0);
  const lastLaneChange = useRef(0);
  const touchStart = useRef<number | null>(null);
  const [runner, setRunner] = useState<RunnerState>({ lane: 1, distance: 0, hazards: [] });

  const moveLane = useCallback((direction: number) => {
    const now = performance.now();
    if (now - lastLaneChange.current < RUNNER_CONFIG.laneChangeCooldownMs) return;
    lastLaneChange.current = now;
    const lane = Math.max(0, Math.min(2, stateRef.current.lane + direction));
    if (lane === stateRef.current.lane) return;
    stateRef.current.lane = lane;
    setRunner((current) => ({ ...current, lane }));
    playSound("step");
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        moveLane(-1);
      }
      if (key === "arrowright" || key === "d") {
        event.preventDefault();
        moveLane(1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [moveLane]);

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
      const speed = RUNNER_CONFIG.startSpeed +
        Math.floor(current.distance / RUNNER_CONFIG.speedGainEveryMeters) * RUNNER_CONFIG.speedGain;
      const nextDistance = Math.min(
        RUNNER_CONFIG.targetMeters,
        current.distance + speed * (RUNNER_CONFIG.tickMs / 1000),
      );
      const hazards = current.hazards
        .map((hazard) => ({ ...hazard, meters: hazard.meters - speed * (RUNNER_CONFIG.tickMs / 1000) }))
        .filter((hazard) => hazard.meters > -RUNNER_CONFIG.collisionDistance);
      const nextState = { ...current, distance: nextDistance, hazards };
      stateRef.current = nextState;
      const hit = hazards.some(
        (hazard) => hazard.lane === current.lane && hazard.meters <= RUNNER_CONFIG.collisionDistance,
      );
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
      if (frames % 2 === 0) setRunner(nextState);
    }, RUNNER_CONFIG.tickMs);

    spawnHandle = window.setInterval(() => {
      if (finished) return;
      const current = stateRef.current;
      const lane = Math.floor(Math.random() * 3);
      const kind = Math.random() < RUNNER_CONFIG.fireballChance ? "fire" : "lava";
      const hazard: Hazard = {
        id: nextHazardId.current++,
        lane,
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

  return (
    <section className="game-shell" aria-label="Lava lane runner">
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

      <div
        className="runner-stage"
        aria-label="Three running lanes"
        onTouchStart={(event) => { touchStart.current = event.changedTouches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const end = event.changedTouches[0]?.clientX;
          touchStart.current = null;
          if (start !== null && end !== undefined && Math.abs(end - start) > 28) moveLane(end < start ? 1 : -1);
        }}
      >
        {[0, 1, 2].map((lane) => {
          const warned = runner.hazards.some((hazard) => hazard.kind === "fire" && hazard.lane === lane && hazard.meters <= 30);
          return <div key={lane} className={`runner-lane${warned ? " runner-lane-warning" : ""}`} />;
        })}
        <div className="runner-demon" aria-hidden="true">🐉</div>
        {runner.hazards.map((hazard) => {
          const top = Math.min(86, Math.max(14, 14 + ((RUNNER_CONFIG.obstacleStartMeters - hazard.meters) / RUNNER_CONFIG.obstacleStartMeters) * 70));
          return (
            <div
              key={hazard.id}
              className={`runner-hazard runner-hazard-${hazard.kind}`}
              style={{ left: `${(hazard.lane + 0.5) * 33.333}%`, top: `${top}%` }}
              aria-hidden="true"
            >
              {hazard.kind === "fire" ? <Flame /> : "🌋"}
            </div>
          );
        })}
        <div className="runner-player" style={{ left: `${(runner.lane + 0.5) * 33.333}%` }} aria-label={`Runner in lane ${runner.lane + 1}`}>
          <Footprints aria-hidden="true" />
          <span>YOU</span>
        </div>
      </div>

      <div className="runner-controls" aria-label="Change lanes">
        <Button variant="outline" className="touch-control" aria-label="Move left" onClick={() => moveLane(-1)}><ArrowLeft /></Button>
        <p><span>← →</span> or swipe to dodge</p>
        <Button variant="outline" className="touch-control" aria-label="Move right" onClick={() => moveLane(1)}><ArrowRight /></Button>
      </div>
    </section>
  );
}