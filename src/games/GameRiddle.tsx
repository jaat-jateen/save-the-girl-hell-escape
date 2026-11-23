import { useEffect, useRef, useState } from "react";
import { Check, Flame } from "lucide-react";

import { RIDDLE_CONFIG, RIDDLE_COUNT } from "@/config";
import { Button } from "@/components/ui/button";
import { getRiddleRound, type Riddle } from "@/games/gameLogic";
import { playSound } from "@/games/audio";
import type { GameProps } from "@/games/types";

export default function GameRiddle({ onWin, onLose }: GameProps) {
  const [questions, setQuestions] = useState<Riddle[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    setQuestions(getRiddleRound());
    return () => {
      if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const question = questions[questionIndex];
  const answer = (choiceIndex: number) => {
    if (!question || selected !== null) return;
    setSelected(choiceIndex);
    const correct = choiceIndex === question.answer;
    setIsCorrect(correct);
    if (correct) playSound("win");
    else {
      playSound("lose");
      timeoutRef.current = window.setTimeout(onLose, RIDDLE_CONFIG.wrongAnswerPauseMs);
    }
  };

  const continueRound = () => {
    if (questionIndex === RIDDLE_COUNT - 1) {
      onWin();
      return;
    }
    setQuestionIndex((current) => current + 1);
    setSelected(null);
    setIsCorrect(false);
  };

  if (!question) return <section className="game-shell" aria-live="polite"><p className="eyebrow">Preparing the riddles…</p></section>;

  return (
    <section className="game-shell riddle-game" aria-label="Hell riddle game">
      <div className="game-topline">
        <div>
          <span className="eyebrow">LOCK 03 · THE RIDDLE SEAL</span>
          <h2 className="game-heading">Outwit the demon</h2>
        </div>
        <span className="stage-badge">{String(questionIndex + 1).padStart(2, "0")} / {RIDDLE_COUNT}</span>
      </div>
      <div className="riddle-mark"><Flame aria-hidden="true" /><span>SAWAL {questionIndex + 1}</span></div>
      <p className="riddle-question">{question.question}</p>
      <div className="riddle-options">
        {question.choices.map((choice, index) => {
          const isSelected = selected === index;
          const status = selected === null ? "" : isSelected ? (isCorrect ? " riddle-option-correct" : " riddle-option-wrong") : "";
          return (
            <Button
              key={`${question.question}-${choice}`}
              variant="outline"
              className={`riddle-option${status}`}
              disabled={selected !== null}
              onClick={() => answer(index)}
            >
              <span className="riddle-letter">{String.fromCharCode(65 + index)}</span>
              <span>{choice}</span>
              {isSelected && isCorrect ? <Check aria-hidden="true" /> : null}
            </Button>
          );
        })}
      </div>
      {selected !== null && isCorrect ? (
        <div className="riddle-feedback" role="status">
          <span>Bilkul sahi — agla sawal?</span>
          <Button onClick={continueRound}>{questionIndex === RIDDLE_COUNT - 1 ? "Unlock the seal" : "Agla sawal"}</Button>
        </div>
      ) : null}
    </section>
  );
}