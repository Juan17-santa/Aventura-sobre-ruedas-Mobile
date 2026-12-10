import {
  lanes,
  obstacleSizes,
  patternAt,
  runner,
  speedAt,
  type Lane,
  type RunnerDifficultyProfile,
} from './runner-config';

export const obstaclePoolSize = 24;
export const coinPoolSize = 48;
type Item = { x: number; distance: number; active: boolean };
type Obstacle = Item & { kind: 0 | 1 | 2 };
export type RunnerMode =
  | { kind: 'infinite' }
  | {
      kind: 'story';
      targetDistance: number;
      requiredCoins: number;
      difficulty: RunnerDifficultyProfile;
    };

const clearance = runner.carLength + Math.max(...obstacleSizes.map(({ length }) => length));

function take<T extends Item>(pool: T[], lane: Lane, distance: number) {
  const item = pool.find((slot) => !slot.active);
  if (item) {
    item.active = true;
    item.x = lane * runner.laneWidth;
    item.distance = distance;
  }
  return item;
}

export class RunnerSimulation {
  readonly obstacles: Obstacle[] = Array.from({ length: obstaclePoolSize }, () => ({
    active: false, x: 0, distance: 0, kind: 0,
  }));
  readonly coins: Item[] = Array.from({ length: coinPoolSize }, () => ({
    active: false, x: 0, distance: 0,
  }));
  distance = 0;
  collected = 0;
  x = 0;
  steering = 0;
  crashed = false;
  finished = false;
  outcome: 'victory' | 'coin-shortage' | null = null;
  private lane: Lane = 0;
  private laneStart = 0;
  private laneElapsed: number = runner.laneSeconds;
  private laneDuration: number = runner.laneSeconds;
  private nextRow: number = runner.firstObstacle;
  private openLane: Lane = 0;
  private row = 0;
  private accumulator = 0;

  constructor(
    private readonly random = Math.random,
    readonly mode: RunnerMode = { kind: 'infinite' },
  ) {
    this.reset();
  }

  reset() {
    this.distance = this.collected = this.x = this.steering = this.accumulator = this.row = 0;
    this.lane = this.openLane = 0;
    this.laneStart = 0;
    this.laneElapsed = this.laneDuration = runner.laneSeconds;
    this.crashed = false;
    this.finished = false;
    this.outcome = null;
    this.nextRow = runner.firstObstacle;
    for (const item of this.obstacles) item.active = false;
    for (const item of this.coins) item.active = false;
    this.coinTrail(0, runner.firstCoins, 5);
    this.fillRoad();
  }

  steer(direction: -1 | 1) {
    const lane = Math.max(-1, Math.min(1, this.lane + direction)) as Lane;
    if (this.finished || lane === this.lane) return;
    this.lane = lane;
    this.laneStart = this.x;
    this.laneElapsed = 0;
    this.laneDuration = Math.max(0.085, runner.laneSeconds * Math.abs(lane - this.x / runner.laneWidth));
  }

  advance(delta: number) {
    this.accumulator += Math.min(delta, runner.maxFrame);
    while (this.accumulator >= runner.step && !this.finished) {
      this.accumulator -= runner.step;
      this.step();
    }
  }

  private coinTrail(lane: Lane, distance: number, count: number) {
    for (let index = 0; index < count; index++) take(this.coins, lane, distance + index * 3.4);
  }

