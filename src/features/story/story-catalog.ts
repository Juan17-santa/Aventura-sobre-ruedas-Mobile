import type { RunnerDifficultyProfile } from '../adventure/runner-config';
import {
  sceneryProfiles,
  type LandscapeKind,
  type SceneryProfile,
} from '../adventure/scenery-profiles';

export type StoryChapterId =
  | 'chapter-1'
  | 'chapter-2'
  | 'chapter-3'
  | 'chapter-4'
  | 'chapter-5'
  | 'chapter-6';

export type StoryChapter = {
  id: StoryChapterId;
  number: number;
  title: string;
  summary: string;
  difficultyLabel: string;
  distanceGoal: number;
  coinGoal: number;
  firstClearReward: number;
  difficulty: RunnerDifficultyProfile;
  scenery: SceneryProfile;
};

function chapter(
  id: StoryChapterId,
  number: number,
  title: string,
  summary: string,
  difficultyLabel: string,
  distanceGoal: number,
  coinGoal: number,
  firstClearReward: number,
  scenery: LandscapeKind,
  difficulty: RunnerDifficultyProfile,
): StoryChapter {
  return {
    id,
    number,
    title,
    summary,
    difficultyLabel,
    distanceGoal,
    coinGoal,
    firstClearReward,
    difficulty,
    scenery: sceneryProfiles[scenery],
  };
}

export const storyChapters: readonly StoryChapter[] = [
  chapter(
    'chapter-1',
    1,
    'El comienzo del viaje',
    'Esquiva troncos y ramas en el camino entre colinas verdes.',
    'Desafiante',
    500,
    35,
    100,
    'valley',
    {
      initialSpeed: 27, maxSpeed: 35, rampMeters: 500,
      gap: [27, 22], double: [0.5, 0.72], complexity: [2, 4],
      coins: { shortTrailEvery: 5, wideTurnEvery: 8 }, kinds: ['log', 'branch', 'crate', 'barrier'],
    },
  ),
  chapter(
    'chapter-2',
    2,
    'Entre montañas',
    'Sube por una ruta de alta montaña rodeada de pinos y rocas.',
    'Difícil',
    800,
    59,
    150,
    'mountains',
    {
      initialSpeed: 28, maxSpeed: 37, rampMeters: 720,
      gap: [26, 21], double: [0.55, 0.76], complexity: [2, 4],
      coins: { shortTrailEvery: 7, wideTurnEvery: 7 }, kinds: ['boulder', 'scree', 'log'],
    },
  ),
  chapter(
    'chapter-3',
    3,
    'El camino del desierto',
    'Cruza un cañón cálido y esquiva las formaciones del desierto.',
    'Muy exigente',
    1200,
    90,
    150,
    'desert',
    {
      initialSpeed: 29, maxSpeed: 40, rampMeters: 920,
      gap: [25, 20], double: [0.61, 0.81], complexity: [3, 5],
      coins: { shortTrailEvery: 8, wideTurnEvery: 7 }, kinds: ['sandstone', 'desertStones', 'barrel', 'barrier'],
    },
  ),
  chapter(
    'chapter-4',
    4,
    'La ruta costera',
    'Sigue la costa, con el mar acompañando el camino.',
    'Muy difícil',
    1600,
    118,
    300,
    'coast',
    {
      initialSpeed: 30, maxSpeed: 42, rampMeters: 1120,
      gap: [24, 19], double: [0.66, 0.85], complexity: [3, 5],
      coins: { shortTrailEvery: 9, wideTurnEvery: 6 }, kinds: ['cargo', 'barrel', 'driftwood', 'barrier'],
    },
  ),
  chapter(
    'chapter-5',
    5,
    'La cima helada',
    'Alcanza la cima por una carretera nevada entre pinos helados.',
    'Experto',
    2000,
    146,
    300,
    'snow',
    {
      initialSpeed: 30.5, maxSpeed: 43, rampMeters: 1450,
      gap: [23, 18], double: [0.7, 0.87], complexity: [4, 5],
      coins: { shortTrailEvery: 10, wideTurnEvery: 6 }, kinds: ['ice', 'snowbank', 'frozenRock', 'ice'],
    },
  ),
  chapter(
    'chapter-6',
    6,
    'El gran destino',
    'La última etapa te espera entre montañas y cascadas al atardecer.',
    'Desafío final',
    3000,
    210,
    500,
    'destination',
    {
      initialSpeed: 32, maxSpeed: 47, rampMeters: 2200,
      gap: [22, 17], double: [0.75, 0.92], complexity: [4, 7],
      coins: { shortTrailEvery: 12, wideTurnEvery: 5 }, kinds: ['boulder', 'log', 'scree', 'branch'],
    },
  ),
] as const;

export const totalFirstClearReward = storyChapters.reduce(
  (total, current) => total + current.firstClearReward,
  0,
);

export function isStoryChapterId(value: unknown): value is StoryChapterId {
  return (
    typeof value === 'string' &&
    storyChapters.some((storyChapter) => storyChapter.id === value)
  );
}

export function getStoryChapter(
  id: unknown,
): StoryChapter | undefined {
  return storyChapters.find((storyChapter) => storyChapter.id === id);
}
