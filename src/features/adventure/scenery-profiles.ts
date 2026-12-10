export type LandscapeKind =
  | 'valley'
  | 'mountains'
  | 'desert'
  | 'coast'
  | 'snow'
  | 'destination';

export type VegetationKind = 'pine' | 'cactus' | 'palm' | 'snow-pine';
export type LandmarkKind = 'none' | 'canyon' | 'coast' | 'waterfalls';

export type SceneryProfile = {
  id: LandscapeKind;
  kind: LandscapeKind;
  skyTop: string;
  skyHorizon: string;
  sunColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientSky: string;
  ambientGround: string;
  ambientIntensity: number;
  keyLight: string;
  keyLightIntensity: number;
  fillLight: string;
  roadColor: string;
  shoulderColor: string;
  terrainBase: string;
  terrainCover: string;
  terrainStone: string;
  ridgeColors: readonly [string, string, string];
  ridgeHeight: number;
  terrainRelief: number;
  vegetation: VegetationKind;
  vegetationCount: number;
  vegetationHue: readonly [number, number];
  vegetationSaturation: readonly [number, number];
  vegetationLightness: readonly [number, number];
  rockCount: number;
  rockColors: readonly [string, string];
  landmark: LandmarkKind;
  waterColor: string;
};

export const sceneryProfiles: Record<LandscapeKind, SceneryProfile> = {
  valley: {
    id: 'valley',
    kind: 'valley',
    skyTop: '#7faecc',
    skyHorizon: '#f5dca9',
    sunColor: '#fff2bd',
    fogColor: '#dbcba9',
    fogNear: 54,
    fogFar: 180,
    ambientSky: '#d9efff',
    ambientGround: '#71825c',
    ambientIntensity: 1.35,
    keyLight: '#fff0c8',
    keyLightIntensity: 2.0,
    fillLight: '#b5d7ee',
    roadColor: '#292b2a',
    shoulderColor: '#a6865d',
    terrainBase: '#8e805e',
    terrainCover: '#627a45',
    terrainStone: '#77705e',
    ridgeColors: ['#70866d', '#87916e', '#a8a27a'],
    ridgeHeight: 0.9,
    terrainRelief: 0.85,
    vegetation: 'pine',
    vegetationCount: 34,
    vegetationHue: [0.22, 0.40],
    vegetationSaturation: [0.30, 0.58],
    vegetationLightness: [0.22, 0.40],
    rockCount: 24,
    rockColors: ['#777660', '#a19570'],
    landmark: 'none',
    waterColor: '#88c4bd',
  },
  mountains: {
    id: 'mountains',
    kind: 'mountains',
    skyTop: '#6288ac',
    skyHorizon: '#c4d2d7',
    sunColor: '#fff0cf',
    fogColor: '#a9bec6',
    fogNear: 42,
    fogFar: 152,
    ambientSky: '#c9e2f5',
    ambientGround: '#4d5c51',
    ambientIntensity: 1.2,
    keyLight: '#f4e3c2',
    keyLightIntensity: 2.15,
    fillLight: '#a9c8e3',
    roadColor: '#252a2d',
    shoulderColor: '#65685f',
    terrainBase: '#555d52',
    terrainCover: '#405d43',
    terrainStone: '#656d70',
    ridgeColors: ['#556777', '#73828a', '#9ca7a5'],
    ridgeHeight: 1.45,
    terrainRelief: 1.45,
    vegetation: 'pine',
    vegetationCount: 46,
    vegetationHue: [0.25, 0.36],
    vegetationSaturation: [0.38, 0.65],
    vegetationLightness: [0.13, 0.30],
    rockCount: 38,
    rockColors: ['#555b5a', '#8d9291'],
    landmark: 'none',
    waterColor: '#79aab3',
  },
  desert: {
    id: 'desert',
    kind: 'desert',
    skyTop: '#d77b4c',
    skyHorizon: '#f4c274',
    sunColor: '#fff0ae',
    fogColor: '#d7a06c',
    fogNear: 48,
    fogFar: 172,
    ambientSky: '#ffd7a0',
    ambientGround: '#8c5a35',
    ambientIntensity: 1.25,
    keyLight: '#ffe2a5',
    keyLightIntensity: 2.25,
    fillLight: '#f0a36f',
    roadColor: '#3b302b',
    shoulderColor: '#c58a53',
    terrainBase: '#b9824b',
    terrainCover: '#c68e4e',
    terrainStone: '#8f533a',
    ridgeColors: ['#8c4c38', '#bb6540', '#dc8950'],
    ridgeHeight: 1.15,
    terrainRelief: 1.1,
    vegetation: 'cactus',
    vegetationCount: 14,
    vegetationHue: [0.20, 0.30],
    vegetationSaturation: [0.16, 0.34],
    vegetationLightness: [0.25, 0.40],
    rockCount: 46,
    rockColors: ['#99583b', '#d09051'],
    landmark: 'canyon',
    waterColor: '#b7c7a0',
  },
  coast: {
    id: 'coast',
    kind: 'coast',
    skyTop: '#57a4c5',
    skyHorizon: '#e8d5ae',
    sunColor: '#fff3c4',
    fogColor: '#a8d0d2',
    fogNear: 50,
    fogFar: 166,
    ambientSky: '#c8efff',
    ambientGround: '#58796e',
    ambientIntensity: 1.4,
    keyLight: '#fff0c4',
    keyLightIntensity: 2.1,
    fillLight: '#8bcbd9',
    roadColor: '#2d3335',
    shoulderColor: '#b49a70',
    terrainBase: '#849476',
    terrainCover: '#527b60',
    terrainStone: '#777a70',
    ridgeColors: ['#607b7c', '#7b9992', '#b3b19a'],
    ridgeHeight: 0.85,
    terrainRelief: 0.9,
    vegetation: 'palm',
    vegetationCount: 28,
    vegetationHue: [0.25, 0.39],
    vegetationSaturation: [0.28, 0.52],
    vegetationLightness: [0.22, 0.39],
    rockCount: 30,
    rockColors: ['#75786f', '#a49b84'],
    landmark: 'coast',
    waterColor: '#348c9d',
  },
  snow: {
    id: 'snow',
    kind: 'snow',
    skyTop: '#6f9dc2',
    skyHorizon: '#dce8ed',
    sunColor: '#f4fbff',
    fogColor: '#c6d9e3',
    fogNear: 42,
    fogFar: 152,
    ambientSky: '#e0f3ff',
    ambientGround: '#647a91',
    ambientIntensity: 1.45,
    keyLight: '#f7fbff',
    keyLightIntensity: 2.2,
    fillLight: '#a8c8e3',
    roadColor: '#373e46',
    shoulderColor: '#c5d2d8',
    terrainBase: '#b8cbd3',
    terrainCover: '#e3eef1',
    terrainStone: '#8fa9b7',
    ridgeColors: ['#829baa', '#b2c4cd', '#e3edf0'],
    ridgeHeight: 1.4,
    terrainRelief: 1.35,
    vegetation: 'snow-pine',
    vegetationCount: 36,
    vegetationHue: [0.54, 0.61],
    vegetationSaturation: [0.18, 0.34],
    vegetationLightness: [0.72, 0.91],
    rockCount: 28,
    rockColors: ['#8ca2ac', '#d6e2e5'],
    landmark: 'none',
    waterColor: '#9ed3e0',
  },
  destination: {
    id: 'destination',
    kind: 'destination',
    skyTop: '#523f69',
    skyHorizon: '#e68b62',
    sunColor: '#fff0ae',
    fogColor: '#bf806e',
    fogNear: 48,
    fogFar: 170,
    ambientSky: '#e6b5b0',
    ambientGround: '#5d5358',
    ambientIntensity: 1.35,
    keyLight: '#ffd39a',
    keyLightIntensity: 2.35,
    fillLight: '#b3cde5',
    roadColor: '#29272c',
    shoulderColor: '#a98368',
    terrainBase: '#827766',
    terrainCover: '#65765c',
    terrainStone: '#766b70',
    ridgeColors: ['#62586f', '#85707c', '#bb8175'],
    ridgeHeight: 1.35,
    terrainRelief: 1.2,
    vegetation: 'pine',
    vegetationCount: 32,
    vegetationHue: [0.20, 0.35],
    vegetationSaturation: [0.28, 0.50],
    vegetationLightness: [0.16, 0.31],
    rockCount: 32,
    rockColors: ['#695d63', '#ac806e'],
    landmark: 'waterfalls',
    waterColor: '#aad9cf',
  },
};
