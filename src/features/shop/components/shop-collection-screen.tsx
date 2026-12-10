import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import Animated, {
    useAnimatedScrollHandler,
    useSharedValue,
} from 'react-native-reanimated';
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    purchaseItem,
    useEconomy,
} from '@/features/economy/economy-store';
import type {
    ShopCategory,
    ShopItemId,
} from '@/features/economy/economy-types';

import {
    getShopItems,
    isShopItemOwned,
    shopCategories,
    type ShopCatalogItem,
} from '../catalog/shop-catalog';
import ShopItemCard from './shop-item-card';
import ShopStickyHeader from './shop-sticky-header';

const backdrop = require('@/assets/images/industrial-garage.jpg');

function formatCoins(coins: number) {
    return coins.toLocaleString('es-CO');
}

export default function ShopCollectionScreen({
    category,
}: {
    category: ShopCategory | null;
}) {
    const economy = useEconomy();
    const [purchasingItemId, setPurchasingItemId] =
        useState<ShopItemId | null>(null);
    const purchaseLock = useRef(false);
    const scrollY = useSharedValue(0);
    const scrollHandler = useAnimatedScrollHandler((event) => {
        scrollY.value = event.contentOffset.y;
    });
    const items = category ? getShopItems(category) : [];
    const categoryDefinition = shopCategories.find(
        (shopCategory) => shopCategory.id === category,
    );

    function goBack() {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)/shop');
        }
    }

    async function handlePurchase(item: ShopCatalogItem) {
        if (
            purchaseLock.current ||
            !economy.ready ||
            economy.error ||
            !item.initiallyAvailable ||
            item.price <= 0 ||
            isShopItemOwned(item, economy.ownedItems)
        ) {
            return;
        }

        purchaseLock.current = true;
        setPurchasingItemId(item.id);

        try {
            const result = await purchaseItem(item.id, item.price);

            switch (result) {
                case 'success':
                    Alert.alert(
                        '¡Artículo adquirido!',
                        `${item.name} ya está en tu colección y se podrá usar en los vehículos compatibles.`,
                    );
                    break;
                case 'already-owned':
                    Alert.alert(
                        'Artículo adquirido',
                        'Este artículo ya está en tu colección.',
                    );
                    break;
                case 'insufficient-funds':
                    Alert.alert(
                        'Monedas insuficientes',
                        'No tienes saldo suficiente para esta compra.',
                    );
                    break;
            }
        } catch {
            Alert.alert(
                'Error en la compra',
                'No se pudo completar la compra. Inténtalo nuevamente.',
            );
        } finally {
            purchaseLock.current = false;
            setPurchasingItemId(null);
        }
    }

    function confirmPurchase(item: ShopCatalogItem) {
        if (
            !economy.ready ||
            economy.error ||
            purchaseLock.current ||
            !item.initiallyAvailable ||
            item.price <= 0 ||
            economy.balance < item.price ||
            isShopItemOwned(item, economy.ownedItems)
        ) {
            return;
        }

        Alert.alert(
            'Confirmar compra',
            `¿Deseas adquirir ${item.name} por ${formatCoins(item.price)} monedas?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Comprar',
                    onPress: () => {
                        void handlePurchase(item);
                    },
                },
            ],
            { cancelable: true },
        );
    }

    return (
        <View style={styles.page}>
            <StatusBar style="light" />
            <Image
                source={backdrop}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessible={false}
            />
            <View style={styles.scrim} pointerEvents="none" />

            <SafeAreaView
                style={styles.safe}
                edges={['top', 'left', 'right']}
            >
                <ShopStickyHeader scrollY={scrollY}>
                    <View style={styles.header}>
                        <View style={styles.headerTitle}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Volver a la tienda"
                                onPress={goBack}
                                style={styles.backButton}
                            >
                                <Ionicons
                                    name="arrow-back"
                                    size={24}
                                    color="#ffc774"
                                />
                            </Pressable>
                            <Text
                                accessibilityRole="header"
                                style={styles.title}
                            >
                                {categoryDefinition?.name ?? 'Colección no disponible'}
                            </Text>
                        </View>

                        <View
                            style={styles.balance}
                            accessible
                            accessibilityLabel={
                                economy.ready
                                    ? `${formatCoins(economy.balance)} monedas`
                                    : 'Cargando saldo de monedas'
                            }
                        >
                            <Ionicons
                                name="logo-bitcoin"
                                size={25}
                                color="#ffc774"
                            />
                            <Text style={styles.balanceText}>
                                {economy.error
                                    ? '!'
                                    : economy.ready
                                        ? formatCoins(economy.balance)
                                        : '...'}
                            </Text>
                        </View>
                    </View>
                </ShopStickyHeader>

                <Animated.ScrollView
                    style={styles.scroll}
                    onScroll={scrollHandler}
                    scrollEventThrottle={16}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <Text style={styles.subtitle}>
                        {categoryDefinition?.description ??
                            'No encontramos esta colección.'}
                    </Text>

                    {economy.error && (
                        <Text
                            accessibilityRole="alert"
                            style={styles.error}
                        >
                            No se pudo cargar el saldo. Las compras están
                            desactivadas.
                        </Text>
                    )}

                    {items.length > 0 ? (
                        <View style={styles.catalog}>
                            {items.map((item) => (
                                <ShopItemCard
                                    key={item.id}
                                    item={item}
                                    balance={economy.balance}
                                    owned={isShopItemOwned(
                                        item,
                                        economy.ownedItems,
                                    )}
                                    ready={economy.ready}
                                    error={economy.error}
                                    purchasing={purchasingItemId !== null}
                                    onPurchase={() => {
                                        confirmPurchase(item);
                                    }}
                                />
                            ))}
                        </View>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons
                                name="time-outline"
                                size={38}
                                color="#ffc774"
                            />
                            <Text style={styles.emptyTitle}>
                                Próximamente
                            </Text>
                            <Text style={styles.description}>
                                Estamos preparando artículos para esta
                                colección. No hay compras disponibles todavía.
                            </Text>
                        </View>
                    )}
                </Animated.ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: '#171310',
    },
    safe: {
        flex: 1,
    },
    scroll: {
        flex: 1,
    },
    scrim: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(17,13,10,0.70)',
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: 18,
        paddingBottom: 20,
        gap: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    headerTitle: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    backButton: {
        width: 48,
        height: 48,
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        flexShrink: 1,
        color: '#fff4de',
        fontSize: 26,
        fontWeight: '900',
    },
    balance: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        minWidth: 85,
        paddingHorizontal: 13,
        paddingVertical: 9,
        backgroundColor: '#32251c',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 24,
    },
    balanceText: {
        color: '#ffc774',
        fontSize: 20,
        fontWeight: '900',
    },
    subtitle: {
        color: '#ead8bf',
        fontSize: 15,
        lineHeight: 22,
    },
    description: {
        color: '#ead8bf',
        fontSize: 13,
        lineHeight: 19,
    },
    error: {
        color: '#ffaaaa',
        fontSize: 14,
        lineHeight: 20,
    },
    catalog: {
        gap: 16,
    },
    emptyState: {
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 22,
        paddingVertical: 38,
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 14,
    },
    emptyTitle: {
        color: '#fff4de',
        fontSize: 21,
        fontWeight: '900',
    },
});
