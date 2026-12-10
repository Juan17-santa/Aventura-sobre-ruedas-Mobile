export const runner = {
  laneWidth: 3.3,
  roadWidth: 10.8,
  carWidth: 1.86,
  carLength: 4.25,
  laneSeconds: 0.25,
  initialSpeed: 16,
  maxSpeed: 35.2,
  firstObstacle: 48,
  firstCoins: 24,
  spawnAhead: 190,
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

export type RunnerDifficultyProfile = {
  speedMultiplier: number;
  obstacleGapMultiplier: number;
  jitterMultiplier: number;
  reactionMultiplier: number;
  laneShiftMultiplier: number;
  doubleObstacleMultiplier: number;
};

export const obstacleSizes = [
  { width: 1.32, length: 1.22 },
  { width: 0.78, length: 0.78 },
  { width: 1.95, length: 0.8 },
] as const;

const speeds = [
  [0, runner.initialSpeed], [50, runner.initialSpeed], [100, 18.4], [250, 21.6],
  [500, 25.6], [750, 29.6], [1000, 32], [1500, runner.maxSpeed],
] as const;

const patterns = [
  { from: 0, gap: 52, jitter: 5, reaction: 0.72, shift: 0, double: 0 },
  { from: 50, gap: 44, jitter: 5, reaction: 0.64, shift: 0.68, double: 0.08 },
  { from: 150, gap: 40, jitter: 4, reaction: 0.54, shift: 0.76, double: 0.47 },
  { from: 300, gap: 37, jitter: 3, reaction: 0.46, shift: 0.85, double: 0.67 },
  { from: 500, gap: 35, jitter: 2, reaction: 0.40, shift: 0.88, double: 0.81 },
  { from: 1000, gap: 33, jitter: 1.5, reaction: 0.36, shift: 0.92, double: 0.91 },
] as const;

export function patternAt(distance: number, difficulty?: RunnerDifficultyProfile) {
  for (let index = patterns.length - 1; index > 0; index--) {
    if (distance >= patterns[index].from) return applyDifficulty(patterns[index], difficulty);
  }
  return applyDifficulty(patterns[0], difficulty);
}

function applyDifficulty<T extends (typeof patterns)[number]>(
  pattern: T,
  difficulty?: RunnerDifficultyProfile,
) {
  if (!difficulty) return pattern;

  return {
    ...pattern,
    gap: pattern.gap * difficulty.obstacleGapMultiplier,
    jitter: pattern.jitter * difficulty.jitterMultiplier,
    reaction: pattern.reaction * difficulty.reactionMultiplier,
    shift: Math.min(1, pattern.shift * difficulty.laneShiftMultiplier),
    double: Math.min(1, pattern.double * difficulty.doubleObstacleMultiplier),
  };
}

export function speedAt(distance: number, difficulty?: RunnerDifficultyProfile) {
  let speed = runner.maxSpeed;
  for (let index = 1; index < speeds.length; index++) {
    const [end, max] = speeds[index];
    const [start, min] = speeds[index - 1];
    if (distance <= end) {
      speed = min + (max - min) * (distance - start) / (end - start);
      break;
    }
  }
  return difficulty
    ? Math.min(runner.maxSpeed, speed * difficulty.speedMultiplier)
    : speed;
}

export function chaseCamera(aspect: number) {
  const ratio = Math.max(0.32, aspect);
  return {
    fov: Math.min(80, Math.max(55, 38 / ratio)),
    height: Math.max(5.8, 2.8 / ratio),
    behind: Math.max(16, 9.1 / ratio),
  };
}
