import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Flame, Heart, Shield, Snowflake, Swords, Wind } from "lucide-react";

import { BOSS_CONFIG } from "@/config";
import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import {
  createBossStonePlan,
  resolveBossStrike,
  type BossElement,
  type BossPosture,
  type BossStonePlanItem,
} from "@/games/gameLogic";
import type { GameProps } from "@/games/types";

type BossPhase = "runup" | "review" | "fight";
type Inventory = Record<BossElement, number>;
type FallingStone = { id: number; element: BossElement; lane: number; y: number };

const ELEMENTS: BossElement[] = ["fire", "ice", "wind"];
const INITIAL_INVENTORY: Inventory = { fire: 0, ice: 0, wind: 0 };
const elementIcon = { fire: "🔥", ice: "🧊", wind: "💨" } as const;
const elementLabel = { fire: "Fireball", ice: "Ice", wind: "Wind" } as const;

function splitCaughtStones(list: FallingStone[], activeLane: number) {
  const remaining: FallingStone[] = [];
  const caught: FallingStone[] = [];
  for (const stone of list) {
    if (stone.lane === activeLane && stone.y >= BOSS_CONFIG.catchMinY && stone.y <= BOSS_CONFIG.catchMaxY) {
      caught.push(stone);
    } else {
      remaining.push(stone);
    }
  }
  return { remaining, caught };
}

