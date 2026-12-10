import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import {
  getStoryChapter,
  isStoryChapterId,
  storyChapters,
} from '@/features/story/story-catalog';

import {
    initialEconomy,
    type EconomyData,
    type EconomyState,
    type PurchaseResult,
    type StorySettlement,
    type ShopItemId,
    type StoredShopItemId,
} from './economy-types';

const storageKey = 'aventuras.economy';

const listeners = new Set<() => void>();

let snapshot: EconomyState = {
    ...initialEconomy,
    ready: false,
    error: null,
};

let hydration: Promise<void> | undefined;

let operationQueue: Promise<unknown> = Promise.resolve();
const storySettlementLimit = 128;

function publish(next: EconomyState) {
    snapshot = next;

    for (const listener of listeners) {
        listener();
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

function getSnapshot() {
    return snapshot;
}

function isStorySettlement(value: unknown): value is StorySettlement {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const settlement = value as Record<string, unknown>;
    return (
      typeof settlement.runId === 'string' &&
      settlement.runId.length > 0 &&
      settlement.runId.length <= 128 &&
      isStoryChapterId(settlement.chapterId) &&
      Number.isSafeInteger(settlement.coinsCollected) &&
      Number(settlement.coinsCollected) >= 0 &&
      Number.isSafeInteger(settlement.firstClearReward) &&
      Number(settlement.firstClearReward) >= 0 &&
      Number.isSafeInteger(settlement.coinsCredited) &&
      Number(settlement.coinsCredited) >= 0 &&
      typeof settlement.won === 'boolean'
    );
}

function decodeStoryProgress(value: unknown): EconomyData['storyProgress'] {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return initialEconomy.storyProgress;
    }

    const progress = value as Record<string, unknown>;
    const completedChapterIds = Array.isArray(progress.completedChapterIds)
      ? [...new Set(progress.completedChapterIds.filter(isStoryChapterId))]
      : [];
    const firstClearClaimedChapterIds = Array.isArray(progress.firstClearClaimedChapterIds)
      ? [...new Set(progress.firstClearClaimedChapterIds.filter(isStoryChapterId))]
      : [];
    const settlements = Array.isArray(progress.settlements)
      ? progress.settlements.filter(isStorySettlement).slice(-storySettlementLimit)
      : [];

    return {
      completedChapterIds,
      firstClearClaimedChapterIds,
      settlements,
    };
}

function decodeEconomy(raw: string | null): EconomyData {
    if (!raw) {
        return initialEconomy;
    }

    const parsed: unknown = JSON.parse(raw);

    if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
    ) {
        throw new Error('Los datos de economía no son válidos.');
    }

    const data = parsed as Record<string, unknown>;
    if (
        data.version !== 1 ||
        !Number.isSafeInteger(data.balance) ||
        Number(data.balance) < 0 ||
        !Array.isArray(data.ownedItems)
    ) {
        throw new Error('Los datos de economía no son válidos.');
    }

    const ownedItems = data.ownedItems.filter(
        (item: unknown): item is StoredShopItemId =>
            typeof item === 'string' &&
            /^(vehicles|body-colors|paint-finishes|rims|rim-colors|window-tints|decals|lights|accessories):.+$/.test(item),
    );

    return {
        version: 1,
        balance: Number(data.balance),
        ownedItems: [
            ...new Set([
                ...initialEconomy.ownedItems,
                ...ownedItems,
            ]),
        ],
        storyProgress: decodeStoryProgress(data.storyProgress),
    };
}

function hydrate() {
    hydration ??= AsyncStorage
        .getItem(storageKey)
        .then(decodeEconomy)
        .then((data) => {
            publish({
                ...data,
                ready: true,
                error: null,
            });
        })
        .catch((cause: unknown) => {
            publish({
                ...snapshot,
                ready: false,
                error:
                    cause instanceof Error
                        ? cause.message
                        : 'No se pudo cargar la economía.',
            });

            hydration = undefined;

            throw cause;
        });

    return hydration;
}

async function persist(data: EconomyData) {
    await AsyncStorage.setItem(
        storageKey,
        JSON.stringify(data),
    );

    publish({
        ...data,
        ready: true,
        error: null,
    });
}

function enqueue<T>(
    operation: () => Promise<T>,
): Promise<T> {
    const result = operationQueue.then(operation);

    operationQueue = result.catch(() => undefined);

    return result;
}

export function useEconomy() {
    const state = useSyncExternalStore(
        subscribe,
        getSnapshot,
    );

    useEffect(() => {
        void hydrate().catch(() => undefined);
    }, []);

    return state;
}

export function retryEconomy() {
    return hydrate();
}

export function ensureOwnedItems(itemIds: readonly ShopItemId[]): Promise<void> {
    return enqueue(async () => {
        await hydrate();

        const ownedItems = new Set(snapshot.ownedItems);
        const missingItems = [...new Set(itemIds)].filter((itemId) => !ownedItems.has(itemId));

        if (missingItems.length === 0) {
            return;
        }

        try {
            await persist({
                version: 1,
                balance: snapshot.balance,
                ownedItems: [...snapshot.ownedItems, ...missingItems],
                storyProgress: snapshot.storyProgress,
            });
        } catch (cause) {
            publish({
                ...snapshot,
                error: cause instanceof Error
                    ? cause.message
                    : 'No se pudo guardar la colección.',
            });
            throw cause;
        }
    });
}

