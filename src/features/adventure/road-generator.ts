import {
  lanes, obstacleSizes, roadDifficultyAt, runner, speedAt,
  type Lane, type ObstacleKind, type RunnerDifficultyProfile,
} from './runner-config';

type Placement = { lane: Lane; distance: number };
type ObstaclePlacement = Placement & { kind: ObstacleKind };
export type RoadRow = {
  distance: number;
  obstacles: ObstaclePlacement[];
  coins: Placement[];
  preferred: Lane;
};

type Frontier = { end: number; lanes: readonly Lane[]; preferred: Lane };
export const startFrontier: Frontier = { end: 0, lanes: [0], preferred: 0 };
const coinSpacing = 3.4;
const staggerMeters = 2.4;
const jitterMeters = 2;
const recoveryMeters = 3;
const recoveryEvery = 5;
const transitionPadding = 0.4;

export function rowBounds(row: RoadRow) {
  let start = row.distance;
  let end = start;
  for (const obstacle of row.obstacles) {
    const halfLength = (runner.carLength + obstacleSizes[obstacle.kind].length) / 2;
    start = Math.min(start, obstacle.distance - halfLength);
    end = Math.max(end, obstacle.distance + halfLength);
  }
  for (const coin of row.coins) {
    start = Math.min(start, coin.distance - runner.coinReachZ);
    end = Math.max(end, coin.distance + runner.coinReachZ);
  }
  return { start, end };
}

export function maneuverSeconds(from: Lane, to: Lane) {
  const shifts = Math.abs(to - from);
  return shifts === 0 ? 0 : runner.reactionSeconds +
    shifts * (runner.laneSeconds + runner.gestureResetSeconds) + runner.step;
}

export function canTransition(from: Lane, to: Lane, end: number, start: number, profile: RunnerDifficultyProfile) {
  return start >= end &&
    Math.min(start - end, runner.maneuverVisibleAhead) >= speedAt(start, profile) * maneuverSeconds(from, to);
}

export function minimumStoryCoins(profile: RunnerDifficultyProfile, distance: number) {
  if (!('shortTrailEvery' in profile.coins)) return 0;
  const kinds = profile.kinds.map((kind) => obstacleSizes[kind].length);
  const halfRow = Math.max(coinSpacing + runner.coinReachZ,
    staggerMeters + (runner.carLength + Math.max(...kinds)) / 2);
  const nominalMax = Math.max(...profile.gap) + jitterMeters + recoveryMeters;
  let center: number = runner.firstObstacle;
  let rows = 0;
  while (center + halfRow <= distance) {
    rows++;
    const turn = (rows + 1) % profile.coins.wideTurnEvery === 0 ? maneuverSeconds(-1, 1) : maneuverSeconds(0, 1);
    const speedBound = speedAt(center + Math.max(nominalMax, halfRow + profile.maxSpeed * turn + transitionPadding), profile);
    center += Math.max(nominalMax, 2 * halfRow + speedBound * turn + transitionPadding);
  }
  return 3 * rows - Math.floor(rows / profile.coins.shortTrailEvery);
}

export function validateRow(previous: Frontier, row: RoadRow, profile: RunnerDifficultyProfile): Frontier | undefined {
  const { start, end } = rowBounds(row);
  const reachable = lanes.filter((lane) =>
    !row.obstacles.some((obstacle) => obstacle.lane === lane) &&
    previous.lanes.some((from) => canTransition(from, lane, previous.end, start, profile)));
  // Track a continuous collectible route independently of the set of survival routes.
  if (!reachable.includes(row.preferred) ||
      !previous.lanes.every((from) => canTransition(from, row.preferred, previous.end, start, profile)) ||
      row.coins.some(({ lane }) => !reachable.includes(lane))) return;
  return { end, lanes: reachable, preferred: row.preferred };
}

