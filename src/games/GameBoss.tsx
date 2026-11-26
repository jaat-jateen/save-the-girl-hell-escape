import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Flame, Heart, Shield, Snowflake, Swords, Wind } from "lucide-react";

import { BOSS_CONFIG } from "@/config";
import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import { resolveBossStrike, type BossElement, type BossPosture } from "@/games/gameLogic";
import type { GameProps } from "@/games/types";

type BossPhase = "runup" | "review" | "fight";
type Inventory = Record<BossElement, number>;

const ELEMENTS: BossElement[] = ["fire", "ice", "wind"];
const INITIAL_INVENTORY: Inventory = { fire: 0, ice: 0, wind: 0 };
const elementIcon = { fire: "🔥", ice: "🧊", wind: "💨" } as const;
const elementLabel = { fire: "Fireball", ice: "Ice", wind: "Wind" } as const;

export default function GameBoss({ onWin, onLose }: GameProps) {
  const [phase, setPhase] = useState<BossPhase>("runup");
  const [runupIndex, setRunupIndex] = useState(0);
  const runupIndexRef = useRef(0);
  const [lane, setLane] = useState(1);
  const laneRef = useRef(1);
  const touchStart = useRef<number | null>(null);
  const [inventory, setInventory] = useState<Inventory>(INITIAL_INVENTORY);
  const inventoryRef = useRef<Inventory>(INITIAL_INVENTORY);
  const [bossHealth, setBossHealth] = useState(Math.max(0, BOSS_CONFIG.maxHealth));
  const bossHealthRef = useRef(BOSS_CONFIG.maxHealth);
  const [hearts, setHearts] = useState(Math.max(0, BOSS_CONFIG.lives));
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
  const [message, setMessage] = useState("Taakat ke pathar ikattha karo!");
  const attackTimeoutRef = useRef<number | undefined>(undefined);
  const effectTimeoutRef = useRef<number | undefined>(undefined);
  const loseTimeoutRef = useRef<number | undefined>(undefined);
  const winTimeoutRef = useRef<number | undefined>(undefined);

  const moveLane = useCallback((direction: number) => {
    if (phase !== "runup") return;
    const nextLane = Math.max(0, Math.min(BOSS_CONFIG.laneCount - 1, laneRef.current + direction));
    laneRef.current = nextLane;
    setLane(nextLane);
    playSound("step");
  }, [phase]);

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
      const index = runupIndexRef.current;
      if (index >= BOSS_CONFIG.totalStones) return;
      const targetLane = index % BOSS_CONFIG.laneCount;
      const element = ELEMENTS[index % ELEMENTS.length];
      if (!element) return;
      if (laneRef.current === targetLane) {
        const nextInventory = { ...inventoryRef.current, [element]: inventoryRef.current[element] + 1 };
        inventoryRef.current = nextInventory;
        setInventory(nextInventory);
        setMessage(`${elementIcon[element]} ${elementLabel[element]} stone mil gaya!`);
        playSound("win");
      } else {
        setMessage("Stone chhoot gaya—agli lane pakdo!");
      }
      const nextIndex = index + 1;
      runupIndexRef.current = nextIndex;
      setRunupIndex(nextIndex);
      if (nextIndex >= BOSS_CONFIG.totalStones) {
        setPhase("review");
        const total = Object.values(inventoryRef.current).reduce((sum, count) => sum + count, 0);
        setMessage(total >= 5 ? "Pathar tayyar hain—ab villain se bhido!" : "Fight ke liye kam se kam 5 pathar chahiye.");
      }
    }, BOSS_CONFIG.runupStepMs);
    return () => window.clearInterval(timer);
  }, [phase]);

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
  const targetLane = runupIndex % BOSS_CONFIG.laneCount;
  const targetElement = ELEMENTS[runupIndex % ELEMENTS.length] ?? "fire";
  const runupPercent = Math.min(100, (runupIndex / BOSS_CONFIG.totalStones) * 100);

  const retryRunup = () => {
    inventoryRef.current = INITIAL_INVENTORY;
    runupIndexRef.current = 0;
    laneRef.current = 1;
    setInventory(INITIAL_INVENTORY);
    setRunupIndex(0);
    setLane(1);
    setMessage("Taakat ke pathar ikattha karo!");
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
              <h3>{phase === "runup" ? "Demon ki taraf daudo" : "Pathar taiyaar hain"}</h3>
            </div>
            <strong>{runupIndex}<span> / {BOSS_CONFIG.totalStones}</span></strong>
          </div>
          <div className="boss-runup-progress" role="progressbar" aria-label="Collected stone run-up" aria-valuemin={0} aria-valuemax={BOSS_CONFIG.totalStones} aria-valuenow={runupIndex}>
            <span style={{ width: `${runupPercent}%` }} />
          </div>
          {phase === "runup" ? (
            <>
              <p className="boss-runup-prompt">{elementIcon[targetElement]} {elementLabel[targetElement]} stone · LANE {targetLane + 1}</p>
              <div
                className="boss-runup-track"
                aria-label="Three lanes on the run to the villain"
                onTouchStart={(event) => { touchStart.current = event.changedTouches[0]?.clientX ?? null; }}
                onTouchEnd={(event) => {
                  const start = touchStart.current;
                  const end = event.changedTouches[0]?.clientX;
                  touchStart.current = null;
                  if (start !== null && end !== undefined && Math.abs(end - start) > 28) moveLane(end < start ? -1 : 1);
                }}
              >
                {[0, 1, 2].map((laneIndex) => (
                  <div key={laneIndex} className={`boss-runup-lane${laneIndex === targetLane ? " boss-runup-lane-target" : ""}`}>
                    {laneIndex === targetLane ? <span className="boss-runup-stone">{elementIcon[targetElement]}</span> : null}
                    {laneIndex === lane ? <span className="boss-runup-hero">🏃</span> : null}
                  </div>
                ))}
              </div>
              <div className="boss-runup-controls">
                <Button variant="outline" className="touch-control" aria-label="Move left" onClick={() => moveLane(-1)}><ArrowLeft /></Button>
                <span>Swipe ya ← → se lane badlo</span>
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
            <div className="boss-stone-counts boss-stone-counts-compact" aria-live="polite">
              {ELEMENTS.map((element) => <span key={element}>{elementIcon[element]} {inventory[element]}</span>)}
            </div>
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