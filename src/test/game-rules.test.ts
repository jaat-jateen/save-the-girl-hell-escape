import { describe, expect, it } from "vitest";

import { LOCKS, MEMORY_STAGES, RIDDLE_COUNT, RIDDLES } from "@/config";
import { canPlayLock, createMemoryDeck, getNextLockIndex, getRiddleRound } from "@/games/gameLogic";

describe("Save the Girl rules", () => {
  it("keeps lock challenges in strict order", () => {
    const fresh = [false, false, false, false];
    expect(LOCKS).toHaveLength(4);
    expect(getNextLockIndex(fresh)).toBe(0);
    expect(canPlayLock(fresh, 0)).toBe(true);
    expect(canPlayLock(fresh, 1)).toBe(false);
    expect(getNextLockIndex([true, false, false, false])).toBe(1);
    expect(canPlayLock([true, false, false, false], 1)).toBe(true);
    expect(getNextLockIndex([true, true, true, true])).toBe(4);
  });

  it("starts every riddle attempt with exactly three distinct questions", () => {
    const round = getRiddleRound();
    expect(RIDDLES.length).toBeGreaterThanOrEqual(20);
    expect(round).toHaveLength(RIDDLE_COUNT);
    expect(new Set(round.map((riddle) => riddle.question)).size).toBe(3);
  });

  it("builds 24 cards with the requested pair, triplet, and quad counts", () => {
    MEMORY_STAGES.forEach((stage, stageIndex) => {
      const deck = createMemoryDeck(stageIndex, () => 0.37);
      const frequencies = new Map<string, number>();
      deck.forEach((card) => frequencies.set(card.pairKey, (frequencies.get(card.pairKey) ?? 0) + 1));
      expect(deck).toHaveLength(24);
      expect(frequencies.size).toBe(stage.iconCount);
      expect([...frequencies.values()].every((count) => count === stage.matchSize)).toBe(true);
    });
  });
});