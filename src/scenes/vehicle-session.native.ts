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

export function prepareVehicle(
  vehicleId: VehicleId = defaultVehicleId,
) {
  if (
    (state.status === 'loading' || state.status === 'ready') &&
    state.vehicleId === vehicleId
  ) {
    return;
  }

  const currentRequest = ++requestId;

  const previousVehicle =
    state.status === 'ready' ? state.vehicle : undefined;

  publish({
    status: 'loading',
    vehicleId,
    stage: 'asset',
  });

  void loadVehicle(vehicleId, (stage) => {
    if (currentRequest !== requestId) return;

    publish({
      status: 'loading',
      vehicleId,
      stage,
    });
  }).then(
    (vehicle) => {
      if (previousVehicle) {
        disposeVehicle(previousVehicle.scene);
      }

      if (currentRequest !== requestId) {
        disposeVehicle(vehicle.scene);
        return;
      }

      publish({
        status: 'ready',
        vehicleId,
        vehicle,
      });
    },
    (cause: unknown) => {
      if (previousVehicle) {
        disposeVehicle(previousVehicle.scene);
      }

      if (currentRequest !== requestId) return;

      publish({
        status: 'error',
        vehicleId,
        message:
          cause instanceof Error
            ? cause.message
            : 'No se pudo preparar el vehículo.',
      });
    },
  );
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