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
import { useInstantPress } from "@/games/useInstantPress";

type BossPhase = "runup" | "review" | "fight";
type Inventory = Record<BossElement, number>;
type FallingStone = { id: number; element: BossElement; lane: number; y: number };
type HeroShot = { id: number; element: BossElement; outcome: "hit" | "blocked" | "escaped" };
type ArenaPopup = { id: number; side: "boss" | "hero"; text: string; tone: "damage" | "block" | "dodge" | "hurt" };

const ELEMENTS: BossElement[] = ["fire", "ice", "wind"];
const INITIAL_INVENTORY: Inventory = { fire: 0, ice: 0, wind: 0 };
const elementIcon = { fire: "🔥", ice: "🧊", wind: "💨" } as const;
const elementLabel = { fire: "Fireball", ice: "Ice", wind: "Wind" } as const;

function DemonLordArt({ defeated, frozen }: { defeated: boolean; frozen: boolean }) {
  return (
    <svg className="boss-demon-svg" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="demonGlow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor={frozen ? "#60d394" : "#ff6b1a"} stopOpacity="0.85" />
          <stop offset="100%" stopColor="#1b0706" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="52" fill="url(#demonGlow)" />
      {/* Curved horns */}
      <path d="M35 44 C18 32, 16 14, 28 8 C26 22, 34 30, 44 36 Z" fill="#ffd166" />
      <path d="M85 44 C102 32, 104 14, 92 8 C94 22, 86 30, 76 36 Z" fill="#ffd166" />
      {/* Cape / shoulders */}
      <path d="M22 106 L34 62 L86 62 L98 106 Z" fill={defeated ? "#3d1a1a" : "#7a1414"} stroke="#ff6b1a" strokeWidth="2.5" />
      {/* Demon head */}
      <path d="M36 42 C36 26, 84 26, 84 42 L80 76 C75 88, 45 88, 40 76 Z" fill={frozen ? "#244742" : "#3a0b0b"} stroke="#ff6b1a" strokeWidth="2.5" />
      {/* Glowing eyes */}
      <polygon points="44,48 56,53 45,56" fill={defeated ? "#666" : "#ffd166"} />
      <polygon points="76,48 64,53 75,56" fill={defeated ? "#666" : "#ffd166"} />
      {/* Fanged jaw */}
      <path d="M46 68 Q60 76 74 68" fill="none" stroke="#ff6b1a" strokeWidth="3" strokeLinecap="round" />
      <polygon points="49,68 53,68 51,75" fill="#fff5e6" />
      <polygon points="67,68 71,68 69,75" fill="#fff5e6" />
    </svg>
  );
}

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

type GameBossProps = GameProps & { initialPhase?: "runup" | "fight" };
const FULL_INVENTORY: Inventory = {
  fire: BOSS_CONFIG.stonesPerElement,
  ice: BOSS_CONFIG.stonesPerElement,
  wind: BOSS_CONFIG.stonesPerElement,
};

