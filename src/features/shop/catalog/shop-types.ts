import { Ionicons } from '@expo/vector-icons';

import type {
    ShopCategory,
    ShopItemId,
} from '@/features/economy/economy-types';
import type { VehicleId } from '@/vehicles/vehicle-catalog';

export type ShopItemVisual =
    | { type: 'image'; source: number }
    | { type: 'swatch'; color: string }
    | {
        type: 'icon';
        name: keyof typeof Ionicons.glyphMap;
        color: string;
    };

export type ShopCatalogItem = {
    id: ShopItemId;
    category: ShopCategory;
    name: string;
    description: string;
    price: number;
    initiallyAvailable: boolean;
    initiallyOwned?: boolean;
    compatibleVehicleIds?: readonly VehicleId[];
    visual: ShopItemVisual;
    provisional?: boolean;
};

export type ShopCategoryDefinition = {
    id: ShopCategory;
    name: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
};