export async function getEconomyData(): Promise<EconomyData> {
    await hydrate();
    return {
        version: 1,
        balance: snapshot.balance,
        ownedItems: [...snapshot.ownedItems],
        storyProgress: {
            completedChapterIds: [...snapshot.storyProgress.completedChapterIds],
            firstClearClaimedChapterIds: [...snapshot.storyProgress.firstClearClaimedChapterIds],
            settlements: [...snapshot.storyProgress.settlements],
        },
    };
}

export function addCoins(amount: number): Promise<void> {
    if (!Number.isSafeInteger(amount) || amount < 0) {
        return Promise.reject(
            new Error('Cantidad de monedas no válida.'),
        );
    }

    return enqueue(async () => {
        await hydrate();

        if (amount === 0) {
            return;
        }

        const balance = snapshot.balance + amount;

        if (!Number.isSafeInteger(balance)) {
            throw new Error('El saldo supera el límite permitido.');
        }

        await persist({
            version: 1,
            balance,
            ownedItems: snapshot.ownedItems,
            storyProgress: snapshot.storyProgress,
        });
    });
}

export function purchaseItem(
    itemId: ShopItemId,
    price: number,
): Promise<PurchaseResult> {
    if (!Number.isSafeInteger(price) || price <= 0) {
        return Promise.reject(
            new Error('El precio del artículo no es válido.'),
        );
    }

    return enqueue(async () => {
        await hydrate();

        if (snapshot.ownedItems.includes(itemId)) {
            return 'already-owned';
        }

        if (snapshot.balance < price) {
            return 'insufficient-funds';
        }

        await persist({
            version: 1,
            balance: snapshot.balance - price,
            ownedItems: [
                ...snapshot.ownedItems,
                itemId,
            ],
            storyProgress: snapshot.storyProgress,
        });

        return 'success';
    });
}

export type StorySettlementResult = StorySettlement & { duplicate: boolean };

export function settleStoryRun(input: {
    runId: string;
    chapterId: string;
    coinsCollected: number;
    won: boolean;
}): Promise<StorySettlementResult> {
    if (
        typeof input.runId !== 'string' ||
        input.runId.length === 0 ||
        input.runId.length > 128 ||
        !isStoryChapterId(input.chapterId) ||
        !Number.isSafeInteger(input.coinsCollected) ||
        input.coinsCollected < 0 ||
        typeof input.won !== 'boolean'
    ) {
        return Promise.reject(new Error('El resultado del capítulo no es válido.'));
    }

    return enqueue(async () => {
        await hydrate();

        const existing = snapshot.storyProgress.settlements.find(
            (settlement) => settlement.runId === input.runId,
        );
        if (existing) return { ...existing, duplicate: true };

        const chapter = getStoryChapter(input.chapterId);
        if (!chapter) {
            throw new Error('No se encontró el capítulo que se va a guardar.');
        }

        const completedChapterIds = new Set(snapshot.storyProgress.completedChapterIds);
        const chapterIndex = storyChapters.findIndex((chapter) => chapter.id === input.chapterId);
        const previousChapter = chapterIndex > 0 ? storyChapters[chapterIndex - 1] : undefined;
        if (previousChapter && !completedChapterIds.has(previousChapter.id)) {
            throw new Error('Completa el capítulo anterior antes de guardar este resultado.');
        }
        const firstClearClaimedChapterIds = new Set(
            snapshot.storyProgress.firstClearClaimedChapterIds,
        );
        const firstClearReward = input.won && !firstClearClaimedChapterIds.has(chapter.id)
            ? chapter.firstClearReward
            : 0;
        const coinsCredited = input.coinsCollected + firstClearReward;
        const balance = snapshot.balance + coinsCredited;

        if (!Number.isSafeInteger(balance)) {
            throw new Error('El saldo supera el límite permitido.');
        }

        if (input.won) {
            completedChapterIds.add(chapter.id);
            firstClearClaimedChapterIds.add(chapter.id);
        }

        const settlement: StorySettlement = {
            runId: input.runId,
            chapterId: chapter.id,
            coinsCollected: input.coinsCollected,
            firstClearReward,
            coinsCredited,
            won: input.won,
        };
        const storyProgress: EconomyData['storyProgress'] = {
            completedChapterIds: [...completedChapterIds],
            firstClearClaimedChapterIds: [...firstClearClaimedChapterIds],
            settlements: [
                ...snapshot.storyProgress.settlements,
                settlement,
            ].slice(-storySettlementLimit),
        };

        await persist({
            version: 1,
            balance,
            ownedItems: snapshot.ownedItems,
            storyProgress,
        });

        return { ...settlement, duplicate: false };
    });
}