export default function GameBoss({ onWin, onLose, initialPhase = "runup" }: GameBossProps) {
  const startInFight = initialPhase === "fight";
  const [phase, setPhase] = useState<BossPhase>(startInFight ? "fight" : "runup");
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
  const [inventory, setInventory] = useState<Inventory>(startInFight ? FULL_INVENTORY : INITIAL_INVENTORY);
  const inventoryRef = useRef<Inventory>(startInFight ? FULL_INVENTORY : INITIAL_INVENTORY);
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
  const [heroShot, setHeroShot] = useState<HeroShot | null>(null);
  const [bossHurt, setBossHurt] = useState<"hit" | "blocked" | "escaped" | null>(null);
  const [heroHurt, setHeroHurt] = useState(false);
  const [popup, setPopup] = useState<ArenaPopup | null>(null);
  const animIdRef = useRef(0);
  const [message, setMessage] = useState(
    startInFight ? "Villain ko shield, teleport aur fireballs se harao!" : "Upar se aate hue pathar pakdo!",
  );
  const attackTimeoutRef = useRef<number | undefined>(undefined);
  const effectTimeoutRef = useRef<number | undefined>(undefined);
  const shotTimeoutRef = useRef<number | undefined>(undefined);
  const heroHurtTimeoutRef = useRef<number | undefined>(undefined);
  const popupTimeoutRef = useRef<number | undefined>(undefined);
  const loseTimeoutRef = useRef<number | undefined>(undefined);
  const winTimeoutRef = useRef<number | undefined>(undefined);
  const bindPress = useInstantPress();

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

  const showPopup = useCallback((side: "boss" | "hero", text: string, tone: ArenaPopup["tone"]) => {
    const id = ++animIdRef.current;
    setPopup({ id, side, text, tone });
    if (popupTimeoutRef.current !== undefined) window.clearTimeout(popupTimeoutRef.current);
    popupTimeoutRef.current = window.setTimeout(() => setPopup(null), 650);
  }, []);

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
      if (incomingRef.current || defeatedRef.current || heartsRef.current <= 0) return;
      incomingRef.current = true;
      dodgedRef.current = false;
      setIncoming(true);
      setDodged(false);
      setMessage("Fireball aa raha hai—abhi DODGE dabao!");
      playSound("heartbeat");
      attackTimeoutRef.current = window.setTimeout(() => {
        if (defeatedRef.current) {
          incomingRef.current = false;
          setIncoming(false);
          return;
        }
        if (dodgedRef.current) {
          setMessage("Sahi dodge! Ab palatkar vaar karo.");
        } else {
          const remaining = Math.max(0, heartsRef.current - 1);
          heartsRef.current = remaining;
          setHearts(remaining);
          setHeroHurt(true);
          if (heroHurtTimeoutRef.current !== undefined) window.clearTimeout(heroHurtTimeoutRef.current);
          heroHurtTimeoutRef.current = window.setTimeout(() => setHeroHurt(false), 500);
          showPopup("hero", "-1 ❤️", "hurt");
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
  }, [onLose, phase, showPopup]);

  useEffect(() => () => {
    if (attackTimeoutRef.current !== undefined) window.clearTimeout(attackTimeoutRef.current);
    if (effectTimeoutRef.current !== undefined) window.clearTimeout(effectTimeoutRef.current);
    if (shotTimeoutRef.current !== undefined) window.clearTimeout(shotTimeoutRef.current);
    if (heroHurtTimeoutRef.current !== undefined) window.clearTimeout(heroHurtTimeoutRef.current);
    if (popupTimeoutRef.current !== undefined) window.clearTimeout(popupTimeoutRef.current);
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
    incomingRef.current = false;
    dodgedRef.current = false;
    defeatedRef.current = false;
    setBossHealth(BOSS_CONFIG.maxHealth);
    setHearts(BOSS_CONFIG.lives);
    setBossPosture("open");
    setBossEffect(null);
    setIncoming(false);
    setDodged(false);
    setDefeated(false);
    setHeroShot(null);
    setBossHurt(null);
    setHeroHurt(false);
    setPopup(null);
    setMessage("Villain ko shield, teleport aur fireballs se harao!");
    setPhase("fight");
  };

  const dodge = useCallback(() => {
    if (!incomingRef.current || dodgedRef.current || defeatedRef.current) return;
    dodgedRef.current = true;
    setDodged(true);
    showPopup("hero", "DODGED!", "dodge");
    playSound("step");
  }, [showPopup]);

  useEffect(() => {
    if (phase !== "fight") return;
    const handleFightKey = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
        event.preventDefault();
        dodge();
      }
    };
    window.addEventListener("keydown", handleFightKey);
    return () => window.removeEventListener("keydown", handleFightKey);
  }, [dodge, phase]);

  const throwStone = (element: BossElement) => {
    if (phase !== "fight" || inventoryRef.current[element] <= 0 || defeatedRef.current || heartsRef.current <= 0) return;
    const nextInventory = { ...inventoryRef.current, [element]: inventoryRef.current[element] - 1 };
    inventoryRef.current = nextInventory;
    setInventory(nextInventory);
    playSound("shot");
    const strike = resolveBossStrike(bossPostureRef.current, element);
    const outcome: HeroShot["outcome"] = strike.hit ? "hit" : strike.reaction === "blocked" ? "blocked" : "escaped";
    const shotId = ++animIdRef.current;
    setHeroShot({ id: shotId, element, outcome });
    setBossHurt(outcome);
    if (shotTimeoutRef.current !== undefined) window.clearTimeout(shotTimeoutRef.current);
    shotTimeoutRef.current = window.setTimeout(() => {
      setHeroShot(null);
      setBossHurt(null);
    }, 480);

    if (!strike.hit) {
      showPopup("boss", strike.reaction === "blocked" ? "BLOCKED!" : "MISSED!", "block");
      setMessage(strike.reaction === "blocked" ? "Shield ne roka! 💨 Wind se shield todo." : "Villain teleport kar gaya—shot miss!");
      playSound("lose");
      return;
    }

    showPopup("boss", `-${BOSS_CONFIG.damagePerHit} HP`, "damage");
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
      if (attackTimeoutRef.current !== undefined) {
        window.clearTimeout(attackTimeoutRef.current);
        attackTimeoutRef.current = undefined;
      }
      incomingRef.current = false;
      setIncoming(false);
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
                onTouchMove={(event) => {
                  const start = touchStart.current;
                  const end = event.changedTouches[0]?.clientX;
                  if (start === null || end === undefined || Math.abs(end - start) < 18) return;
                  swipedRef.current = true;
                  touchStart.current = end;
                  moveLane(end < start ? -1 : 1);
                }}
                onTouchEnd={(event) => {
                  const start = touchStart.current;
                  const end = event.changedTouches[0]?.clientX;
                  touchStart.current = null;
                  if (!swipedRef.current && start !== null && end !== undefined && Math.abs(end - start) >= 18) {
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
                <Button variant="outline" className="touch-control" aria-label="Move left" {...bindPress(() => moveLane(-1))}><ArrowLeft /></Button>
                <span>Lane tap karo, swipe karo, ya ← → dabao</span>
                <Button variant="outline" className="touch-control" aria-label="Move right" {...bindPress(() => moveLane(1))}><ArrowRight /></Button>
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
          <div
            className={`boss-arena boss-arena-${bossPosture}${bossEffect ? ` boss-effect-${bossEffect}` : ""}${incoming ? " boss-arena-under-attack" : ""}${heroHurt ? " boss-arena-hurt" : ""}${defeated ? " boss-arena-defeated" : ""}`}
            aria-label={`Villain is ${bossPosture}`}
          >
            <span className="boss-mode-label">
              {defeated ? "DEFEATED" : bossPosture === "shield" ? "🛡️ SHIELD UP" : bossPosture === "teleport" ? "👻 TELEPORTING" : bossEffect === "ice" ? "❄️ FROZEN" : "🎯 OPEN"}
            </span>

            {incoming ? (
              <span
                className={`boss-projectile${dodged ? " boss-projectile-dodged" : ""}`}
                style={{ animationDuration: `${BOSS_CONFIG.projectileWarningMs}ms` }}
                aria-hidden="true"
              >
                🔥
              </span>
            ) : null}

            {heroShot ? (
              <span
                key={heroShot.id}
                className={`boss-hero-shot boss-hero-shot-${heroShot.outcome}`}
                aria-hidden="true"
              >
                {elementIcon[heroShot.element]}
              </span>
            ) : null}

            <div className={`boss-fighter${bossHurt ? ` boss-fighter-${bossHurt}` : ""}${incoming ? " boss-fighter-casting" : ""}`}>
              <DemonLordArt defeated={defeated} frozen={bossEffect === "ice"} />
              <span className="boss-fighter-tag">DEMON LORD</span>
              {popup && popup.side === "boss" ? (
                <span key={popup.id} className={`boss-popup boss-popup-${popup.tone}`} role="status">
                  {popup.text}
                </span>
              ) : null}
            </div>

            <div
              className={`boss-hero${heroShot ? " boss-hero-attack" : ""}${dodged && incoming ? " boss-hero-dodge" : ""}${heroHurt ? " boss-hero-hurt" : ""}${hearts === 0 ? " boss-hero-down" : ""}`}
            >
              <span aria-hidden="true">🦸</span>
              <span className="boss-hero-tag">HERO</span>
              {popup && popup.side === "hero" ? (
                <span key={popup.id} className={`boss-popup boss-popup-${popup.tone}`} role="status">
                  {popup.text}
                </span>
              ) : null}
            </div>
          </div>
          <p className="boss-message" role="status">{message}</p>
          <div className="boss-weapon-controls" aria-label="Choose a stone to throw">
            {ELEMENTS.map((element) => {
              const Icon = element === "fire" ? Flame : element === "ice" ? Snowflake : Wind;
              const isDisabled = inventory[element] <= 0 || defeated || hearts <= 0;
              return (
                <Button key={element} variant="outline" className={`boss-weapon boss-weapon-${element}`} disabled={isDisabled} {...bindPress(() => throwStone(element), isDisabled)}>
                  <Icon aria-hidden="true" />
                  <span>{elementLabel[element]}<small>{element === "fire" ? "burn (-20)" : element === "ice" ? "freeze (-20)" : "breaks shield"}</small></span>
                  <strong>×{inventory[element]}</strong>
                </Button>
              );
            })}
          </div>
          <div className="boss-fight-footer">
            <span><Shield aria-hidden="true" /> Fireball aaye toh DODGE ya Space dabao</span>
            <Button className="boss-dodge-button" disabled={!incoming || dodged || defeated} {...bindPress(dodge, !incoming || dodged || defeated)}>
              <Shield aria-hidden="true" /> {dodged ? "DODGED!" : incoming ? "DODGE FIREBALL" : "WAIT FOR FIREBALL"}
            </Button>
          </div>
          <div className="boss-rules" aria-label="Boss fight rules">
            <strong>FIGHT RULES</strong>
            <ul>
              <li><span>🔥 / 🧊</span> <b>OPEN</b> villain par <b>-20 HP</b> (Ice villain ko freeze karta hai).</li>
              <li><span>💨 Wind</span> <b>SHIELD UP</b> todta hai aur <b>-20 HP</b> maarta hai.</li>
              <li><span>👻 Teleport</span> Blink karte waqt stone mat pheko — shot miss hoga.</li>
              <li><span>🛡️ Dodge</span> Villain ka <b>🔥 Fireball</b> aaye toh turant <b>DODGE / Space</b> dabao, warna <b>-1 ❤️</b>.</li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}