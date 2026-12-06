import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { decodeConfiguration, originalConfiguration, type VehicleConfiguration } from './configuration';

const storageKey = 'aventuras.vehicle-configuration';
const listeners = new Set<() => void>();
let snapshot = { ready: false, configuration: originalConfiguration };
let hydration: Promise<void> | undefined;

function publish(configuration: VehicleConfiguration) {
  snapshot = { ready: true, configuration };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function hydrate() {
  hydration ??= AsyncStorage.getItem(storageKey)
    .then(decodeConfiguration)
    .catch(() => originalConfiguration)
    .then(publish);
  return hydration;
}

export function useVehicleConfiguration() {
  const state = useSyncExternalStore(subscribe, () => snapshot);
  useEffect(() => { void hydrate(); }, []);
  return state;
}

export async function saveVehicleConfiguration(configuration: VehicleConfiguration) {
  await hydrate();
  await AsyncStorage.setItem(storageKey, JSON.stringify({ version: 2, configuration }));
  publish(configuration);
}
