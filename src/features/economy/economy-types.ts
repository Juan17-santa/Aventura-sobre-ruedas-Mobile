import type { StoryChapterId } from '@/features/story/story-catalog';

export type ShopCategory =
    | 'vehicles'
    | 'body-colors'
    | 'paint-finishes'
    | 'rim-colors';

export type ShopItemId = `${ShopCategory}:${string}`;

// Kept only for decoding and preserving historical ownership records.
export type RetiredShopItemId =
    | `rims:${string}`
    | `decals:${string}`
    | `lights:${string}`
    | `accessories:${string}`
    | `window-tints:${string}`;

export type StoredShopItemId = ShopItemId | RetiredShopItemId;

export type StorySettlement = {
    runId: string;
    chapterId: StoryChapterId;
    coinsCollected: number;
    firstClearReward: number;
    coinsCredited: number;
    won: boolean;
};

export type StoryProgress = {
    completedChapterIds: StoryChapterId[];
    firstClearClaimedChapterIds: StoryChapterId[];
    settlements: StorySettlement[];
};

export type EconomyData = {
    version: 1;
    balance: number;
    ownedItems: StoredShopItemId[];
    storyProgress: StoryProgress;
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
    storyProgress: {
        completedChapterIds: [],
        firstClearClaimedChapterIds: [],
        settlements: [],
    },
};