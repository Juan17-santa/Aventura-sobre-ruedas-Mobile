import { Box3, Group, Mesh, Vector3 } from 'three';

import type { Vehicle } from '@/scenes/vehicle-session.native';
import { createVehicleAppearance } from '@/vehicles/vehicle-appearance';
import type { VehicleId } from '@/vehicles/vehicle-catalog';

import { runner } from './runner-config';

const wheelParts: Record<VehicleId, { names: string[]; front: boolean }[]> = {
  sports: [
    { names: ['root0', 'root4'], front: true },
    { names: ['root17', 'root19'], front: true },
    { names: ['root2', 'root5'], front: false },
    { names: ['root14', 'root18'], front: false },
  ],
  explorer: [
    { names: ['root1'], front: false },
    { names: ['root4'], front: true },
    { names: ['root11'], front: false },
    { names: ['root14'], front: true },
  ],
  messenger: [
    { names: ['root2'], front: true },
    { names: ['root4'], front: false },
    { names: ['root13'], front: false },
    { names: ['root14'], front: true },
  ],
};

export function createRunnerCar(vehicle: Vehicle) {
  const appearance = createVehicleAppearance(vehicle.scene, vehicle.id);
  const centering = new Group();
  const heading = new Group();
  const body = new Group();
  const size = vehicle.box.getSize(new Vector3());
  const scale = Math.min(runner.carLength / size.z, runner.carWidth / size.x);
  centering.position.set(-vehicle.bounds.center.x, -vehicle.box.min.y, -vehicle.bounds.center.z);
  centering.add(appearance.instance);
  heading.rotation.y = Math.PI;
  heading.scale.setScalar(scale);
  heading.add(centering);
  body.add(heading);
  body.updateMatrixWorld(true);

  const wheels = wheelParts[vehicle.id].flatMap(({ names, front }) => {
    const parts: Mesh[] = [];
    appearance.instance.traverse((object) => {
      const name = object.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (object instanceof Mesh && names.includes(name)) parts.push(object);
    });
    if (parts.length !== names.length) return [];
    const parent = parts[0].parent;
    if (!parent || parts.some((part) => part.parent !== parent)) return [];
    const tire = parts.find((part) => /(?:4|5|18|19)$/.test(part.name)) ?? parts[0];
    const center = parent.worldToLocal(new Box3().setFromObject(tire).getCenter(new Vector3()));
    const pivot = new Group();
    const spin = new Group();
    pivot.position.copy(center);
    parent.add(pivot);
    pivot.add(spin);
    for (const part of parts) spin.attach(part);
    const radius = (new Box3().setFromObject(tire).max.y - new Box3().setFromObject(tire).min.y) / 2;
    return [{ pivot, spin, front, radius: Math.max(0.01, radius) }];
  });

  return {
    body,
    updateAppearance: appearance.update,
    update(x: number, steering: number, distance: number, reducedMotion: boolean) {
      body.position.x = x;
      body.rotation.z = reducedMotion ? 0 : -steering * 0.047;
      for (const { pivot, spin, front, radius } of wheels) {
        spin.rotation.x = (distance / radius) % (2 * Math.PI);
        if (front) pivot.rotation.y = reducedMotion ? 0 : -steering * 0.14;
      }
    },
    dispose: appearance.dispose,
  };
}
