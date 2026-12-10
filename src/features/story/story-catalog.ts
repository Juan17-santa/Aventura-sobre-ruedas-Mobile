import type { RunnerDifficultyProfile } from '@/features/adventure/runner-config';
import {
  sceneryProfiles,
  type LandscapeKind,
  type SceneryProfile,
} from '@/features/adventure/scenery-profiles';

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
    'Un camino tranquilo entre colinas verdes para poner en marcha la aventura.',
    'Inicio',
    500,
    10,
    150,
    'valley',
    {
      speedMultiplier: 0.88,
      obstacleGapMultiplier: 1.2,
      jitterMultiplier: 0.85,
      reactionMultiplier: 1.25,
      laneShiftMultiplier: 0.62,
      doubleObstacleMultiplier: 0.35,
    },
  ),
  chapter(
    'chapter-2',
    2,
    'Entre montañas',
    'Sube por una ruta de alta montaña rodeada de pinos y rocas.',
    'Exploración',
    800,
    15,
    250,
    'mountains',
    {
      speedMultiplier: 0.92,
      obstacleGapMultiplier: 1.14,
      jitterMultiplier: 0.9,
      reactionMultiplier: 1.18,
      laneShiftMultiplier: 0.76,
      doubleObstacleMultiplier: 0.52,
    },
  ),
  chapter(
    'chapter-3',
    3,
    'El camino del desierto',
    'Cruza un cañón cálido y esquiva las formaciones del desierto.',
    'Desafío',
    1200,
    20,
    400,
    'desert',
    {
      speedMultiplier: 0.96,
      obstacleGapMultiplier: 1.09,
      jitterMultiplier: 0.95,
      reactionMultiplier: 1.1,
      laneShiftMultiplier: 0.86,
      doubleObstacleMultiplier: 0.7,
    },
  ),
  chapter(
    'chapter-4',
    4,
    'La ruta costera',
    'Sigue la costa, con el mar acompañando el camino.',
    'Aventura',
    1600,
    25,
    550,
    'coast',
    {
      speedMultiplier: 1,
      obstacleGapMultiplier: 1.04,
      jitterMultiplier: 1,
      reactionMultiplier: 1.05,
      laneShiftMultiplier: 0.94,
      doubleObstacleMultiplier: 0.84,
    },
  ),
  chapter(
    'chapter-5',
    5,
    'La cima helada',
    'Alcanza la cima por una carretera nevada entre pinos helados.',
    'Intenso',
    2000,
    35,
    750,
    'snow',
    {
      speedMultiplier: 1.04,
      obstacleGapMultiplier: 1,
      jitterMultiplier: 1,
      reactionMultiplier: 1,
      laneShiftMultiplier: 1,
      doubleObstacleMultiplier: 0.94,
    },
  ),
  chapter(
    'chapter-6',
    6,
    'El gran destino',
    'La última etapa te espera entre montañas y cascadas al atardecer.',
    'Épico',
    3000,
    50,
    1200,
    'destination',
    {
      speedMultiplier: 1.08,
      obstacleGapMultiplier: 1,
      jitterMultiplier: 1,
      reactionMultiplier: 1,
      laneShiftMultiplier: 1,
      doubleObstacleMultiplier: 1,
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
