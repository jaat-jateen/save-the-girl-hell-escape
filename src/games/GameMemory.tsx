import { useEffect, useRef, useState } from "react";

import { MEMORY_CONFIG, MEMORY_STAGES } from "@/config";
import { Button } from "@/components/ui/button";
import { createMemoryDeck, type MemoryCard } from "@/games/gameLogic";
import { playSound } from "@/games/audio";
import type { GameProps } from "@/games/types";
import { useInstantPress } from "@/games/useInstantPress";

type GameMemoryProps = GameProps & { initialStage?: number };

export default function GameMemory({ onWin, onLose: _onLose, initialStage = 0 }: GameMemoryProps) {
  const [stageIndex, setStageIndex] = useState(
    Math.max(0, Math.min(MEMORY_STAGES.length - 1, initialStage)),
  );
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const timeoutRef = useRef<number | undefined>(undefined);
  const bindPress = useInstantPress();
  const stage = MEMORY_STAGES[stageIndex];

  useEffect(() => {
    setCards(createMemoryDeck(stageIndex));
    setRevealed([]);
    setMatched([]);
    setBusy(false);
    return () => {
      if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    };
  }, [stageIndex]);

  const flip = (card: MemoryCard) => {
    if (!stage || busy || matched.includes(card.id) || revealed.includes(card.id)) return;
    playSound("flip");
    const nextRevealed = [...revealed, card.id];
    setRevealed(nextRevealed);
    if (nextRevealed.length !== stage.matchSize) return;

    setBusy(true);
    const selected = nextRevealed.map((id) => cards.find((item) => item.id === id));
    const firstKey = selected[0]?.pairKey;
    if (firstKey && selected.every((item) => item?.pairKey === firstKey)) {
      const nextMatched = [...matched, ...nextRevealed];
      setMatched(nextMatched);
      playSound("win");
      timeoutRef.current = window.setTimeout(() => {
        setRevealed([]);
        setBusy(false);
        if (nextMatched.length === cards.length) {
          if (stageIndex === MEMORY_STAGES.length - 1) onWin();
          else setStageIndex((current) => current + 1);
        }
      }, MEMORY_CONFIG.matchPauseMs);
    } else {
      timeoutRef.current = window.setTimeout(() => {
        setRevealed([]);
        setBusy(false);
      }, MEMORY_CONFIG.mismatchRevealMs);
    }
  };

  if (!stage) return null;
  const found = Math.floor(matched.length / stage.matchSize);

  return (
    <section className="game-shell memory-game" aria-label="Memory card game">
      <div className="game-topline">
        <div>
          <span className="eyebrow">LOCK 02 · THE MEMORY SEAL</span>
          <h2 className="game-heading">Hell remembers</h2>
        </div>
        <span className="stage-badge">STAGE {stageIndex + 1} / 3</span>
      </div>
      <div className="memory-stage-row">
        <span>{stage.label} · {stage.matchSize} OF A KIND</span>
        <span>{found} / {stage.iconCount} MATCHED</span>
      </div>
      <div className="memory-grid">
        {cards.map((card) => {
          const isFaceUp = revealed.includes(card.id) || matched.includes(card.id);
          return (
            <Button
              key={card.id}
              type="button"
              variant="outline"
              className={`memory-card${isFaceUp ? " memory-card-open" : ""}${matched.includes(card.id) ? " memory-card-matched" : ""}`}
              aria-label={isFaceUp ? `${card.icon} ${card.label}` : "Reveal card"}
              aria-pressed={isFaceUp}
              disabled={busy || matched.includes(card.id)}
              {...bindPress(() => flip(card), busy || matched.includes(card.id) || revealed.includes(card.id))}
            >
              {isFaceUp ? (
                <span className="memory-face">
                  <span className="memory-emoji">{card.icon}</span>
                  <span className="memory-label">{card.label}</span>
                </span>
              ) : <span className="memory-back">HELL<br />ESCAPE</span>}
            </Button>
          );
        })}
      </div>
      <p className="memory-caption">{stage.matchSize === 2 ? "Find matching pairs." : `Find groups of ${stage.matchSize}.`}</p>
    </section>
  );
}