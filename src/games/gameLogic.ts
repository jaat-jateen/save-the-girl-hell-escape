import { BOSS_CONFIG, LOCKS, MAZE_CONFIG, MEMORY_ICONS, MEMORY_STAGES, RIDDLES, RIDDLE_COUNT } from "@/config";

export type LockIndex = 0 | 1 | 2 | 3;
export type Riddle = (typeof RIDDLES)[number];
export type BossElement = "fire" | "ice" | "wind";
export type BossPosture = "open" | "shield" | "teleport";
export type BossStrikeReaction = "burn" | "freeze" | "push" | "blocked" | "escaped";
export type BossStonePlanItem = { element: BossElement; lane: number };
export type MazePoint = { row: number; col: number };
export type MazeTileKind = "wall" | "path" | "start" | "exit" | "trap" | "checkpoint";
export type MazeCell = { kind: MazeTileKind; checkpointNumber?: number };
export type ParsedMaze = {
  rows: number;
  cols: number;
  grid: MazeCell[][];
  start: MazePoint;
  exit: MazePoint;
  checkpoints: Record<number, MazePoint>;
};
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

/** Parses an ASCII maze layout into cells, start/exit coordinates, and numbered checkpoints. */
export function parseMazeLayout(layout: readonly string[] = MAZE_CONFIG.layout): ParsedMaze {
  let start: MazePoint | null = null;
  let exit: MazePoint | null = null;
  const checkpoints: Record<number, MazePoint> = {};

  const grid: MazeCell[][] = layout.map((line, row) =>
    [...line].map((char, col) => {
      if (char === "#") return { kind: "wall" };
      if (char === "S") {
        start = { row, col };
        return { kind: "start" };
      }
      if (char === "E") {
        exit = { row, col };
        return { kind: "exit" };
      }
      if (char === "T") return { kind: "trap" };
      const cp = Number(char);
      if (Number.isInteger(cp) && cp >= 1) {
        checkpoints[cp] = { row, col };
        return { kind: "checkpoint", checkpointNumber: cp };
      }
      return { kind: "path" };
    }),
  );

  if (!start || !exit) throw new RangeError("Maze layout must define both Start (S) and Exit (E).");
  return {
    rows: grid.length,
    cols: grid[0]?.length ?? 0,
    grid,
    start,
    exit,
    checkpoints,
  };
}

export function canStepMaze(maze: ParsedMaze, row: number, col: number): boolean {
  const cell = maze.grid[row]?.[col];
  return Boolean(cell && cell.kind !== "wall");
}

/** Computes shortest trap-free path between two points in the maze, or null if unreachable. */
export function findSafeMazePath(maze: ParsedMaze, from: MazePoint, to: MazePoint): MazePoint[] | null {
  const key = (point: MazePoint) => `${point.row},${point.col}`;
  const queue: MazePoint[][] = [[from]];
  const visited = new Set<string>([key(from)]);
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1]!;
    if (current.row === to.row && current.col === to.col) return path;

    for (const [dr, dc] of dirs) {
      const nextRow = current.row + dr;
      const nextCol = current.col + dc;
      const cell = maze.grid[nextRow]?.[nextCol];
      if (!cell || cell.kind === "wall" || cell.kind === "trap") continue;
      const nextPoint = { row: nextRow, col: nextCol };
      const nextKey = key(nextPoint);
      if (visited.has(nextKey)) continue;
      visited.add(nextKey);
      queue.push([...path, nextPoint]);
    }
  }
  return null;
}