type Formation = 'single' | 'double' | 'crates' | 'cones' | 'mixed' | 'fork';
type Pattern = { level: number; rows: readonly Formation[]; cross?: boolean };
const patterns: readonly Pattern[] = [
  { level: 1, rows: ['single'] },
  { level: 1, rows: ['double'] },
  { level: 1, rows: ['crates'] },
  { level: 1, rows: ['cones'] },
  { level: 1, rows: ['fork'] },
  { level: 2, rows: ['single', 'double'] },
  { level: 2, rows: ['fork', 'mixed'] },
  { level: 3, rows: ['double', 'mixed', 'double'], cross: true },
  { level: 3, rows: ['crates', 'fork', 'cones'] },
  { level: 4, rows: ['fork', 'double', 'mixed', 'double'] },
  { level: 4, rows: ['cones', 'mixed', 'double', 'crates'] },
  { level: 5, rows: ['double', 'mixed', 'crates', 'double', 'cones'] },
  { level: 5, rows: ['fork', 'double', 'mixed', 'double', 'mixed'], cross: true },
  { level: 6, rows: ['double', 'crates', 'mixed', 'double', 'cones', 'double'] },
  { level: 6, rows: ['mixed', 'double', 'fork', 'double', 'mixed', 'double'], cross: true },
  { level: 7, rows: ['double', 'mixed', 'fork', 'double', 'mixed', 'crates', 'double'] },
  { level: 7, rows: ['double', 'cones', 'mixed', 'double', 'mixed', 'double', 'crates'], cross: true },
  { level: 8, rows: ['double', 'mixed', 'double', 'crates', 'mixed', 'double', 'cones', 'double'] },
  { level: 8, rows: ['mixed', 'double', 'crates', 'double', 'fork', 'mixed', 'double', 'mixed'], cross: true },
];

export class RoadGenerator {
  private frontier = startFrontier;
  private pending: RoadRow[] = [];
  private distance = 0;
  private patternCount = 0;
  private rowCount = 0;
  private readonly openRows = new Map<Lane, number>(lanes.map((lane) => [lane, 0]));

  constructor(
    readonly profile: RunnerDifficultyProfile,
    private readonly random: () => number,
    private readonly story: boolean,
  ) {}

  peek() {
    if (this.pending.length === 0) this.planPattern();
    return this.pending[0];
  }

  take() {
    return this.pending.shift()!;
  }

  private choose<T>(values: readonly T[]): T {
    return values[Math.floor(this.random() * values.length)];
  }

  private planPattern() {
    const difficulty = roadDifficultyAt(this.distance, this.profile);
    const lower = Math.floor(difficulty.level);
    const level = this.random() < difficulty.level - lower ? lower + 1 : lower;
    const pattern = this.choose(patterns.filter((candidate) => candidate.level === level));
    for (const [index, formation] of pattern.rows.entries()) {
      this.planRow(formation, index === 0, Boolean(pattern.cross && index === 1));
    }
    this.patternCount++;
  }

