import { describe, expect, it } from "vitest";

import { BOSS_CONFIG, BULLET_CONFIG, LOCKS, MAZE_CONFIG, MEMORY_STAGES, RIDDLE_COUNT, RIDDLES } from "@/config";
import { canPlayLock, createBossStonePlan, createMemoryDeck, didBulletHit, findSafeMazePath, getNextLockIndex, getRiddleRound, parseMazeLayout, resolveBossStrike } from "@/games/gameLogic";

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

  it("includes a readable explanation for every riddle answer", () => {
    expect(RIDDLES).toHaveLength(24);
    expect(RIDDLES.every((riddle) => riddle.explanation.trim().length > 0)).toBe(true);
  });

  it("only accepts shots inside the small configured center window", () => {
    const tightestWindow = BULLET_CONFIG.hitWindowByLock[3];
    expect(tightestWindow).toBe(1.3);
    expect(didBulletHit(50, 51, tightestWindow)).toBe(true);
    expect(didBulletHit(50, 53, tightestWindow)).toBe(false);
  });

  it("keeps the final boss at 30 stones, 100 health, and 20 damage per hit", () => {
    expect(BOSS_CONFIG.totalStones).toBe(30);
    expect(BOSS_CONFIG.stonesPerElement).toBe(10);
    expect(BOSS_CONFIG.maxHealth).toBe(100);
    expect(BOSS_CONFIG.damagePerHit).toBe(20);
    expect(BOSS_CONFIG.minimumStonesToFight).toBe(5);
    expect(BOSS_CONFIG.maxHealth / BOSS_CONFIG.damagePerHit).toBe(5);
  });

  it("creates a balanced 30-stone drop plan with smooth single-lane steps", () => {
    const plan = createBossStonePlan(BOSS_CONFIG.totalStones, BOSS_CONFIG.laneCount, () => 0.42);
    expect(plan).toHaveLength(BOSS_CONFIG.totalStones);
    const counts = { fire: 0, ice: 0, wind: 0 };
    plan.forEach((stone, index) => {
      counts[stone.element] += 1;
      expect(stone.lane).toBeGreaterThanOrEqual(0);
      expect(stone.lane).toBeLessThan(BOSS_CONFIG.laneCount);
      if (index > 0) {
        expect(Math.abs(stone.lane - plan[index - 1]!.lane)).toBeLessThanOrEqual(1);
      }
    });
    expect(counts).toEqual({
      fire: BOSS_CONFIG.stonesPerElement,
      ice: BOSS_CONFIG.stonesPerElement,
      wind: BOSS_CONFIG.stonesPerElement,
    });
  });

  it("connects start through all 8 maze checkpoints to the exit without traps", () => {
    const maze = parseMazeLayout(MAZE_CONFIG.layout);
    const waypoints = [
      maze.start,
      ...Array.from({ length: MAZE_CONFIG.totalCuts }, (_, index) => maze.checkpoints[index + 1]!),
      maze.exit,
    ];
    expect(Object.keys(maze.checkpoints)).toHaveLength(MAZE_CONFIG.totalCuts);
    for (let index = 0; index < waypoints.length - 1; index += 1) {
      const segment = findSafeMazePath(maze, waypoints[index]!, waypoints[index + 1]!);
      expect(segment).not.toBeNull();
    }
  });

  it("lets wind break the shield while fire and ice need an opening", () => {
    expect(resolveBossStrike("shield", "wind")).toEqual({ hit: true, reaction: "push" });
    expect(resolveBossStrike("shield", "fire")).toEqual({ hit: false, reaction: "blocked" });
    expect(resolveBossStrike("shield", "ice")).toEqual({ hit: false, reaction: "blocked" });
    expect(resolveBossStrike("teleport", "fire")).toEqual({ hit: false, reaction: "escaped" });
    expect(resolveBossStrike("open", "fire")).toEqual({ hit: true, reaction: "burn" });
    expect(resolveBossStrike("open", "ice")).toEqual({ hit: true, reaction: "freeze" });
    expect(resolveBossStrike("open", "wind")).toEqual({ hit: true, reaction: "push" });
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