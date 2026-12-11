import {
  BoxGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry,
  MeshLambertMaterial, SphereGeometry, type Group, type Mesh,
} from 'three';

import { obstacleSizes, type ObstacleKind } from './runner-config';

type ThemeKind = Exclude<ObstacleKind, 'crate' | 'cone' | 'barrier'>;

export function createObstacleThemes() {
  const cube = new BoxGeometry();
  const cylinder = new CylinderGeometry(0.5, 0.5, 1, 9);
  const barrelBody = new CylinderGeometry(0.5, 0.46, 1, 10);
  const rock = new DodecahedronGeometry(0.5);
  const ice = new IcosahedronGeometry(0.5);
  const snow = new SphereGeometry(0.5, 8, 5);
  const materials = new Map<string, MeshLambertMaterial>();
  const colors = {
    bark: '#693a27', timber: '#e0aa71', granite: '#636777', slate: '#888896',
    sand: '#b25e38', lightSand: '#e3a671', steel: '#384f60', barrel: '#a5543e',
    cargo: '#976238', strap: '#f0c287', driftwood: '#8a6b59', ice: '#50b6da',
    frost: '#ceeef6', frozenCore: '#577e99',
  };

  function build(kind: ThemeKind, group: Group, part: (
    group: Group, geometry: typeof cube | typeof cylinder | typeof rock | typeof ice | typeof snow,
    material: MeshLambertMaterial, x: number, y: number, z: number,
    sx: number, sy: number, sz: number,
  ) => Mesh) {
    const { width, length } = obstacleSizes[kind];
    function piece(geometry: typeof cube | typeof cylinder | typeof rock | typeof ice | typeof snow,
      color: keyof typeof colors, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
      let material = materials.get(color);
      if (!material) {
        material = new MeshLambertMaterial({ color: colors[color] });
        materials.set(color, material);
      }
      return part(group, geometry, material, x, y, z, sx, sy, sz);
    }

    switch (kind) {
      case 'log':
      case 'branch':
      case 'driftwood': {
        const bark = kind === 'driftwood' ? 'driftwood' : 'bark';
        const diameter = kind === 'log' ? 0.77 : 0.52;
        piece(cylinder, bark, 0, 0.38, 0, diameter, width - 0.04, diameter).rotation.z = Math.PI / 2;
        for (const side of [-1, 1]) {
          piece(cylinder, 'timber', side * (width / 2 - 0.025), 0.38, 0,
            diameter * 0.77, 0.045, diameter * 0.77).rotation.z = Math.PI / 2;
        }
        if (kind !== 'log') {
          const limb = piece(cylinder, bark, -0.22, 0.34, 0.06, 0.29, length - 0.2, 0.29);
          limb.rotation.set(Math.PI / 2, 0, 0.68);
          piece(cylinder, 'timber', 0.38, 0.54, -0.19, 0.23, 0.62, 0.23).rotation.z = 0.65;
        }
        break;
      }
      case 'boulder':
      case 'sandstone':
      case 'frozenRock':
        piece(rock, kind === 'sandstone' ? 'sand' : kind === 'boulder' ? 'granite' : 'frozenCore',
          0, 0.59, 0, width, 1.38, length);
        if (kind === 'frozenRock') piece(ice, 'frost', 0.13, 0.98, 0, width * 0.78, 0.58, length * 0.8);
        if (kind === 'sandstone') piece(rock, 'lightSand', 0.1, 0.92, 0, width * 0.78, 0.63, length * 0.82);
        break;
      case 'scree':
      case 'desertStones': {
        const color = kind === 'scree' ? 'slate' : 'sand';
        piece(rock, color, -0.42, 0.37, 0.16, width * 0.56, 0.84, length * 0.72);
        piece(rock, color, 0.42, 0.28, -0.28, width * 0.51, 0.62, length * 0.60);
        piece(rock, kind === 'scree' ? 'granite' : 'lightSand', 0.24, 0.21, 0.42, 0.65, 0.54, 0.62);
        break;
      }
      case 'barrel':
        piece(barrelBody, 'barrel', 0, 0.60, 0, 1.02, 1.2, 1.02);
        for (const y of [0.25, 0.94]) piece(cylinder, 'steel', 0, y, 0, 1.04, 0.105, 1.04);
        break;
      case 'cargo':
        piece(cube, 'cargo', 0, 0.66, 0, width, 1.32, length - 0.06);
        for (const x of [-0.58, 0.58]) piece(cube, 'strap', x, 0.67, 0, 0.18, 1.36, length);
        break;
      case 'ice':
        piece(ice, 'ice', 0, 0.54, 0, width, 1.3, length);
        piece(ice, 'frost', -0.22, 0.88, 0.04, 0.95, 0.85, 0.94);
        break;
      case 'snowbank':
        piece(snow, 'frost', 0, 0.30, 0, width, 0.98, length);
        piece(snow, 'frost', -0.43, 0.48, 0.12, 0.94, 0.81, 1.04);
        break;
    }
  }

  return {
    build,
    dispose() {
      for (const geometry of [cube, cylinder, barrelBody, rock, ice, snow]) geometry.dispose();
      for (const material of materials.values()) material.dispose();
    },
  };
}