export default function GameBoss({ onWin, onLose }: GameProps) {
  const [phase, setPhase] = useState<BossPhase>("runup");
  const [resolvedCount, setResolvedCount] = useState(0);
  const planRef = useRef<BossStonePlanItem[]>(createBossStonePlan());
  const spawnedRef = useRef(0);
  const resolvedRef = useRef(0);
  const lastSpawnAtRef = useRef(0);
  const nextStoneIdRef = useRef(0);
  const stonesRef = useRef<FallingStone[]>([]);
  const [stones, setStones] = useState<FallingStone[]>([]);
  const [lane, setLane] = useState(1);
  const laneRef = useRef(1);
  const touchStart = useRef<number | null>(null);
  const swipedRef = useRef(false);
  const [inventory, setInventory] = useState<Inventory>(INITIAL_INVENTORY);
  const inventoryRef = useRef<Inventory>(INITIAL_INVENTORY);
  const [bossHealth, setBossHealth] = useState(BOSS_CONFIG.maxHealth);
  const bossHealthRef = useRef(BOSS_CONFIG.maxHealth);
  const [hearts, setHearts] = useState(BOSS_CONFIG.lives);
  const heartsRef = useRef(BOSS_CONFIG.lives);
  const [bossPosture, setBossPosture] = useState<BossPosture>("open");
  const bossPostureRef = useRef<BossPosture>("open");
  const [bossEffect, setBossEffect] = useState<BossElement | null>(null);
  const bossEffectRef = useRef<BossElement | null>(null);
  const effectUntilRef = useRef(0);
  const [incoming, setIncoming] = useState(false);
  const incomingRef = useRef(false);
  const [dodged, setDodged] = useState(false);
  const dodgedRef = useRef(false);
  const [defeated, setDefeated] = useState(false);
  const defeatedRef = useRef(false);
  const [message, setMessage] = useState("Upar se aate hue pathar pakdo!");
  const attackTimeoutRef = useRef<number | undefined>(undefined);
  const effectTimeoutRef = useRef<number | undefined>(undefined);
  const loseTimeoutRef = useRef<number | undefined>(undefined);
  const winTimeoutRef = useRef<number | undefined>(undefined);

  const applyCaughtStones = useCallback((caught: FallingStone[]) => {
    if (caught.length === 0) return;
    const nextInventory = { ...inventoryRef.current };
    for (const stone of caught) {
      nextInventory[stone.element] += 1;
    }
    inventoryRef.current = nextInventory;
    setInventory(nextInventory);
    resolvedRef.current += caught.length;
    setResolvedCount(resolvedRef.current);
    const last = caught[caught.length - 1]!;
    setMessage(`${elementIcon[last.element]} ${elementLabel[last.element]} stone utha liya!`);
    playSound("flip");
  }, []);

  const finishRunupIfDone = useCallback((remainingStones: FallingStone[]) => {
    if (spawnedRef.current < BOSS_CONFIG.totalStones || remainingStones.length > 0) return;
    setPhase("review");
    const total = ELEMENTS.reduce((sum, element) => sum + inventoryRef.current[element], 0);
    setMessage(
      total >= BOSS_CONFIG.minimumStonesToFight
        ? "Pathar tayyar hain—ab villain se bhido!"
        : `Fight ke liye kam se kam ${BOSS_CONFIG.minimumStonesToFight} pathar chahiye.`,
    );
  }, []);

  const selectLane = useCallback(
    (targetLane: number) => {
      if (phase !== "runup") return;
      const nextLane = Math.max(0, Math.min(BOSS_CONFIG.laneCount - 1, targetLane));
      if (nextLane !== laneRef.current) {
        laneRef.current = nextLane;
        setLane(nextLane);
        playSound("step");
      }
      const { remaining, caught } = splitCaughtStones(stonesRef.current, nextLane);
      if (caught.length > 0) {
        stonesRef.current = remaining;
        setStones(remaining);
        applyCaughtStones(caught);
        finishRunupIfDone(remaining);
      }
    },
    [applyCaughtStones, finishRunupIfDone, phase],
  );

  const moveLane = useCallback(
    (direction: number) => {
      selectLane(laneRef.current + direction);
    },
    [selectLane],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (phase !== "runup") return;
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        moveLane(-1);
      } else if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        moveLane(1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [moveLane, phase]);

  useEffect(() => {
    if (phase !== "runup") return;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const fallDelta = BOSS_CONFIG.stoneFallSpeedPerSec * (BOSS_CONFIG.runupTickMs / 1000);
      let nextStones = stonesRef.current.map((stone) => ({ ...stone, y: stone.y + fallDelta }));

      if (
        spawnedRef.current < BOSS_CONFIG.totalStones &&
        (lastSpawnAtRef.current === 0 || now - lastSpawnAtRef.current >= BOSS_CONFIG.runupSpawnMs)
      ) {
        const planned = planRef.current[spawnedRef.current];
        if (planned) {
          nextStones = [
            ...nextStones,
            {
              id: nextStoneIdRef.current++,
              element: planned.element,
              lane: planned.lane,
              y: BOSS_CONFIG.stoneStartY,
            },
          ];
          spawnedRef.current += 1;
          lastSpawnAtRef.current = now;
        }
      }

      const { remaining, caught } = splitCaughtStones(nextStones, laneRef.current);
      if (caught.length > 0) applyCaughtStones(caught);

      const stillFalling: FallingStone[] = [];
      let missed = 0;
      for (const stone of remaining) {
        if (stone.y > BOSS_CONFIG.catchMaxY) missed += 1;
        else stillFalling.push(stone);
      }
      if (missed > 0) {
        resolvedRef.current += missed;
        setResolvedCount(resolvedRef.current);
        if (caught.length === 0) setMessage("Stone chhoot gaya—agli lane pakdo!");
      }

      stonesRef.current = stillFalling;
      setStones(stillFalling);
      finishRunupIfDone(stillFalling);
    }, BOSS_CONFIG.runupTickMs);
    return () => window.clearInterval(timer);
  }, [applyCaughtStones, finishRunupIfDone, phase]);

  useEffect(() => {
    if (phase !== "fight") return;
    const postureTimer = window.setInterval(() => {
      if (bossEffectRef.current === "ice" && effectUntilRef.current > Date.now()) return;
      const roll = Math.random();
      const posture: BossPosture = roll < BOSS_CONFIG.shieldPostureChance
        ? "shield"
        : roll < BOSS_CONFIG.shieldPostureChance + BOSS_CONFIG.teleportPostureChance ? "teleport" : "open";
      bossPostureRef.current = posture;
      setBossPosture(posture);
    }, BOSS_CONFIG.postureChangeMs);
    const attackTimer = window.setInterval(() => {
      if (incomingRef.current || defeatedRef.current) return;
      incomingRef.current = true;
      dodgedRef.current = false;
      setIncoming(true);
      setDodged(false);
      setMessage("Fireball aa raha hai—abhi DODGE dabao!");
      playSound("heartbeat");
      attackTimeoutRef.current = window.setTimeout(() => {
        if (dodgedRef.current) {
          setMessage("Sahi dodge! Ab palatkar vaar karo.");
        } else {
          const remaining = Math.max(0, heartsRef.current - 1);
          heartsRef.current = remaining;
          setHearts(remaining);
          setMessage(remaining > 0 ? "Fireball lag gaya—dodge jaldi dabana!" : "Hero gir gaya! Phir se try karna.");
          playSound("lose");
          if (remaining === 0) loseTimeoutRef.current = window.setTimeout(onLose, BOSS_CONFIG.failPauseMs);
        }
        incomingRef.current = false;
        setIncoming(false);
      }, BOSS_CONFIG.projectileWarningMs);
    }, BOSS_CONFIG.attackEveryMs);
    return () => {
      window.clearInterval(postureTimer);
      window.clearInterval(attackTimer);
      if (attackTimeoutRef.current !== undefined) window.clearTimeout(attackTimeoutRef.current);
    };
  }, [onLose, phase]);

  useEffect(() => () => {
    if (attackTimeoutRef.current !== undefined) window.clearTimeout(attackTimeoutRef.current);
    if (effectTimeoutRef.current !== undefined) window.clearTimeout(effectTimeoutRef.current);
    if (loseTimeoutRef.current !== undefined) window.clearTimeout(loseTimeoutRef.current);
    if (winTimeoutRef.current !== undefined) window.clearTimeout(winTimeoutRef.current);
  }, []);

  const collected = ELEMENTS.reduce((sum, element) => sum + inventory[element], 0);
  const leadStone = stones[0];
  const runupPercent = Math.min(100, (resolvedCount / BOSS_CONFIG.totalStones) * 100);

  const retryRunup = () => {
    inventoryRef.current = INITIAL_INVENTORY;
    planRef.current = createBossStonePlan();
    spawnedRef.current = 0;
    resolvedRef.current = 0;
    lastSpawnAtRef.current = 0;
    stonesRef.current = [];
    laneRef.current = 1;
    setInventory(INITIAL_INVENTORY);
    setResolvedCount(0);
    setStones([]);
    setLane(1);
    setMessage("Upar se aate hue pathar pakdo!");
    setPhase("runup");
  };

  const beginFight = () => {
    if (collected < BOSS_CONFIG.minimumStonesToFight) return;
    bossHealthRef.current = BOSS_CONFIG.maxHealth;
    heartsRef.current = BOSS_CONFIG.lives;
    bossPostureRef.current = "open";
    bossEffectRef.current = null;
    effectUntilRef.current = 0;
    defeatedRef.current = false;
    setBossHealth(BOSS_CONFIG.maxHealth);
    setHearts(BOSS_CONFIG.lives);
    setBossPosture("open");
    setBossEffect(null);
    setDefeated(false);
    setMessage("Villain ko shield, teleport aur fireballs se harao!");
    setPhase("fight");
  };

  const dodge = () => {
    if (!incomingRef.current || dodgedRef.current || defeatedRef.current) return;
    dodgedRef.current = true;
    setDodged(true);
    playSound("step");
  };

  const throwStone = (element: BossElement) => {
    if (phase !== "fight" || inventoryRef.current[element] <= 0 || defeatedRef.current || heartsRef.current <= 0) return;
    const nextInventory = { ...inventoryRef.current, [element]: inventoryRef.current[element] - 1 };
    inventoryRef.current = nextInventory;
    setInventory(nextInventory);
    playSound("shot");
    const strike = resolveBossStrike(bossPostureRef.current, element);
    if (!strike.hit) {
      setMessage(strike.reaction === "blocked" ? "Shield ne roka! 💨 Wind se shield todo." : "Villain teleport kar gaya—shot miss!");
      playSound("lose");
      return;
    }

    const nextHealth = Math.max(0, bossHealthRef.current - BOSS_CONFIG.damagePerHit);
    bossHealthRef.current = nextHealth;
    setBossHealth(nextHealth);
    setBossEffect(element);
    bossEffectRef.current = element;
    effectUntilRef.current = Date.now() + BOSS_CONFIG.elementEffectMs;
    if (effectTimeoutRef.current !== undefined) window.clearTimeout(effectTimeoutRef.current);
    effectTimeoutRef.current = window.setTimeout(() => {
      bossEffectRef.current = null;
      setBossEffect(null);
    }, BOSS_CONFIG.elementEffectMs);

    if (strike.reaction === "push" && bossPostureRef.current === "shield") {
      bossPostureRef.current = "open";
      setBossPosture("open");
    }
    const reaction = strike.reaction === "burn" ? "Villain jal gaya!"
      : strike.reaction === "freeze" ? "Villain jam gaya!"
        : "Hawa ne villain ko peeche dhakela!";
    setMessage(`${reaction} -${BOSS_CONFIG.damagePerHit} HP`);
    playSound("win");
    if (nextHealth === 0 && !defeatedRef.current) {
      defeatedRef.current = true;
      setDefeated(true);
      setMessage("Villain haar gaya—cage tootne wali hai!");
      winTimeoutRef.current = window.setTimeout(onWin, BOSS_CONFIG.winPauseMs);
    }
  };

  return (
    <section className="game-shell boss-game" aria-label="Demon lord boss fight">
      <div className="game-topline">
        <div>
          <span className="eyebrow">LOCK 04 · THE DEMON LORD</span>
          <h2 className="game-heading">Face the final boss</h2>
        </div>
        <span className="stage-badge">{phase === "fight" ? "BOSS FIGHT" : "RUN-UP"}</span>
      </div>

      {phase === "runup" || phase === "review" ? (
        <div className="boss-runup">
          <div className="boss-runup-heading">
            <div>
              <span className="eyebrow">PHASE 01 · COLLECT YOUR STONES</span>
              <h3>{phase === "runup" ? "Upar se pathar pakdo" : "Pathar taiyaar hain"}</h3>
            </div>
            <strong>{collected}<span> / {BOSS_CONFIG.totalStones}</span></strong>
          </div>
          <div className="boss-runup-progress" role="progressbar" aria-label="Collected stone run-up" aria-valuemin={0} aria-valuemax={BOSS_CONFIG.totalStones} aria-valuenow={resolvedCount}>
            <span style={{ width: `${runupPercent}%` }} />
          </div>
          {phase === "runup" ? (
            <>
              <p className="boss-runup-prompt">
                {leadStone
                  ? `${elementIcon[leadStone.element]} ${elementLabel[leadStone.element]} stone · LANE ${leadStone.lane + 1}`
                  : message}
              </p>
              <div
                className="boss-runup-track"
                aria-label="Three lanes on the run to the villain"
                onTouchStart={(event) => {
                  swipedRef.current = false;
                  touchStart.current = event.changedTouches[0]?.clientX ?? null;
                }}
                onTouchEnd={(event) => {
                  const start = touchStart.current;
                  const end = event.changedTouches[0]?.clientX;
                  touchStart.current = null;
                  if (start !== null && end !== undefined && Math.abs(end - start) > 28) {
                    swipedRef.current = true;
                    moveLane(end < start ? -1 : 1);
                  }
                }}
              >
                {[0, 1, 2].map((laneIndex) => {
                  const laneStones = stones.filter((stone) => stone.lane === laneIndex);
                  const isTarget = leadStone?.lane === laneIndex;
                  const isActive = lane === laneIndex;
                  return (
                    <div
                      key={laneIndex}
                      role="button"
                      tabIndex={0}
                      aria-label={`Lane ${laneIndex + 1}`}
                      onClick={() => {
                        if (swipedRef.current) {
                          swipedRef.current = false;
                          return;
                        }
                        selectLane(laneIndex);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          selectLane(laneIndex);
                        }
                      }}
                      className={`boss-runup-lane${isTarget ? " boss-runup-lane-target" : ""}${isActive ? " boss-runup-lane-active" : ""}`}
                    >
                      {laneStones.map((stone) => (
                        <span
                          key={stone.id}
                          className="boss-runup-stone"
                          style={{ top: `${stone.y}%` }}
                          aria-hidden="true"
                        >
                          {elementIcon[stone.element]}
                        </span>
                      ))}
                      {isActive ? <span className="boss-runup-hero">🏃</span> : null}
                    </div>
                  );
                })}
              </div>
              <div className="boss-runup-controls">
                <Button variant="outline" className="touch-control" aria-label="Move left" onClick={() => moveLane(-1)}><ArrowLeft /></Button>
                <span>Lane tap karo, swipe karo, ya ← → dabao</span>
                <Button variant="outline" className="touch-control" aria-label="Move right" onClick={() => moveLane(1)}><ArrowRight /></Button>
              </div>
            </>
          ) : (
            <>
              <div className="boss-stone-counts">
                {ELEMENTS.map((element) => <span key={element}>{elementIcon[element]} {inventory[element]} / {BOSS_CONFIG.stonesPerElement}</span>)}
              </div>
              <p className="boss-message" role="status">{message} <strong>({collected} / {BOSS_CONFIG.totalStones} mile)</strong></p>
              <div className="boss-review-actions">
                <Button variant="outline" onClick={retryRunup}>Run-up dobara</Button>
                <Button onClick={beginFight} disabled={collected < BOSS_CONFIG.minimumStonesToFight}><Swords aria-hidden="true" /> {collected >= BOSS_CONFIG.totalStones ? "Boss se lado" : "Jo pathar mile unse lado"}</Button>
              </div>
            </>
          )}
          {phase === "runup" ? (
            <>
              <div className="boss-stone-counts boss-stone-counts-compact" aria-live="polite">
                {ELEMENTS.map((element) => <span key={element}>{elementIcon[element]} {inventory[element]}</span>)}
              </div>
              <p className="boss-message" role="status">{message}</p>
            </>
          ) : null}
        </div>
      ) : (
        <div className="boss-fight">
          <div className="boss-health-heading">
            <span>VILLAIN HEALTH</span>
            <strong>{bossHealth} / {BOSS_CONFIG.maxHealth}</strong>
          </div>
          <div className="boss-health-bar" role="progressbar" aria-label="Villain health" aria-valuemin={0} aria-valuemax={BOSS_CONFIG.maxHealth} aria-valuenow={bossHealth}>
            <span style={{ width: `${(bossHealth / BOSS_CONFIG.maxHealth) * 100}%` }} />
          </div>
          <div className="boss-heart-row" aria-label={`${hearts} hero hearts remaining`}>
            {Array.from({ length: BOSS_CONFIG.lives }, (_, index) => <Heart key={index} aria-hidden="true" className={index < hearts ? "boss-heart-on" : "boss-heart-off"} />)}
            <span>{hearts} jaan baaki</span>
          </div>
          <div className={`boss-arena boss-arena-${bossPosture}${bossEffect ? ` boss-effect-${bossEffect}` : ""}${incoming ? " boss-arena-under-attack" : ""}`} aria-label={`Villain is ${bossPosture}`}>
            {incoming ? <span className={`boss-projectile${dodged ? " boss-projectile-dodged" : ""}`} aria-hidden="true">🔥</span> : null}
            <div className="boss-fighter" aria-hidden="true">{defeated ? "💥" : "👹"}</div>
            <span className="boss-mode-label">{defeated ? "DEFEATED" : bossPosture === "shield" ? "SHIELD UP" : bossPosture === "teleport" ? "TELEPORTING" : bossEffect === "ice" ? "FROZEN" : "OPEN"}</span>
            <span className="boss-hero" aria-hidden="true">🦸</span>
          </div>
          <p className="boss-message" role="status">{message}</p>
          <div className="boss-weapon-controls" aria-label="Choose a stone to throw">
            {ELEMENTS.map((element) => {
              const Icon = element === "fire" ? Flame : element === "ice" ? Snowflake : Wind;
              return (
                <Button key={element} variant="outline" className={`boss-weapon boss-weapon-${element}`} onClick={() => throwStone(element)} disabled={inventory[element] <= 0 || defeated || hearts <= 0}>
                  <Icon aria-hidden="true" />
                  <span>{elementLabel[element]}<small>{element === "fire" ? "burn" : element === "ice" ? "freeze" : "push"}</small></span>
                  <strong>×{inventory[element]}</strong>
                </Button>
              );
            })}
          </div>
          <div className="boss-fight-footer">
            <span><Shield aria-hidden="true" /> Wind shield todta hai</span>
            <Button className="boss-dodge-button" onClick={dodge} disabled={!incoming || dodged || defeated}>
              <Shield aria-hidden="true" /> {dodged ? "DODGED!" : incoming ? "DODGE FIREBALL" : "WAIT FOR FIREBALL"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}