import { getShopItemById } from '@/features/shop/catalog/shop-catalog';
import type { ShopCategory, ShopItemId } from '@/features/economy/economy-types';

import { defaultVehicleId, type VehicleId } from './vehicle-catalog';

type CategoryItemId<Category extends ShopCategory> = Extract<
  ShopItemId,
  `${Category}:${string}`
>;

export type VehicleConfiguration = {
  bodyColor: CategoryItemId<'body-colors'>;
  paintFinish: CategoryItemId<'paint-finishes'>;
  rimColor: CategoryItemId<'rim-colors'>;
};

export type VehicleConfigurations = Record<VehicleId, VehicleConfiguration>;

export type GarageConfiguration = {
  version: 4;
  equippedVehicleId: VehicleId;
  configurations: VehicleConfigurations;
};

export const originalConfiguration: VehicleConfiguration = {
  bodyColor: 'body-colors:original',
  paintFinish: 'paint-finishes:original',
  rimColor: 'rim-colors:original',
};

export const originalVehicleConfigurations: VehicleConfigurations = {
  sports: { ...originalConfiguration },
  explorer: { ...originalConfiguration },
  messenger: { ...originalConfiguration },
};

export const originalGarageConfiguration: GarageConfiguration = {
  version: 4,
  equippedVehicleId: defaultVehicleId,
  configurations: originalVehicleConfigurations,
};

const legacyPaints: Record<string, CategoryItemId<'body-colors'>> = {
  original: 'body-colors:original',
  blue: 'body-colors:electric-blue',
  green: 'body-colors:emerald-green',
  white: 'body-colors:pearl-white',
  black: 'body-colors:obsidian-black',
};

const legacyRimColors: Record<string, CategoryItemId<'rim-colors'>> = {
  original: 'rim-colors:original',
  graphite: 'rim-colors:graphite',
  bronze: 'rim-colors:bronze',
  silver: 'rim-colors:silver',
};

function isVehicleId(value: unknown): value is VehicleId {
  return value === 'sports' || value === 'explorer' || value === 'messenger';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function decodeItemId<Category extends ShopCategory>(
  category: Category,
  value: unknown,
  fallback: CategoryItemId<Category>,
): CategoryItemId<Category> {
  if (
    typeof value !== 'string' ||
    !value.startsWith(`${category}:`)
  ) {
    return fallback;
  }

  const item = getShopItemById(value as ShopItemId);
  return item?.category === category
    ? item.id as CategoryItemId<Category>
    : fallback;
}

function decodeVehicleConfiguration(data: unknown): VehicleConfiguration {
  if (!isRecord(data)) return { ...originalConfiguration };

  return {
    bodyColor: decodeItemId(
      'body-colors',
      data.bodyColor ?? legacyPaints[String(data.paint)],
      originalConfiguration.bodyColor,
    ),
    paintFinish: decodeItemId(
      'paint-finishes',
      data.paintFinish,
      originalConfiguration.paintFinish,
    ),
    rimColor: decodeItemId(
      'rim-colors',
      data.rimColor ?? legacyRimColors[String(data.rims)],
      originalConfiguration.rimColor,
    ),
  };
}

export function getLegacyConfigurationItems(raw: string | null): ShopItemId[] {
  if (!raw) return [];

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!isRecord(value) || ![1, 2, 3].includes(Number(value.version))) return [];

  const legacyConfigurations =
    value.version === 1 || value.version === 2
      ? [value.configuration]
      : isRecord(value.configurations)
        ? Object.values(value.configurations)
        : [];
  const items = new Set<ShopItemId>();

  for (const configuration of legacyConfigurations) {
    if (!isRecord(configuration)) continue;
    const paint = legacyPaints[String(configuration.paint)];
    const rims = legacyRimColors[String(configuration.rims)];
    if (paint && paint !== 'body-colors:original') items.add(paint);
    if (rims && rims !== 'rim-colors:original') items.add(rims);
  }

  return [...items];
}

export function decodeGarageConfiguration(raw: string | null): GarageConfiguration {
  if (!raw) return originalGarageConfiguration;

  const data: unknown = JSON.parse(raw);
  if (!isRecord(data)) return originalGarageConfiguration;
  const version = data.version;

  if (version === 1 || version === 2) {
    return {
      version: 4,
      equippedVehicleId: defaultVehicleId,
      configurations: {
        ...originalVehicleConfigurations,
        sports: decodeVehicleConfiguration(data.configuration),
      },
    };
  }

  if (version !== 3 && version !== 4) return originalGarageConfiguration;

  const configurations = isRecord(data.configurations) ? data.configurations : {};

  return {
    version: 4,
    equippedVehicleId: isVehicleId(data.equippedVehicleId)
      ? data.equippedVehicleId
      : defaultVehicleId,
    configurations: {
      sports: decodeVehicleConfiguration(configurations.sports),
      explorer: decodeVehicleConfiguration(configurations.explorer),
      messenger: decodeVehicleConfiguration(configurations.messenger),
    },
  };
}

export function decodeConfiguration(raw: string | null): VehicleConfiguration {
  const garage = decodeGarageConfiguration(raw);
  return garage.configurations[garage.equippedVehicleId];
}
