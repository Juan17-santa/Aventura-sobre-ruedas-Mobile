import type {
    ShopCategory,
    ShopItemId,
} from '@/features/economy/economy-types';
import type { VehicleId } from '@/vehicles/vehicle-catalog';

import { accessoryItems } from './accessories';
import { bodyColorItems } from './body-colors';
import { decalItems } from './decals';
import { lightItems } from './lights';
import { paintFinishItems } from './paint-finishes';
import { rimColorItems } from './rim-colors';
import { rimItems } from './rims';
import type { ShopCatalogItem, ShopCategoryDefinition } from './shop-types';
import { vehicleShopItems } from './vehicles';
import { windowTintItems } from './window-tints';

export type {
    ShopCatalogItem,
    ShopCategoryDefinition,
    ShopItemVisual,
} from './shop-types';

export const shopCategories: readonly ShopCategoryDefinition[] = [
    {
        id: 'vehicles',
        name: 'Vehículos',
        description: 'Desbloquea nuevos compañeros de aventura.',
        icon: 'car-sport-outline',
        color: '#ffc774',
    },
    {
        id: 'body-colors',
        name: 'Colores de carrocería',
        description: 'Encuentra el color perfecto para tu vehículo.',
        icon: 'color-palette-outline',
        color: '#79b8f2',
    },
    {
        id: 'paint-finishes',
        name: 'Acabados de pintura',
        description: 'Dale un acabado único a tu carro.',
        icon: 'brush-outline',
        color: '#c3a4ed',
    },
    {
        id: 'rims',
        name: 'Diseños de rines',
        description: 'Renueva el estilo de tus ruedas.',
        icon: 'disc-outline',
        color: '#cbd5e1',
    },
    {
        id: 'rim-colors',
        name: 'Colores de rines',
        description: 'Personaliza hasta el último detalle.',
        icon: 'color-fill-outline',
        color: '#d6a275',
    },
    {
        id: 'window-tints',
        name: 'Tintado de cristales',
        description: 'Transforma la apariencia de tus ventanas.',
        icon: 'layers-outline',
        color: '#80bcb8',
    },
    {
        id: 'decals',
        name: 'Vinilos y diseños',
        description: 'Haz que tu vehículo sea único.',
        icon: 'sparkles-outline',
        color: '#ec8989',
    },
    {
        id: 'lights',
        name: 'Luces decorativas',
        description: 'Ilumina tus aventuras con nuevos estilos.',
        icon: 'bulb-outline',
        color: '#e7d175',
    },
    {
        id: 'accessories',
        name: 'Accesorios',
        description: 'Completa el estilo de tu vehículo.',
        icon: 'construct-outline',
        color: '#a1c397',
    },
];

const allShopItems: readonly ShopCatalogItem[] = [
    ...vehicleShopItems,
    ...bodyColorItems,
    ...paintFinishItems,
    ...rimItems,
    ...rimColorItems,
    ...windowTintItems,
    ...decalItems,
    ...lightItems,
    ...accessoryItems,
];

export function getShopItems(category: ShopCategory): ShopCatalogItem[] {
    return allShopItems.filter((item) => item.category === category);
}

export function getAllShopItems(): ShopCatalogItem[] {
    return [...allShopItems];
}

export function hasAvailableItems(category: ShopCategory) {
    return getShopItems(category).some((item) => item.initiallyAvailable);
}

export function isShopCategory(value: string): value is ShopCategory {
    return shopCategories.some((category) => category.id === value);
}

export function isShopItemOwned(
    item: ShopCatalogItem,
    ownedItems: readonly ShopItemId[],
) {
    return item.initiallyOwned === true ||
        (item.initiallyAvailable && item.price === 0) ||
        ownedItems.includes(item.id);
}

export function getOwnedShopItemsForVehicle(
    ownedItems: readonly ShopItemId[],
    vehicleId: VehicleId,
) {
    return getAllShopItems().filter((item) =>
        item.category !== 'vehicles' &&
        item.initiallyAvailable &&
        isShopItemOwned(item, ownedItems) &&
        (!item.compatibleVehicleIds || item.compatibleVehicleIds.includes(vehicleId)),
    );
}
