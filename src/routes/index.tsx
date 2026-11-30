import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Heart, LockKeyhole, Sparkles } from "lucide-react";

import { GAME_TAUNT, GAME_TAUNT_SUB, GIRL_LINES, LOCKS, SAVE_KEY } from "@/config";
import { Button } from "@/components/ui/button";
import BulletMoment from "@/games/BulletMoment";
import GameBoss from "@/games/GameBoss";
import GameMaze from "@/games/GameMaze";
import GameMemory from "@/games/GameMemory";
import GameRiddle from "@/games/GameRiddle";
import { canPlayLock, getNextLockIndex, type LockIndex } from "@/games/gameLogic";
import { playSound } from "@/games/audio";

type Screen = "title" | "hub" | "playing" | "bullet" | "gameover" | "ending";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Save the Girl — Hell Escape" },
      { name: "description", content: "Break four hellish locks, beat four trials, and bring her home in Save the Girl." },
      { property: "og:title", content: "Save the Girl — Hell Escape" },
      { property: "og:description", content: "Four locks. Four trials. One chance to save her." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [screen, setScreen] = useState<Screen>("title");
  const [brokenLocks, setBrokenLocks] = useState<boolean[]>([false, false, false, false]);
  const [storageReady, setStorageReady] = useState(false);
  const [currentLock, setCurrentLock] = useState<LockIndex>(0);
  const [gameAttempt, setGameAttempt] = useState(0);
  const [dialogue, setDialogue] = useState("");
  const [devTunnelOpen, setDevTunnelOpen] = useState(false);
  const [devMemoryStage, setDevMemoryStage] = useState(0);
  const [devBossPhase, setDevBossPhase] = useState<"runup" | "fight">("runup");
  const nextLock = useMemo(() => getNextLockIndex(brokenLocks), [brokenLocks]);
  const hasProgress = brokenLocks.some(Boolean);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          let unlockedCount = 0;
          for (let index = 0; index < LOCKS.length; index += 1) {
            if (parsed[index] === true && unlockedCount === index) unlockedCount += 1;
            else break;
          }
          setBrokenLocks(LOCKS.map((_, index) => index < unlockedCount));
        }
      }
    } catch {
      window.localStorage.removeItem(SAVE_KEY);
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(brokenLocks));
    } catch {
      // The game remains playable if the browser blocks local storage.
    }
  }, [brokenLocks, storageReady]);

  const startFresh = () => {
    playSound("click");
    setBrokenLocks(LOCKS.map(() => false));
    setCurrentLock(0);
    setGameAttempt(0);
    setScreen("hub");
  };

  const continueGame = () => {
    playSound("click");
    setScreen(nextLock === LOCKS.length ? "ending" : "hub");
  };

  const beginLock = (index: number) => {
    if (!canPlayLock(brokenLocks, index) || index >= LOCKS.length) return;
    playSound("click");
    setDevMemoryStage(0);
    setDevBossPhase("runup");
    setCurrentLock(index as LockIndex);
    setGameAttempt((attempt) => attempt + 1);
    setScreen("playing");
  };

  const gameWon = useCallback(() => {
    setScreen("bullet");
  }, []);

  const gameLost = useCallback(() => {
    setScreen("gameover");
  }, []);

  const lockBroken = useCallback(() => {
    setBrokenLocks((current) => current.map((isBroken, index) => isBroken || index === currentLock));
    if (currentLock === 3) {
      setScreen("ending");
    } else {
      const line = GIRL_LINES[currentLock];
      if (line) setDialogue(line);
      setScreen("hub");
    }
  }, [currentLock]);

  const replayGame = useCallback(() => {
    setGameAttempt((attempt) => attempt + 1);
    setScreen("playing");
  }, []);

  const devJumpToGame = (lockIndex: LockIndex, options?: { memoryStage?: number; bossPhase?: "runup" | "fight" }) => {
    setDialogue("");
    setDevMemoryStage(options?.memoryStage ?? 0);
    setDevBossPhase(options?.bossPhase ?? "runup");
    setCurrentLock(lockIndex);
    setGameAttempt((attempt) => attempt + 1);
    setScreen("playing");
  };

  const devJumpToBullet = (lockIndex: LockIndex) => {
    setDialogue("");
    setCurrentLock(lockIndex);
    setScreen("bullet");
  };

  const game = currentLock === 0
    ? <GameMaze key={`maze-${gameAttempt}`} onWin={gameWon} onLose={gameLost} />
    : currentLock === 1
      ? <GameMemory key={`memory-${gameAttempt}-${devMemoryStage}`} initialStage={devMemoryStage} onWin={gameWon} onLose={gameLost} />
      : currentLock === 2
        ? <GameRiddle key={`riddle-${gameAttempt}`} onWin={gameWon} onLose={gameLost} />
        : <GameBoss key={`boss-${gameAttempt}-${devBossPhase}`} initialPhase={devBossPhase} onWin={gameWon} onLose={gameLost} />;

  return (
    <main className="game-app">
      <div className="ember-field" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => (
          <span key={index} style={{ left: `${(index * 47 + 11) % 100}%`, top: `${(index * 61 + 9) % 94}%`, animationDelay: `${(index % 6) * -0.8}s` }} />
        ))}
      </div>
      {screen === "title" ? (
        <section className="title-screen screen-width">
          <p className="production-mark"><Sparkles aria-hidden="true" /> HELL ESCAPE EDITION</p>
          <div className="title-art" aria-hidden="true">
            <div className="title-smoke" />
            <div className="title-cage">
              <span className="title-girl">👸🏻</span>
              <span className="title-cage-bars" />
              <span className="title-cage-lock">🔒</span>
            </div>
            <span className="title-flame title-flame-left">🔥</span>
            <span className="title-flame title-flame-right">🔥</span>
          </div>
          <div className="title-copy">
            <span className="eyebrow">FOUR LOCKS · FOUR TRIALS · ONE RESCUE</span>
            <h1>SAVE <span>THE GIRL</span></h1>
            <p className="title-intro">The villain has locked her inside a cage with four locks. Beat each trial, break each lock, and bring her home.</p>
            <div className="title-actions">
              <Button className="primary-action" onClick={startFresh}>Start the rescue <ChevronRight /></Button>
              {storageReady && hasProgress ? <Button variant="outline" className="continue-action" onClick={continueGame}>Continue your rescue</Button> : null}
            </div>
            <p className="title-footnote"><Heart aria-hidden="true" /> Your progress stays on this device</p>
          </div>
        </section>
      ) : null}

      {screen === "hub" ? (
        <section className="hub-screen screen-width">
          <div className="hub-topline">
            <div>
              <p className="eyebrow">THE INFERNO · RESCUE MAP</p>
              <h1 className="hub-title">Break the seals</h1>
            </div>
            <span className="progress-count">{brokenLocks.filter(Boolean).length}<span> / 4</span></span>
          </div>
          <p className="hub-instruction">LOCK {Math.min(nextLock + 1, 4)} OF 4 <span>— face them in order</span></p>

          <div className="cage-scene">
            <div className="cage-flare" aria-hidden="true" />
            <div className="cage" aria-label="The girl is trapped in a cage">
              <div className="cage-arch" />
              <div className="cage-girl">👸🏻</div>
              <div className="cage-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
              <div className="cage-base" />
            </div>
            <p className="cage-caption">SHE'S STILL IN THERE</p>
          </div>

          <div className="locks-row" aria-label="Four sequential locks">
            {LOCKS.map((lock, index) => {
              const isBroken = brokenLocks[index] === true;
              const isCurrent = index === nextLock;
              return (
                <Button
                  key={lock.name}
                  type="button"
                  variant="outline"
                  className={`lock-tile${isBroken ? " lock-tile-broken" : ""}${isCurrent ? " lock-tile-current" : ""}`}
                  disabled={!isCurrent}
                  onClick={() => beginLock(index)}
                  aria-label={`${isBroken ? "Broken" : isCurrent ? "Play" : "Locked"}: lock ${index + 1}, ${lock.game}`}
                >
                  <span className="lock-number">0{index + 1}</span>
                  <span className="lock-glyph">{isBroken ? "✓" : <LockKeyhole aria-hidden="true" />}</span>
                  <span className="lock-label">{lock.game}</span>
                  <span className="lock-state">{isBroken ? "BROKEN" : isCurrent ? "YOUR MOVE" : "LOCKED"}</span>
                </Button>
              );
            })}
          </div>
          <p className="order-note"><span>01</span> → <span>02</span> → <span>03</span> → <span>04</span> <i>no skipping the line</i></p>

          {dialogue ? (
            <div className="dialogue-backdrop">
              <section className="girl-dialogue" role="dialog" aria-modal="true" aria-label="The girl speaks">
                <span className="dialogue-avatar">👸🏻</span>
                <p className="eyebrow">A VOICE FROM THE CAGE</p>
                <p className="dialogue-line">“{dialogue}”</p>
                <Button onClick={() => setDialogue("")}>Keep going <ChevronRight /></Button>
              </section>
            </div>
          ) : null}
        </section>
      ) : null}

      {screen === "playing" ? (
        <section className="play-screen screen-width">
          <Button variant="ghost" className="back-button" onClick={() => setScreen("hub")}><ArrowLeft /> Escape to the map</Button>
          {game}
        </section>
      ) : null}

      {screen === "bullet" ? (
        <section className="play-screen screen-width">
          <BulletMoment lockIndex={currentLock} onHit={lockBroken} onMiss={replayGame} />
        </section>
      ) : null}

      {screen === "gameover" ? (
        <section className="result-screen screen-width">
          <div className="result-icon" aria-hidden="true">💀</div>
          <p className="eyebrow">THE DEMON LAUGHS</p>
          <h1>{GAME_TAUNT}</h1>
          <p className="result-subtaunt">{GAME_TAUNT_SUB}</p>
          <p className="result-copy">The lock is still waiting. Give it another shot.</p>
          <Button className="primary-action" onClick={replayGame}>Retry this game <ChevronRight /></Button>
          <Button variant="ghost" className="map-return" onClick={() => setScreen("hub")}>Return to the map</Button>
        </section>
      ) : null}

      {screen === "ending" ? (
        <section className="ending-screen screen-width">
          <div className="confetti-field" aria-hidden="true">
            {Array.from({ length: 34 }, (_, index) => <i key={index} className={`confetti confetti-${index % 4}`} style={{ left: `${(index * 37 + 5) % 100}%`, animationDelay: `${(index % 9) * -0.3}s` }} />)}
          </div>
          <p className="eyebrow">THE CAGE IS OPEN</p>
          <div className="free-girl" aria-hidden="true"><span>👸🏻</span><Sparkles /><Heart /></div>
          <h1>Tumne bacha liya!</h1>
          <p className="ending-copy">Chaar taale toot gaye. Ab woh azaad hai — aur tum dono ghar jaa sakte ho.</p>
          <div className="ending-ribbon"><span>4</span> LOCKS BROKEN <span>♥</span></div>
          <Button className="primary-action" onClick={startFresh}>Play again <ChevronRight /></Button>
        </section>
      ) : null}

      {import.meta.env.DEV ? (
        <aside className="dev-tunnel" aria-label="Developer test tunnel">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="dev-tunnel-toggle"
            onClick={() => setDevTunnelOpen((open) => !open)}
          >
            {devTunnelOpen ? "Close Dev Tunnel" : "Dev Tunnel"}
          </Button>
          {devTunnelOpen ? (
            <div className="dev-tunnel-panel">
              <div className="dev-tunnel-group">
                <span>GAMES</span>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(0)}>1. Maze</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(2)}>3. Riddle</Button>
              </div>
              <div className="dev-tunnel-group">
                <span>G2 PARTS</span>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(1, { memoryStage: 0 })}>2.1 Pairs</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(1, { memoryStage: 1 })}>2.2 Triplets</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(1, { memoryStage: 2 })}>2.3 Quads</Button>
              </div>
              <div className="dev-tunnel-group">
                <span>G4 PARTS</span>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(3, { bossPhase: "runup" })}>4.1 Stones</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => devJumpToGame(3, { bossPhase: "fight" })}>4.2 Boss Fight</Button>
              </div>
              <div className="dev-tunnel-group">
                <span>BULLET</span>
                {([0, 1, 2, 3] as const).map((lockIdx) => (
                  <Button key={lockIdx} type="button" variant="outline" size="sm" onClick={() => devJumpToBullet(lockIdx)}>
                    L{lockIdx + 1} Shot
                  </Button>
                ))}
              </div>
              <div className="dev-tunnel-group">
                <span>SCREENS</span>
                <Button type="button" variant="outline" size="sm" onClick={() => { setDialogue(""); setScreen("title"); }}>Title</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setDialogue(""); setScreen("hub"); }}>Hub</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setDialogue(""); setScreen("gameover"); }}>Game Over</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setDialogue(""); setScreen("ending"); }}>Ending</Button>
                <Button type="button" variant="outline" size="sm" onClick={startFresh}>Reset 0/4</Button>
              </div>
            </div>
          ) : null}
        </aside>
      ) : null}
    </main>
  );
}
