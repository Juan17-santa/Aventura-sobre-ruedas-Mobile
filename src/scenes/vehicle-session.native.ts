import { useEffect, useSyncExternalStore } from 'react';

import { loadVehicle, type VehicleStage } from './load-vehicle.native';

export type Vehicle = Awaited<ReturnType<typeof loadVehicle>>;
type VehicleState =
  | { status: 'idle' }
  | { status: 'loading'; stage: VehicleStage }
  | { status: 'ready'; vehicle: Vehicle }
  | { status: 'error'; message: string };

let state: VehicleState = { status: 'idle' };
const listeners = new Set<() => void>();

function publish(next: VehicleState) {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getSnapshot() {
  return state;
}

export function prepareVehicle() {
  if (state.status === 'loading' || state.status === 'ready') return;

  void loadVehicle((stage) => publish({ status: 'loading', stage })).then(
    (vehicle) => {
      publish({ status: 'ready', vehicle });
    },
    (cause: unknown) => publish({
      status: 'error',
      message: cause instanceof Error ? cause.message : 'No se pudo preparar el vehículo.',
    }),
  );
}

export function useVehicle(enabled = true) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    if (enabled && state.status === 'idle') prepareVehicle();
  }, [enabled]);

  return snapshot;
}

export const vehicleStageLabels: Record<VehicleStage, string> = {
  asset: 'Localizando el vehículo…',
  read: 'Leyendo el modelo…',
  parse: 'Preparando la geometría…',
  textures: 'Preparando las texturas…',
};
