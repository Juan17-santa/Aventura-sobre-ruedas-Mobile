import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import {
  getEconomyData,
  ensureOwnedItems,
} from '@/features/economy/economy-store';
import {
  getShopItemById,
  isShopItemOwned,
} from '@/features/shop/catalog/shop-catalog';
import type { ShopCategory } from '@/features/economy/economy-types';

import {
  decodeGarageConfiguration,
  getLegacyConfigurationItems,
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
  let decoded: GarageConfiguration | undefined;
  hydration ??= AsyncStorage.getItem(storageKey)
    .then(async (raw) => {
      const data = decodeGarageConfiguration(raw);
      decoded = data;
      const legacyItems = getLegacyConfigurationItems(raw);
      if (legacyItems.length > 0) {
        await ensureOwnedItems(legacyItems);
      }
      publish(data);
    })
    .catch(() => {
      if (!snapshot.ready) publish(decoded ?? originalGarageConfiguration);
    });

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

async function validateConfigurationOwnership(
  vehicleId: VehicleId,
  configuration: VehicleConfiguration,
) {
  const economy = await getEconomyData();
  const selectedItems: readonly [VehicleConfiguration[keyof VehicleConfiguration], ShopCategory][] = [
    [configuration.bodyColor, 'body-colors'],
    [configuration.paintFinish, 'paint-finishes'],
    [configuration.rimColor, 'rim-colors'],
  ];

  for (const [itemId, category] of selectedItems) {
    const item = getShopItemById(itemId);
    if (
      !item ||
      item.category !== category ||
      (item.compatibleVehicleIds && !item.compatibleVehicleIds.includes(vehicleId))
    ) {
      throw new Error('El artículo no es compatible con este vehículo.');
    }
    if (!isShopItemOwned(item, economy.ownedItems)) {
      throw new Error('Debes adquirir este artículo antes de equiparlo.');
    }
  }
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
    await validateConfigurationOwnership(targetVehicleId, configuration);

    await persist({
      version: 4,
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
      version: 4,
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
    await validateConfigurationOwnership(vehicleId, configuration);

    await persist({
      version: 4,
      equippedVehicleId: vehicleId,

      configurations: {
        ...snapshot.configurations,
        [vehicleId]: { ...configuration },
      },
    });
  });
}