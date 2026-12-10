export type VehicleId =
    | 'sports'
    | 'explorer'
    | 'messenger';

export type VehicleDefinition = {
    id: VehicleId;
    name: string;
    description: string;
    asset: number;
    preview: number;
    price: number;
    defaultUnlocked: boolean;
};

export const vehicleCatalog: Record<
    VehicleId,
    VehicleDefinition
> = {
    sports: {
        id: 'sports',
        name: 'Deportivo',
        description: 'Velocidad y agilidad para cada aventura.',
        asset: require('@/assets/models/vehicles/sports-car-mobile.glb'),
        preview: require('@/assets/images/vehicles/sports.png'),
        price: 0,
        defaultUnlocked: true,
    },

    explorer: {
        id: 'explorer',
        name: 'Explorador',
        description: 'Preparado para descubrir nuevos caminos.',
        asset: require('@/assets/models/vehicles/explorer-car-mobile.glb'),
        preview: require('@/assets/images/vehicles/explorer.png'),
        price: 2500,
        defaultUnlocked: false,
    },

    messenger: {
        id: 'messenger',
        name: 'Mensajero',
        description: 'Un compañero versátil para grandes recorridos.',
        asset: require('@/assets/models/vehicles/messenger-car-mobile.glb'),
        preview: require('@/assets/images/vehicles/messenger.png'),
        price: 1000,
        defaultUnlocked: false,
    },
};

export const vehicleList = Object.values(vehicleCatalog);

export const defaultVehicleId: VehicleId = 'sports';