import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import {
  decodeGarageConfiguration,
  originalGarageConfiguration,
  type GarageConfiguration,
  type VehicleConfiguration,
} from './configuration';

import type { VehicleId } from './vehicle-catalog';

const storageKey = 'aventuras.vehicle-configuration';

type ConfigurationState = GarageConfiguration & {
  ready: boolean;
  configuration: VehicleConfiguration;
};

const listeners = new Set<() => void>();

let snapshot: ConfigurationState = {
  ...originalGarageConfiguration,
  ready: false,
  configuration:
    originalGarageConfiguration.configurations[
    originalGarageConfiguration.equippedVehicleId
    ],
};

let hydration: Promise<void> | undefined;

let operationQueue: Promise<unknown> = Promise.resolve();

function publish(data: GarageConfiguration) {
  snapshot = {
    ...data,
    ready: true,
    configuration: data.configurations[data.equippedVehicleId],
  };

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
  return snapshot;
}

function hydrate() {
  hydration ??= AsyncStorage
    .getItem(storageKey)
    .then(decodeGarageConfiguration)
    .catch(() => originalGarageConfiguration)
    .then(publish);

  return hydration;
}

async function persist(data: GarageConfiguration) {
  await AsyncStorage.setItem(
    storageKey,
    JSON.stringify(data),
  );

  publish(data);
}

function enqueue<T>(
  operation: () => Promise<T>,
): Promise<T> {
  const result = operationQueue.then(operation);

  operationQueue = result.catch(() => undefined);

  return result;
}

export function useVehicleConfiguration() {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
  );

  useEffect(() => {
    void hydrate();
  }, []);

  return state;
}

export function saveVehicleConfiguration(
  configuration: VehicleConfiguration,
  vehicleId?: VehicleId,
): Promise<void> {
  return enqueue(async () => {
    await hydrate();

    const targetVehicleId =
      vehicleId ?? snapshot.equippedVehicleId;

    await persist({
      version: 3,
      equippedVehicleId: snapshot.equippedVehicleId,

      configurations: {
        ...snapshot.configurations,
        [targetVehicleId]: { ...configuration },
      },
    });
  });
}

export function equipVehicle(
  vehicleId: VehicleId,
): Promise<void> {
  return enqueue(async () => {
    await hydrate();

    if (snapshot.equippedVehicleId === vehicleId) {
      return;
    }

    await persist({
      version: 3,
      equippedVehicleId: vehicleId,
      configurations: snapshot.configurations,
    });
  });
}

export function saveAndEquipVehicle(
  vehicleId: VehicleId,
  configuration: VehicleConfiguration,
): Promise<void> {
  return enqueue(async () => {
    await hydrate();

    await persist({
      version: 3,
      equippedVehicleId: vehicleId,

      configurations: {
        ...snapshot.configurations,
        [vehicleId]: { ...configuration },
      },
    });
  });
}