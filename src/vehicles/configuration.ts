import { defaultVehicleId, type VehicleId } from './vehicle-catalog';

export const paints = [
  { id: 'original', label: 'Original', color: '#a82d2c' },
  { id: 'blue', label: 'Azul', color: '#3899ff' },
  { id: 'green', label: 'Verde', color: '#3bbb89' },
  { id: 'white', label: 'Blanco', color: '#e9edf3' },
  { id: 'black', label: 'Negro', color: '#191d24' },
] as const;

export const rims = [
  { id: 'original', label: 'Original', color: '#a3a3a3' },
  { id: 'graphite', label: 'Grafito', color: '#39434c' },
  { id: 'bronze', label: 'Bronce', color: '#b77c49' },
  { id: 'silver', label: 'Plata', color: '#d8e4ee' },
] as const;

export type VehicleConfiguration = {
  paint: (typeof paints)[number]['id'];
  rims: (typeof rims)[number]['id'];
};

export type VehicleConfigurations = Record<
  VehicleId,
  VehicleConfiguration
>;

export type GarageConfiguration = {
  version: 3;
  equippedVehicleId: VehicleId;
  configurations: VehicleConfigurations;
};

export const originalConfiguration: VehicleConfiguration = {
  paint: 'original',
  rims: 'original',
};

export const originalVehicleConfigurations: VehicleConfigurations = {
  sports: { ...originalConfiguration },
  explorer: { ...originalConfiguration },
  messenger: { ...originalConfiguration },
};

export const originalGarageConfiguration: GarageConfiguration = {
  version: 3,
  equippedVehicleId: defaultVehicleId,
  configurations: originalVehicleConfigurations,
};

function isVehicleId(value: unknown): value is VehicleId {
  return (
    value === 'sports' ||
    value === 'explorer' ||
    value === 'messenger'
  );
}

function decodeVehicleConfiguration(
  data: unknown,
): VehicleConfiguration {
  if (!data || typeof data !== 'object') {
    return { ...originalConfiguration };
  }

  const value = data as Record<string, unknown>;

  return {
    paint:
      paints.find((option) => option.id === value.paint)?.id ??
      'original',

    rims:
      rims.find((option) => option.id === value.rims)?.id ??
      'original',
  };
}

export function decodeGarageConfiguration(
  raw: string | null,
): GarageConfiguration {
  if (!raw) return originalGarageConfiguration;

  const data: unknown = JSON.parse(raw);

  if (!data || typeof data !== 'object') {
    return originalGarageConfiguration;
  }

  const value = data as Record<string, unknown>;

  // Migrar configuraciones anteriores del Deportivo.
  if (value.version === 1 || value.version === 2) {
    return {
      version: 3,
      equippedVehicleId: defaultVehicleId,
      configurations: {
        ...originalVehicleConfigurations,
        sports: decodeVehicleConfiguration(value.configuration),
      },
    };
  }

  if (value.version !== 3) {
    return originalGarageConfiguration;
  }

  const configurations =
    value.configurations &&
      typeof value.configurations === 'object'
      ? (value.configurations as Record<string, unknown>)
      : {};

  return {
    version: 3,

    equippedVehicleId: isVehicleId(value.equippedVehicleId)
      ? value.equippedVehicleId
      : defaultVehicleId,

    configurations: {
      sports: decodeVehicleConfiguration(configurations.sports),
      explorer: decodeVehicleConfiguration(configurations.explorer),
      messenger: decodeVehicleConfiguration(configurations.messenger),
    },
  };
}

// Compatibilidad con el sistema anterior.
export function decodeConfiguration(
  raw: string | null,
): VehicleConfiguration {
  const garage = decodeGarageConfiguration(raw);

  return garage.configurations[garage.equippedVehicleId];
}