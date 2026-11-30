import { BOSS_CONFIG, LOCKS, MEMORY_ICONS, MEMORY_STAGES, RIDDLES, RIDDLE_COUNT } from "@/config";

export type LockIndex = 0 | 1 | 2 | 3;
export type Riddle = (typeof RIDDLES)[number];
export type BossElement = "fire" | "ice" | "wind";
export type BossPosture = "open" | "shield" | "teleport";
export type BossStrikeReaction = "burn" | "freeze" | "push" | "blocked" | "escaped";
export type BossStonePlanItem = { element: BossElement; lane: number };
export type MemoryCard = {
  id: number;
  icon: string;
  label: string;
  pairKey: string;
};

export function getNextLockIndex(brokenLocks: readonly boolean[]): number {
  const next = brokenLocks.findIndex((isBroken) => !isBroken);
  return next === -1 ? LOCKS.length : next;
}

export function canPlayLock(brokenLocks: readonly boolean[], lockIndex: number): boolean {
  return lockIndex === getNextLockIndex(brokenLocks) && lockIndex < LOCKS.length;
}

export function didBulletHit(position: number, target: number, hitWindow: number): boolean {
  return Number.isFinite(position) && Number.isFinite(target) && hitWindow >= 0 && Math.abs(position - target) <= hitWindow;
}

export function resolveBossStrike(posture: BossPosture, element: BossElement): { hit: boolean; reaction: BossStrikeReaction } {
  if (posture === "teleport") return { hit: false, reaction: "escaped" };
  if (posture === "shield" && element !== "wind") return { hit: false, reaction: "blocked" };
  if (element === "fire") return { hit: true, reaction: "burn" };
  if (element === "ice") return { hit: true, reaction: "freeze" };
  return { hit: true, reaction: "push" };
}

export function getRiddleRound(
  pool: readonly Riddle[] = RIDDLES,
  count = RIDDLE_COUNT,
  random: () => number = Math.random,
): Riddle[] {
  if (pool.length < count) throw new RangeError("The riddle pool is smaller than the round.");
  const shuffled = [...pool];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex]!, shuffled[index]!];
  }
  return shuffled.slice(0, count);
}

export function createMemoryDeck(stageIndex: number, random: () => number = Math.random): MemoryCard[] {
  const stage = MEMORY_STAGES[stageIndex];
  if (!stage) throw new RangeError("Unknown memory stage.");
  const chosenIcons = [...MEMORY_ICONS].sort(() => random() - 0.5).slice(0, stage.iconCount);
  const cards = chosenIcons.flatMap((item) =>
    Array.from({ length: stage.matchSize }, () => ({
      icon: item.icon,
      label: item.label,
      pairKey: item.label,
    })),
  );
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [cards[index], cards[swapIndex]] = [cards[swapIndex]!, cards[index]!];
  }
  return cards.map((card, id) => ({ ...card, id }));
}

/** Builds a balanced stone drop plan where consecutive stones stay within one lane step. */
export function createBossStonePlan(
  totalStones = BOSS_CONFIG.totalStones,
  laneCount = BOSS_CONFIG.laneCount,
  random: () => number = Math.random,
): BossStonePlanItem[] {
  const palette: BossElement[] = ["fire", "ice", "wind"];
  const elements = Array.from({ length: totalStones }, (_, index) => palette[index % palette.length]!);
  for (let index = elements.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [elements[index], elements[swapIndex]] = [elements[swapIndex]!, elements[index]!];
  }

  let currentLane = Math.floor(laneCount / 2);
  return elements.map((element, index) => {
    if (index > 0 && laneCount > 1) {
      const options = [currentLane - 1, currentLane, currentLane + 1].filter(
        (lane) => lane >= 0 && lane < laneCount,
      );
      currentLane = options[Math.floor(random() * options.length)] ?? currentLane;
    }
    return { element, lane: currentLane };
  });
}