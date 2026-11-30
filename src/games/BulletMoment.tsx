import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, LockKeyhole } from "lucide-react";

import { BULLET_CONFIG, BULLET_MISS_MODE, GAME_TAUNT } from "@/config";
import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import { didBulletHit } from "@/games/gameLogic";
import type { LockIndex } from "@/games/gameLogic";
import { useInstantPress } from "@/games/useInstantPress";

type BulletMomentProps = {
  lockIndex: LockIndex;
  onHit: () => void;
  onMiss: () => void;
};

const SHARD_ANGLES = [
  { x: "-46px", y: "-36px", r: "-55deg" },
  { x: "48px", y: "-34px", r: "65deg" },
  { x: "-58px", y: "10px", r: "-110deg" },
  { x: "56px", y: "12px", r: "105deg" },
  { x: "-34px", y: "44px", r: "-140deg" },
  { x: "36px", y: "42px", r: "145deg" },
] as const;

function ShatteredLockArt() {
  return (
    <div className="lock-shatter-scene" aria-hidden="true">
      <span className="bullet-shockwave" />
      <span className="bullet-impact-flash" />
      <svg className="lock-shackle-pop" viewBox="0 0 48 32">
        <path d="M12 30 V16 A12 12 0 0 1 36 16 V24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <svg className="lock-half lock-half-left" viewBox="0 0 28 32">
        <path d="M4 4 H22 L17 14 L23 22 L18 30 H4 A4 4 0 0 1 0 26 V8 A4 4 0 0 1 4 4 Z" fill="currentColor" />
        <circle cx="15" cy="14" r="3" fill="#120607" />
      </svg>
      <svg className="lock-half lock-half-right" viewBox="0 0 28 32">
        <path d="M6 4 H24 A4 4 0 0 1 28 8 V26 A4 4 0 0 1 24 30 H4 L9 22 L3 14 Z" fill="currentColor" />
      </svg>
      {SHARD_ANGLES.map((shard, index) => (
        <span
          key={index}
          className="lock-shard"
          style={
            {
              "--shard-x": shard.x,
              "--shard-y": shard.y,
              "--shard-rot": shard.r,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default function BulletMoment({ lockIndex, onHit, onMiss }: BulletMomentProps) {
  const positionRef = useRef(8);
  const directionRef = useRef(1);
  const elapsedRef = useRef(0);
  const targetRef = useRef(50);
  const shotLockedRef = useRef(false);
  const resultTimeoutRef = useRef<number | undefined>(undefined);
  const winTimeoutRef = useRef<number | undefined>(undefined);
  const [position, setPosition] = useState(8);
  const [target, setTarget] = useState(50);
  const [shotPosition, setShotPosition] = useState<number | null>(null);
  const [shotDifference, setShotDifference] = useState<number | null>(null);
  const [spent, setSpent] = useState(false);
  const [missed, setMissed] = useState(false);
  const [broken, setBroken] = useState(false);
  const [slowMotion, setSlowMotion] = useState(false);
  const bindPress = useInstantPress();

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (shotLockedRef.current) return;
      elapsedRef.current += BULLET_CONFIG.tickMs;
      const speed = BULLET_CONFIG.speedByLock[lockIndex] ?? BULLET_CONFIG.speedByLock[0];
      const next = positionRef.current + directionRef.current * speed * BULLET_CONFIG.tickMs;
      if (next >= 94 || next <= 6) directionRef.current *= -1;
      positionRef.current = Math.max(6, Math.min(94, next));
      setPosition(positionRef.current);
      const moving = lockIndex >= BULLET_CONFIG.movingTargetFromLock;
      const wobble = moving
        ? Math.sin(elapsedRef.current / BULLET_CONFIG.targetWobblePeriodMs) * BULLET_CONFIG.targetWobble
        : 0;
      targetRef.current = 50 + wobble;
      setTarget(targetRef.current);
    }, BULLET_CONFIG.tickMs);
    return () => window.clearInterval(timer);
  }, [lockIndex]);

  useEffect(() => {
    if (spent) return;
    const heartbeat = window.setInterval(() => playSound("heartbeat"), BULLET_CONFIG.heartbeatMs);
    return () => window.clearInterval(heartbeat);
  }, [spent]);

  useEffect(() => () => {
    if (resultTimeoutRef.current !== undefined) window.clearTimeout(resultTimeoutRef.current);
    if (winTimeoutRef.current !== undefined) window.clearTimeout(winTimeoutRef.current);
  }, []);

  const shoot = useCallback(() => {
    if (spent || missed || broken) return;
    setSpent(true);
    setSlowMotion(true);
    shotLockedRef.current = true;
    playSound("shot");
    const firedPosition = positionRef.current;
    const firedTarget = targetRef.current;
    const difference = Math.abs(firedPosition - firedTarget);
    setShotPosition(firedPosition);
    setShotDifference(difference);
    const hitWindow = BULLET_CONFIG.hitWindowByLock[lockIndex] ?? BULLET_CONFIG.hitWindowByLock[0];
    resultTimeoutRef.current = window.setTimeout(() => {
      if (didBulletHit(firedPosition, firedTarget, hitWindow)) {
        setBroken(true);
        playSound("win");
        winTimeoutRef.current = window.setTimeout(onHit, BULLET_CONFIG.winPauseMs);
      } else {
        setMissed(true);
        setSlowMotion(false);
        playSound("lose");
      }
    }, BULLET_CONFIG.shotResultDelayMs);
  }, [broken, lockIndex, missed, onHit, spent]);

  useEffect(() => {
    const handleSpace = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        shoot();
      }
    };
    window.addEventListener("keydown", handleSpace);
    return () => window.removeEventListener("keydown", handleSpace);
  }, [shoot]);

  const newRound = () => {
    positionRef.current = 8;
    directionRef.current = 1;
    targetRef.current = 50;
    shotLockedRef.current = false;
    setPosition(8);
    setTarget(50);
    setShotPosition(null);
    setShotDifference(null);
    setSpent(false);
    setMissed(false);
    setSlowMotion(false);
  };

  return (
    <section className={`game-shell bullet-game${slowMotion ? " bullet-slow-mo" : ""}`} aria-label="One-bullet lock challenge">
      <div className="game-topline">
        <div>
          <span className="eyebrow">THE BULLET MOMENT</span>
          <h2 className="game-heading">One shot. One chance.</h2>
        </div>
        <span className="stage-badge">LOCK {lockIndex + 1}</span>
      </div>
      <p className="bullet-instruction">Line up the crosshair, then fire.</p>
      <div
        className={`bullet-stage${spent && !missed && !broken ? " bullet-stage-firing" : ""}${broken ? " bullet-stage-broken" : ""}`}
        {...bindPress(shoot, spent || missed || broken)}
      >
        <div className="bullet-track" aria-hidden="true" />
        <div className="bullet-chains" aria-hidden="true">
          <span className="bullet-chain-left" />
          <span className="bullet-chain-right" />
        </div>
        <div className="bullet-target" style={{ left: `${target}%` }} aria-label="Lock target">
          {broken ? <ShatteredLockArt /> : <LockKeyhole />}
        </div>
        {spent && !missed && !broken && shotPosition !== null ? (
          <div className="bullet-slug" style={{ left: `${shotPosition}%` }} aria-hidden="true" />
        ) : null}
        {!broken && !missed ? (
          <div className="bullet-crosshair" style={{ left: `${position}%` }} aria-hidden="true"><Crosshair /></div>
        ) : null}
      </div>
      <div className="bullet-readout">
        <span className={spent ? "round-spent" : "round-ready"}>{spent ? "ROUND SPENT" : "1 ROUND IN CHAMBER"}</span>
        <span>HEARTBEAT · SLOW MOTION</span>
      </div>
      {missed ? (
        <div className="bullet-miss" role="alert">
          <div>
            <p>{GAME_TAUNT}</p>
            <small>{shotDifference === null ? "Shot lock ke beech nahi laga." : `Crosshair lock se ${shotDifference.toFixed(1)}% door tha.`}</small>
          </div>
          <Button onClick={BULLET_MISS_MODE === "retry" ? newRound : onMiss}>
            {BULLET_MISS_MODE === "retry" ? "Retry with one bullet" : "Replay this game"}
          </Button>
        </div>
      ) : null}
      {broken ? <p className="bullet-success" role="status">LOCK SHATTERED</p> : null}
      {!missed && !broken ? (
        <Button className="bullet-fire-button" disabled={spent} {...bindPress(shoot, spent)}>Fire one round</Button>
      ) : null}
      <p className="bullet-hint">Tap, click, or press Space to shoot</p>
    </section>
  );
}