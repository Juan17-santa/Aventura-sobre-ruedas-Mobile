export const paints = [
  { id: 'original', label: 'Rojo (original)', color: '#a82d2c' },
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

export const originalConfiguration: VehicleConfiguration = {
  paint: 'original', rims: 'original',
};

export function decodeConfiguration(raw: string | null): VehicleConfiguration {
  if (!raw) return originalConfiguration;
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== 'object' || !('version' in data) || (data.version !== 1 && data.version !== 2) ||
      !('configuration' in data) || !data.configuration || typeof data.configuration !== 'object') {
    return originalConfiguration;
  }
  const value = data.configuration as Record<string, unknown>;
  return {
    paint: paints.find((option) => option.id === value.paint)?.id ?? 'original',
    rims: rims.find((option) => option.id === value.rims)?.id ?? 'original',
  };
}
