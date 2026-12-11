export const runner = {
  laneWidth: 3.3,
  roadWidth: 10.8,
  carWidth: 1.86,
  carLength: 4.25,
  laneSeconds: 0.25,
  gestureResetSeconds: 0.12,
  reactionSeconds: 0.24,
  firstObstacle: 46,
  spawnAhead: 166,
  obstacleVisibleAhead: 146,
  coinVisibleAhead: 112,
  maneuverVisibleAhead: 58,
  coinReachX: 1.04,
  coinReachZ: 1.7,
  recycleBehind: 14,
  step: 1 / 120,
  maxFrame: 0.15,
  swipeThreshold: 26,
  countdownBeat: 850,
  crashDelay: 420,
  segmentLength: 48,
} as const;

export const lanes = [-1, 0, 1] as const;
export type Lane = (typeof lanes)[number];

export const obstacleSizes = {
  crate: { width: 1.32, length: 1.22 },
  cone: { width: 0.78, length: 0.78 },
  barrier: { width: 1.95, length: 0.8 },
  log: { width: 2.05, length: 0.8 },
  branch: { width: 1.8, length: 1.35 },
  boulder: { width: 1.9, length: 1.4 },
  scree: { width: 2.05, length: 1.65 },
  sandstone: { width: 1.88, length: 1.35 },
  desertStones: { width: 1.76, length: 1.45 },
  barrel: { width: 1.04, length: 1.04 },
  cargo: { width: 1.76, length: 1.38 },
  driftwood: { width: 2, length: 1.4 },
  ice: { width: 1.72, length: 1.32 },
  snowbank: { width: 1.98, length: 1.5 },
  frozenRock: { width: 1.9, length: 1.4 },
} as const;
export type ObstacleKind = keyof typeof obstacleSizes;
export const conventionalKinds = ['crate', 'cone', 'barrier'] as const satisfies readonly ObstacleKind[];

// gap and double interpolate over rampMeters. "complexity" unlocks longer patterns.
// Story shortens every Nth trail to two coins and keeps the others at three.
export type RunnerDifficultyProfile = {
  initialSpeed: number;
  maxSpeed: number;
  rampMeters: number;
  gap: readonly [number, number];
  double: readonly [number, number];
  complexity: readonly [number, number];
  coins: { chance: number } | { shortTrailEvery: number; wideTurnEvery: number };
  kinds: readonly ObstacleKind[];
  curve?: readonly EndlessStage[];
};

type EndlessStage = {
  meters: number; speed: number; gap: number; double: number; level: number;
  openRows: number; forkCoins: number;
};

export const endlessStages: readonly EndlessStage[] = [
  { meters: 0, speed: 25, gap: 29, double: 0.48, level: 2, openRows: 4, forkCoins: 0.78 },
  { meters: 500, speed: 32, gap: 26, double: 0.57, level: 3, openRows: 3.7, forkCoins: 0.76 },
  { meters: 1000, speed: 38, gap: 24, double: 0.65, level: 3.6, openRows: 3.4, forkCoins: 0.74 },
  { meters: 2000, speed: 43, gap: 22, double: 0.72, level: 4.3, openRows: 3, forkCoins: 0.69 },
  { meters: 3000, speed: 47, gap: 20, double: 0.79, level: 5, openRows: 2.8, forkCoins: 0.65 },
  { meters: 5000, speed: 51, gap: 18, double: 0.85, level: 6, openRows: 2.4, forkCoins: 0.59 },
  { meters: 10000, speed: 54, gap: 17, double: 0.91, level: 7, openRows: 2, forkCoins: 0.54 },
  { meters: 20000, speed: 54, gap: 16, double: 0.95, level: 8, openRows: 2, forkCoins: 0.5 },
];

export const infiniteDifficulty: RunnerDifficultyProfile = {
  initialSpeed: 25, maxSpeed: 54, rampMeters: 20000,
  gap: [29, 16], double: [0.48, 0.95], complexity: [2, 8], curve: endlessStages,
  coins: { chance: 0.64 }, kinds: conventionalKinds,
};

export function difficultyProgress(distance: number, difficulty: RunnerDifficultyProfile) {
  return Math.min(1, Math.max(0, distance / difficulty.rampMeters));
}

export function speedAt(distance: number, difficulty = infiniteDifficulty) {
  if (difficulty.curve) {
    const index = curveEnd(distance, difficulty.curve);
    const from = difficulty.curve[index - 1];
    const to = difficulty.curve[index];
    return mix(from.speed, to.speed, curveProgress(distance, from, to));
  }
  const progress = difficultyProgress(distance, difficulty);
  return difficulty.initialSpeed + (difficulty.maxSpeed - difficulty.initialSpeed) * progress;
}

function mix(from: number, to: number, fraction: number) {
  return from + (to - from) * fraction;
}

function curveEnd(distance: number, stages: readonly EndlessStage[]) {
  let index = 1;
  while (index < stages.length - 1 && distance >= stages[index].meters) index++;
  return index;
}

function curveProgress(distance: number, from: EndlessStage, to: EndlessStage) {
  return Math.max(0, Math.min(1, (distance - from.meters) / (to.meters - from.meters)));
}

export function roadDifficultyAt(distance: number, profile: RunnerDifficultyProfile) {
  if (profile.curve) {
    const index = curveEnd(distance, profile.curve);
    const from = profile.curve[index - 1];
    const to = profile.curve[index];
    const fraction = curveProgress(distance, from, to);
    return {
      gap: mix(from.gap, to.gap, fraction), double: mix(from.double, to.double, fraction),
      level: mix(from.level, to.level, fraction), openRows: mix(from.openRows, to.openRows, fraction),
      forkCoins: mix(from.forkCoins, to.forkCoins, fraction),
    };
  }
  const progress = difficultyProgress(distance, profile);
  return {
    gap: mix(...profile.gap, progress), double: mix(...profile.double, progress),
    level: mix(...profile.complexity, progress), openRows: 4, forkCoins: 1,
  };
}

export function runnerCarScale(width: number, length: number) {
  return Math.min(runner.carWidth / width, runner.carLength / length);
}

export function chaseCamera(aspect: number) {
  const ratio = Math.max(0.32, aspect);
  return {
    fov: Math.min(80, Math.max(55, 38 / ratio)),
    height: Math.max(5.8, 2.8 / ratio),
    behind: Math.max(16, 9.1 / ratio),
  };
}
