export type ShopCategory =
    | 'vehicles'
    | 'body-colors'
    | 'paint-finishes'
    | 'rims'
    | 'rim-colors'
    | 'window-tints'
    | 'decals'
    | 'lights'
    | 'accessories';

export type ShopItemId = `${ShopCategory}:${string}`;

export type EconomyData = {
    version: 1;
    balance: number;
    ownedItems: ShopItemId[];
};

export type EconomyState = EconomyData & {
    ready: boolean;
    error: string | null;
};

export type PurchaseResult =
    | 'success'
    | 'already-owned'
    | 'insufficient-funds';

export const initialEconomy: EconomyData = {
    version: 1,
    balance: 0,
    ownedItems: ['vehicles:sports'],
};