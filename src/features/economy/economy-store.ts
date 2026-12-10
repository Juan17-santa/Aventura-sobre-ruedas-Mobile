import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import {
    initialEconomy,
    type EconomyData,
    type EconomyState,
    type PurchaseResult,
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

function decodeEconomy(raw: string | null): EconomyData {
    if (!raw) {
        return initialEconomy;
    }

    const data = JSON.parse(raw);

    if (
        !data ||
        data.version !== 1 ||
        !Number.isSafeInteger(data.balance) ||
        data.balance < 0 ||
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
        balance: data.balance,
        ownedItems: [
            ...new Set([
                ...initialEconomy.ownedItems,
                ...ownedItems,
            ]),
        ],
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
        });

        return 'success';
    });
}