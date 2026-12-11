import {
  infiniteDifficulty,
  obstacleSizes,
  runner,
  speedAt,
  type Lane,
  type ObstacleKind,
  type RunnerDifficultyProfile,
} from './runner-config';
import { RoadGenerator, rowBounds } from './road-generator';

export const obstaclePoolSize = 48;
export const coinPoolSize = 48;
type Item = { x: number; distance: number; active: boolean };
type Obstacle = Item & { kind: ObstacleKind };
export type RunnerMode =
  | { kind: 'infinite' }
  | {
      kind: 'story';
      targetDistance: number;
      requiredCoins: number;
      difficulty: RunnerDifficultyProfile;
    };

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
    active: false, x: 0, distance: 0, kind: 'crate',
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
  readonly difficulty: RunnerDifficultyProfile;
  private road!: RoadGenerator;
  private roadComplete = false;
  private accumulator = 0;

  constructor(
    private readonly random = Math.random,
    readonly mode: RunnerMode = { kind: 'infinite' },
  ) {
    this.difficulty = mode.kind === 'story' ? mode.difficulty : infiniteDifficulty;
    this.reset();
  }

  reset() {
    this.distance = this.collected = this.x = this.steering = this.accumulator = 0;
    this.lane = 0;
    this.laneStart = 0;
    this.laneElapsed = this.laneDuration = runner.laneSeconds;
    this.crashed = false;
    this.finished = false;
    this.outcome = null;
    this.roadComplete = false;
    this.road = new RoadGenerator(this.difficulty, this.random, this.mode.kind === 'story');
    for (const item of this.obstacles) item.active = false;
    for (const item of this.coins) item.active = false;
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

  private fillRoad() {
    if (this.roadComplete) return;
    while (true) {
      const row = this.road.peek();
      if (row.distance - this.distance > runner.spawnAhead) return;
      if (this.mode.kind === 'story' && rowBounds(row).end > this.mode.targetDistance) {
        this.roadComplete = true;
        return;
      }
      for (const { lane, distance, kind } of row.obstacles) {
        const obstacle = take(this.obstacles, lane, distance);
        if (!obstacle) throw new Error('Se agotó la reserva de obstáculos.');
        obstacle.kind = kind;
      }
      for (const { lane, distance } of row.coins) {
        if (!take(this.coins, lane, distance)) throw new Error('Se agotó la reserva de monedas.');
      }
      this.road.take();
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
    const nextDistance = oldDistance + speedAt(oldDistance, this.difficulty) * runner.step;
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
      if (this.contact(coin, oldX, oldDistance, runner.coinReachX, runner.coinReachZ) < hit) {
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
    if (item.distance + halfLength < oldDistance || item.distance - halfLength > this.distance) return 2;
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
