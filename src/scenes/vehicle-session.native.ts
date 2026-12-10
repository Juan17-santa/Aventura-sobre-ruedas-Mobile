import { useEffect, useSyncExternalStore } from 'react';

import {
  defaultVehicleId,
  type VehicleId,
} from '@/vehicles/vehicle-catalog';

import {
  disposeVehicle,
  loadVehicle,
  type VehicleStage,
} from './load-vehicle.native';

export type Vehicle = Awaited<ReturnType<typeof loadVehicle>>;

type VehicleResources = {
  references: number;
  disposalRequested: boolean;
  disposed: boolean;
};

type VehicleLoadRequest = {
  id: number;
  vehicleId: VehicleId;
};

type VehicleState =
  | { status: 'idle' }
  | {
    status: 'loading';
    vehicleId: VehicleId;
    stage: VehicleStage;
  }
  | {
    status: 'ready';
    vehicleId: VehicleId;
    vehicle: Vehicle;
  }
  | {
    status: 'error';
    vehicleId: VehicleId;
    message: string;
  };

let state: VehicleState = { status: 'idle' };
let requestId = 0;
let activeLoad: VehicleLoadRequest | undefined;
let queuedLoad: VehicleLoadRequest | undefined;
const vehicleResources = new WeakMap<Vehicle, VehicleResources>();

const listeners = new Set<() => void>();

function publish(next: VehicleState) {
  state = next;

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function resourcesFor(vehicle: Vehicle) {
  let resources = vehicleResources.get(vehicle);
  if (!resources) {
    resources = { references: 0, disposalRequested: false, disposed: false };
    vehicleResources.set(vehicle, resources);
  }
  return resources;
}

function disposeWhenUnused(vehicle: Vehicle) {
  const resources = resourcesFor(vehicle);
  if (resources.disposed) return;

  resources.disposalRequested = true;
  if (resources.references > 0) return;

  resources.disposed = true;
  resources.disposalRequested = false;
  disposeVehicle(vehicle.scene);
}

export function retainVehicleResources(vehicle: Vehicle) {
  const resources = resourcesFor(vehicle);
  if (resources.disposed) {
    throw new Error('No se pueden retener los recursos de un vehículo liberado.');
  }

  resources.references += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    resources.references -= 1;

    if (resources.references === 0 && resources.disposalRequested) {
      disposeWhenUnused(vehicle);
    }
  };
}

function finishLoad(request: VehicleLoadRequest) {
  if (activeLoad !== request) return;

  activeLoad = undefined;
  const nextLoad = queuedLoad;
  queuedLoad = undefined;

  if (nextLoad?.id === requestId) {
    startLoad(nextLoad);
  }
}

function startLoad(request: VehicleLoadRequest) {
  activeLoad = request;

  void loadVehicle(request.vehicleId, (stage) => {
    if (request.id !== requestId) return;

    publish({
      status: 'loading',
      vehicleId: request.vehicleId,
      stage,
    });
  }).then(
    (vehicle) => {
      if (request.id !== requestId) {
        disposeWhenUnused(vehicle);
      } else {
        publish({
          status: 'ready',
          vehicleId: request.vehicleId,
          vehicle,
        });
      }

      finishLoad(request);
    },
    (cause: unknown) => {
      if (request.id === requestId) {
        publish({
          status: 'error',
          vehicleId: request.vehicleId,
          message:
            cause instanceof Error
              ? cause.message
              : 'No se pudo preparar el vehículo.',
        });
      }

      finishLoad(request);
    },
  );
}

export function prepareVehicle(
  vehicleId: VehicleId = defaultVehicleId,
) {
  if (
    (state.status === 'loading' || state.status === 'ready') &&
    state.vehicleId === vehicleId
  ) {
    return;
  }

  const request = { id: ++requestId, vehicleId };

  const previousVehicle =
    state.status === 'ready' ? state.vehicle : undefined;

  publish({
    status: 'loading',
    vehicleId,
    stage: 'asset',
  });
  if (previousVehicle) {
    disposeWhenUnused(previousVehicle);
  }

  if (activeLoad) {
    if (activeLoad.vehicleId === vehicleId) {
      activeLoad.id = request.id;
      queuedLoad = undefined;
    } else {
      queuedLoad = request;
    }
    return;
  }

  startLoad(request);
}

const idleState: VehicleState = { status: 'idle' };

export function useVehicle(
  enabled = true,
  vehicleId: VehicleId = defaultVehicleId,
) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
  );

  useEffect(() => {
    if (!enabled) return;

    if (
      state.status === 'idle' ||
      state.vehicleId !== vehicleId
    ) {
      prepareVehicle(vehicleId);
    }
  }, [enabled, vehicleId]);

  if (
    !enabled ||
    snapshot.status === 'idle' ||
    snapshot.vehicleId !== vehicleId
  ) {
    return idleState;
  }

  return snapshot;
}

export const vehicleStageLabels: Record<VehicleStage, string> = {
  asset: 'Localizando el vehículo…',
  read: 'Leyendo el modelo…',
  parse: 'Preparando la geometría…',
  textures: 'Preparando las texturas…',
};