  private fillRoad() {
    while (this.nextRow - this.distance <= runner.spawnAhead) {
      const distance = this.nextRow;
      const difficulty = this.mode.kind === 'story' ? this.mode.difficulty : undefined;
      const pattern = patternAt(distance, difficulty);
      const previous = this.openLane;
      if (this.random() < pattern.shift) {
        const offset = this.random() < 0.5 ? -1 : 1;
        this.openLane = ((previous + offset + 4) % 3 - 1) as Lane;
      }
      const blocked = lanes.filter((lane) => lane !== this.openLane);
      const double = this.random() < pattern.double;
      const single = this.random() < 0.5 ? 0 : 1;
      for (let index = 0; index < blocked.length; index++) {
        if (!double && index !== single) continue;
        const obstacle = take(this.obstacles, blocked[index], distance);
        if (obstacle) obstacle.kind = ((this.row + index + Math.floor(this.random() * 3)) % 3) as Obstacle['kind'];
      }
      this.coinTrail(this.openLane, distance - 6.8, 3 + (this.row % 3));
      // Bound the speed over the safety window, even while crossing a speed threshold.
      const crossingTime = 2 * runner.laneSeconds + pattern.reaction;
      const safetyHorizon = distance + clearance + runner.maxSpeed * crossingTime;
      const safeGap = clearance + speedAt(safetyHorizon, difficulty) * crossingTime;
      this.nextRow += Math.max(safeGap, pattern.gap) + this.random() * pattern.jitter;
      this.row++;
    }
  }

  private step() {
    const oldDistance = this.distance;
    const oldX = this.x;
    const target = this.lane * runner.laneWidth;
    this.laneElapsed += runner.step;
    const progress = Math.min(1, this.laneElapsed / this.laneDuration);
    const eased = progress * progress * (3 - 2 * progress);
    this.x = this.laneStart + (target - this.laneStart) * eased;
    const nominalMove = runner.laneWidth * runner.step / runner.laneSeconds;
    this.steering += ((this.x - oldX) / nominalMove - this.steering) * 0.13;
    const difficulty = this.mode.kind === 'story' ? this.mode.difficulty : undefined;
    const nextDistance = oldDistance + speedAt(oldDistance, difficulty) * runner.step;
    this.distance = this.mode.kind === 'story'
      ? Math.min(this.mode.targetDistance, nextDistance)
      : nextDistance;

    let hit = 2;
    for (const obstacle of this.obstacles) {
      if (!obstacle.active) continue;
      const size = obstacleSizes[obstacle.kind];
      hit = Math.min(hit, this.contact(obstacle, oldX, oldDistance,
        (runner.carWidth + size.width) / 2 - 0.14, (runner.carLength + size.length) / 2 - 0.15));
      if (this.distance - obstacle.distance > runner.recycleBehind) obstacle.active = false;
    }

    for (const coin of this.coins) {
      if (!coin.active) continue;
      if (this.contact(coin, oldX, oldDistance, 1.04, 1.7) < hit) {
        this.collected++;
        coin.active = false;
      } else if (this.distance - coin.distance > runner.recycleBehind) {
        coin.active = false;
      }
    }

    if (hit <= 1) {
      this.distance = oldDistance + (this.distance - oldDistance) * hit;
      this.x = oldX + (this.x - oldX) * hit;
      this.crashed = true;
      this.finished = true;
      return;
    }

    if (this.mode.kind === 'story' && this.distance >= this.mode.targetDistance) {
      this.finished = true;
      this.outcome = this.collected >= this.mode.requiredCoins ? 'victory' : 'coin-shortage';
      return;
    }

    this.fillRoad();
  }

  private contact(item: Item, oldX: number, oldDistance: number, halfWidth: number, halfLength: number) {
    const travel = this.distance - oldDistance;
    let entry = Math.max(0, (item.distance - halfLength - oldDistance) / travel);
    let exit = Math.min(1, (item.distance + halfLength - oldDistance) / travel);
    const lateral = this.x - oldX;
    if (lateral === 0) return Math.abs(item.x - oldX) <= halfWidth && entry <= exit ? entry : 2;
    const left = (item.x - halfWidth - oldX) / lateral;
    const right = (item.x + halfWidth - oldX) / lateral;
    entry = Math.max(entry, Math.min(left, right));
    exit = Math.min(exit, Math.max(left, right));
    return entry <= exit ? entry : 2;
  }
}
