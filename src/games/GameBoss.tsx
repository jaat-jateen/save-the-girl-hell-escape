import { useState } from "react";
import { ShieldAlert, Swords } from "lucide-react";

import { Button } from "@/components/ui/button";
import { playSound } from "@/games/audio";
import type { GameProps } from "@/games/types";

export default function GameBoss({ onWin, onLose }: GameProps) {
  const [result, setResult] = useState<"win" | "lose" | null>(null);

  return (
    <section className="game-shell boss-game" aria-label="Boss fight test controls">
      <div className="game-topline">
        <div>
          <span className="eyebrow">LOCK 04 · THE DEMON LORD</span>
          <h2 className="game-heading">Face the final boss</h2>
        </div>
        <span className="stage-badge">FINAL ROUND</span>
      </div>
      <div className="boss-portrait" aria-hidden="true"><span>👹</span><span className="boss-sigil">✦</span></div>
      <p className="boss-copy">The last lock answers only to courage.</p>
      <div className="boss-controls">
        <Button onClick={() => { setResult("win"); playSound("win"); onWin(); }}><Swords /> Simulate Win</Button>
        <Button variant="outline" onClick={() => { setResult("lose"); playSound("lose"); onLose(); }}><ShieldAlert /> Simulate Lose</Button>
      </div>
      {result ? <p className="boss-result" role="status">{result === "win" ? "The demon falters." : "The demon strikes back."}</p> : null}
    </section>
  );
}