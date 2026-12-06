import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  TorusGeometry, type BufferGeometry, type Material,
} from 'three';

import type { RunnerSimulation } from './runner-simulation';

export function createRoadItems(sim: RunnerSimulation) {
  const root = new Group();
  const box = new BoxGeometry();
  const cone = new CylinderGeometry(0.085, 0.28, 0.85, 12);
  const band = new CylinderGeometry(0.14, 0.19, 0.15, 12);
  const coinShape = new CylinderGeometry(0.34, 0.34, 0.085, 18);
  const rim = new TorusGeometry(0.275, 0.025, 5, 16);
  const wood = new MeshLambertMaterial({ color: '#a85d2e' });
  const brace = new MeshLambertMaterial({ color: '#dea96a' });
  const orange = new MeshLambertMaterial({ color: '#f76e23' });
  const white = new MeshLambertMaterial({ color: '#fff0d5' });
  const foot = new MeshLambertMaterial({ color: '#4b3833' });
  const gold = new MeshStandardMaterial({ color: '#ffb51e', roughness: 0.36, metalness: 0.25, emissive: '#6d3904' });
  const highlight = new MeshLambertMaterial({ color: '#ffe77d', emissive: '#875106' });

  function part(group: Group, geometry: BufferGeometry, material: Material,
    x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    group.add(mesh);
    return mesh;
  }

  const obstacles = sim.obstacles.map(() => {
    const group = new Group();
    const crate = new Group();
    part(crate, box, wood, 0, 0.58, 0, 1.24, 1.15, 1.16);
    for (const x of [-0.53, 0.53]) part(crate, box, brace, x, 0.59, 0.59, 0.12, 1.14, 0.045);
    for (const y of [0.11, 1.07]) part(crate, box, brace, 0, y, 0.59, 1.24, 0.12, 0.045);
    part(crate, box, brace, 0, 0.59, 0.60, 0.12, 1.38, 0.04).rotation.z = -0.79;

    const marker = new Group();
    part(marker, box, foot, 0, 0.058, 0, 0.76, 0.11, 0.76);
    part(marker, cone, orange, 0, 0.52, 0);
    part(marker, band, white, 0, 0.61, 0);
    marker.scale.y = 1.3;

    const barrier = new Group();
    part(barrier, box, white, 0, 0.77, 0, 1.95, 0.54, 0.20);
    for (const x of [-0.64, 0, 0.64]) {
      part(barrier, box, orange, x, 0.77, 0.109, 0.26, 0.54, 0.023).rotation.z = -0.48;
    }
    for (const x of [-0.72, 0.72]) {
      part(barrier, box, foot, x, 0.28, 0, 0.13, 0.54, 0.15);
      part(barrier, box, foot, x, 0.068, 0, 0.34, 0.13, 0.78);
    }
    group.add(crate, marker, barrier);
    root.add(group);
    return group;
  });

  const coins = sim.coins.map(() => {
    const group = new Group();
    part(group, coinShape, gold, 0, 0, 0).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      part(group, rim, highlight, 0, 0, side * 0.043);
      part(group, box, highlight, 0, 0, side * 0.047, 0.12, 0.12, 0.02).rotation.z = Math.PI / 4;
    }
    root.add(group);
    return group;
  });

  return {
    root,
    update(reducedMotion: boolean, show: boolean) {
      for (let i = 0; i < obstacles.length; i++) {
        const item = sim.obstacles[i];
        const object = obstacles[i];
        const z = sim.distance - item.distance;
        object.visible = show && item.active && z > -146 && z < 6;
        if (!object.visible) continue;
        object.position.set(item.x, 0, z);
        for (let kind = 0; kind < object.children.length; kind++) object.children[kind].visible = item.kind === kind;
      }
      for (let i = 0; i < coins.length; i++) {
        const item = sim.coins[i];
        const object = coins[i];
        const z = sim.distance - item.distance;
        object.visible = show && item.active && z > -112 && z < 6;
        if (!object.visible) continue;
        object.position.set(item.x, 0.83, z);
        object.rotation.y = reducedMotion ? 0.3 : (sim.distance * 0.12 + i * 0.35) % (2 * Math.PI);
      }
    },
    dispose() {
      for (const geometry of [box, cone, band, coinShape, rim]) geometry.dispose();
      for (const material of [wood, brace, orange, white, foot, gold, highlight]) material.dispose();
    },
  };
}
