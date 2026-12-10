import type {
    ShopCategory,
    ShopItemId,
    StoredShopItemId,
} from '@/features/economy/economy-types';
import type { VehicleId } from '@/vehicles/vehicle-catalog';

import { bodyColorItems } from './body-colors';
import { paintFinishItems } from './paint-finishes';
import { rimColorItems } from './rim-colors';
import type { ShopCatalogItem, ShopCategoryDefinition } from './shop-types';
import { vehicleShopItems } from './vehicles';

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
        id: 'rim-colors',
        name: 'Colores de rines',
        description: 'Personaliza hasta el último detalle.',
        icon: 'color-fill-outline',
        color: '#d6a275',
    },
];

const allShopItems: readonly ShopCatalogItem[] = [
    ...vehicleShopItems,
    ...bodyColorItems,
    ...paintFinishItems,
    ...rimColorItems,
];

export function getShopItems(category: ShopCategory): ShopCatalogItem[] {
    return allShopItems.filter((item) => item.category === category);
}

export function getShopItemById(itemId: ShopItemId): ShopCatalogItem | undefined {
    return allShopItems.find((item) => item.id === itemId);
}

export function isShopItemIdForCategory<Category extends ShopCategory>(
    itemId: ShopItemId,
    category: Category,
): itemId is Extract<ShopItemId, `${Category}:${string}`> {
    return getShopItemById(itemId)?.category === category;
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
    ownedItems: readonly StoredShopItemId[],
) {
    return item.initiallyOwned === true ||
        (item.initiallyAvailable && item.price === 0) ||
        ownedItems.includes(item.id);
}

export function isShopItemIdOwned(
    itemId: ShopItemId,
    ownedItems: readonly StoredShopItemId[],
) {
    const item = getShopItemById(itemId);
    return item !== undefined && isShopItemOwned(item, ownedItems);
}

export function getOwnedShopItemsForVehicle(
    ownedItems: readonly StoredShopItemId[],
    vehicleId: VehicleId,
) {
    return getAllShopItems().filter((item) =>
        item.category !== 'vehicles' &&
        item.initiallyAvailable &&
        isShopItemOwned(item, ownedItems) &&
        (!item.compatibleVehicleIds || item.compatibleVehicleIds.includes(vehicleId)),
    );
}