  private planRow(formation: Formation, boundary: boolean, cross: boolean) {
    const profile = this.profile;
    const previous = this.frontier;
    const difficulty = roadDifficultyAt(this.distance, profile);
    const maxOpen = Math.floor(difficulty.openRows + this.random());
    this.rowCount++;
    const distribution = profile.coins;
    const shortTurn = 'wideTurnEvery' in distribution && this.rowCount % distribution.wideTurnEvery !== 0;
    const candidates = shortTurn ? lanes.filter((lane) =>
      previous.lanes.every((from) => Math.abs(from - lane) <= 1)) : lanes;
    const due = lanes.filter((lane) => this.openRows.get(lane)! >= maxOpen);
    // Keep a short turn feasible even if the overdue lane is the only suitable destination.
    if (candidates.every((lane) => due.includes(lane))) due.splice(due.indexOf(candidates[0]), 1);
    const allowed = candidates.filter((lane) => !due.includes(lane));
    const adjacent = allowed.filter((lane) => Math.abs(lane - previous.preferred) === 1);
    const opposite = lanes.find((lane) => Math.abs(lane - previous.preferred) === 2);
    const expertFork = !this.story && formation === 'fork' && difficulty.level > 4 &&
      this.random() < (difficulty.level - 4) / 4;
    const preferred = (cross || expertFork) && !shortTurn && opposite !== undefined && allowed.includes(opposite) ? opposite :
      this.choose(adjacent.length > 0 ? adjacent : allowed);
    if (formation === 'fork' && (due.includes(previous.preferred) || preferred === previous.preferred)) formation = 'double';
    const blocked = lanes.filter((lane) => lane !== preferred);
    const double = due.length === 2 || formation === 'double' || formation === 'mixed' ||
      (formation !== 'fork' && this.random() < difficulty.double);
    // Keep the previous lane open at a fork so continuing straight is the easy choice.
    const first = due[0] ??
      (formation === 'fork' ? blocked.find((lane) => lane !== previous.preferred)! : this.choose(blocked));
    const kind = formation === 'mixed' && !this.story ? 'crate' : this.choose(profile.kinds);
    const obstacles: ObstaclePlacement[] = [{ lane: first, distance: 0, kind }];
    if (double) {
      const second = blocked.find((lane) => lane !== first)!;
      const other = this.choose(profile.kinds);
      obstacles.push({ lane: second, distance: 0, kind: formation === 'mixed' && !this.story ? 'barrier' : other });
    }
    if (formation === 'crates' || formation === 'cones') {
      const repeatedKind = this.story ? kind : formation === 'crates' ? 'crate' : 'cone';
      obstacles[0].kind = repeatedKind;
      obstacles.push({ lane: first, distance: -staggerMeters, kind: repeatedKind },
        { lane: first, distance: staggerMeters, kind: repeatedKind });
    }
    if (formation === 'mixed') {
      obstacles.push({ lane: first, distance: staggerMeters, kind: this.story ? this.choose(profile.kinds) : 'cone' });
    }

    const coins: Placement[] = [];
    const count = 'shortTrailEvery' in distribution
      ? this.rowCount % distribution.shortTrailEvery === 0 ? 2 : 3
      : this.random() < distribution.chance && (formation !== 'fork' || this.random() < difficulty.forkCoins)
        ? (formation === 'fork' ? 3 : this.choose([1, 1, 2, 2, 3])) : 0;
    if (count > 0) {
      for (let index = 0; index < count; index++) {
        coins.push({ lane: preferred, distance: (index - (count - 1) / 2) * coinSpacing });
      }
      if (formation === 'fork') coins.push({ lane: previous.preferred, distance: 0 });
    }

    const relativeRow = { distance: 0, preferred, obstacles, coins };
    const { start } = rowBounds(relativeRow);
    const recovery = boundary && this.patternCount % recoveryEvery === recoveryEvery - 1 ? recoveryMeters : 0;
    const gap = difficulty.gap + this.random() * jitterMeters + recovery;
    const time = Math.max(...previous.lanes.map((lane) => maneuverSeconds(lane, preferred)));
    const latestStart = Math.max(this.distance + gap + start, previous.end + profile.maxSpeed * time + transitionPadding);
    const distance = this.distance === 0 ? runner.firstObstacle :
      Math.max(this.distance + gap, previous.end - start + speedAt(latestStart, profile) * time + transitionPadding);
    const row = {
      distance, preferred,
      obstacles: obstacles.map((item) => ({ ...item, distance: distance + item.distance })),
      coins: coins.map((item) => ({ ...item, distance: distance + item.distance })),
    };
    const validated = validateRow(previous, row, profile);
    if (validated) {
      this.append(row, validated);
      return;
    }

    // Preserve the verified spacing and primary coin trail if an optional formation is rejected.
    const fallback = {
      ...row,
      obstacles: [row.obstacles[0]],
      coins: row.coins.filter((coin) => coin.lane === preferred),
    };
    const fallbackFrontier = validateRow(previous, fallback, profile);
    if (!fallbackFrontier) throw new Error('La separación mínima de la carretera es insuficiente.');
    this.append(fallback, fallbackFrontier);
  }

  private append(row: RoadRow, frontier: Frontier) {
    this.frontier = frontier;
    this.pending.push(row);
    this.distance = row.distance;
    for (const lane of lanes) {
      this.openRows.set(lane, row.obstacles.some((item) => item.lane === lane) ? 0 : this.openRows.get(lane)! + 1);
    }
  }
}
