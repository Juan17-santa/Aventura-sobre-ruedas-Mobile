import { vehicleList } from '@/vehicles/vehicle-catalog';

import type { ShopCatalogItem } from './shop-types';

export const vehicleShopItems: readonly ShopCatalogItem[] = vehicleList.map(
    (vehicle): ShopCatalogItem => ({
        id: `vehicles:${vehicle.id}`,
        category: 'vehicles',
        name: vehicle.name,
        description: vehicle.description,
        price: vehicle.price,
        initiallyAvailable: true,
        initiallyOwned: vehicle.defaultUnlocked,
        visual: { type: 'image', source: vehicle.preview },
    }),
);
