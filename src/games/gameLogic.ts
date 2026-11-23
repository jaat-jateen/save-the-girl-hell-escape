import { LOCKS, MEMORY_ICONS, MEMORY_STAGES, RIDDLES, RIDDLE_COUNT } from "@/config";

export type LockIndex = 0 | 1 | 2 | 3;
export type Riddle = (typeof RIDDLES)[number];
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