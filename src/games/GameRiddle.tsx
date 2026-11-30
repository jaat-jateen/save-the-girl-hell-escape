import { useEffect, useRef, useState } from "react";
import { Check, Flame } from "lucide-react";

import { RIDDLE_CONFIG, RIDDLE_COUNT } from "@/config";
import { Button } from "@/components/ui/button";
import { getRiddleRound, type Riddle } from "@/games/gameLogic";
import { playSound } from "@/games/audio";
import type { GameProps } from "@/games/types";
import { useInstantPress } from "@/games/useInstantPress";

export default function GameRiddle({ onWin, onLose }: GameProps) {
  const [questions, setQuestions] = useState<Riddle[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [loseCountdownSec, setLoseCountdownSec] = useState<number | null>(null);
  const loseTimeoutRef = useRef<number | undefined>(undefined);
  const countdownIntervalRef = useRef<number | undefined>(undefined);
  const bindPress = useInstantPress();

  useEffect(() => {
    setQuestions(getRiddleRound());
    return () => {
      if (loseTimeoutRef.current !== undefined) window.clearTimeout(loseTimeoutRef.current);
      if (countdownIntervalRef.current !== undefined) window.clearInterval(countdownIntervalRef.current);
    };
  }, []);

  const question = questions[questionIndex];
  const answer = (choiceIndex: number) => {
    if (!question || selected !== null) return;
    setSelected(choiceIndex);
    const correct = choiceIndex === question.answer;
    setIsCorrect(correct);
    if (correct) {
      playSound("win");
      return;
    }

    playSound("lose");
    const totalSeconds = Math.ceil(RIDDLE_CONFIG.wrongAnswerPauseMs / 1000);
    setLoseCountdownSec(totalSeconds);
    countdownIntervalRef.current = window.setInterval(() => {
      setLoseCountdownSec((prev) => (prev !== null && prev > 1 ? prev - 1 : prev));
    }, 1000);
    loseTimeoutRef.current = window.setTimeout(() => {
      if (countdownIntervalRef.current !== undefined) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = undefined;
      }
      onLose();
    }, RIDDLE_CONFIG.wrongAnswerPauseMs);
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
          const status = selected === null ? "" : index === question.answer ? " riddle-option-correct" : isSelected ? " riddle-option-wrong" : "";
          return (
            <Button
              key={`${question.question}-${choice}`}
              variant="outline"
              className={`riddle-option${status}`}
              disabled={selected !== null}
              aria-pressed={isSelected}
              {...bindPress(() => answer(index), selected !== null)}
            >
              <span className="riddle-letter">{String.fromCharCode(65 + index)}</span>
              <span>{choice}</span>
              {index === question.answer && selected !== null ? <Check aria-hidden="true" /> : null}
            </Button>
          );
        })}
      </div>
      {selected !== null ? (
        <div className={`riddle-explanation${isCorrect ? " riddle-explanation-right" : " riddle-explanation-wrong"}`} role="status">
          <div>
            <strong>{isCorrect ? "Bilkul sahi!" : "Yeh jawab nahi — sahi jawab:"}</strong>
            {!isCorrect ? <span className="riddle-answer">{question.choices[question.answer]}</span> : null}
            <p>{question.explanation}</p>
          </div>
          {isCorrect ? (
            <Button onClick={continueRound}>{questionIndex === RIDDLE_COUNT - 1 ? "Unlock the seal" : "Agla sawal"}</Button>
          ) : (
            <span className="riddle-countdown">Game over in {loseCountdownSec ?? 5}s…</span>
          )}
        </div>
      ) : null}
    </section>
  );
}