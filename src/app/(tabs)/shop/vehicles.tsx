import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
    useAnimatedScrollHandler,
    useSharedValue,
} from 'react-native-reanimated';
import {
    addCoins,
    purchaseItem,
    useEconomy,
} from '@/features/economy/economy-store';
import { useRef, useState } from 'react';

import { vehicleList, type VehicleDefinition, } from '@/vehicles/vehicle-catalog';
import ShopStickyHeader from '@/features/shop/components/shop-sticky-header';

const backdrop: number = require(
    '@/assets/images/industrial-garage.jpg'
);

const shopVehicles = vehicleList
    .filter((vehicle) => vehicle.price > 0)
    .sort((a, b) => a.price - b.price);

function formatCoins(coins: number) {
    return coins.toLocaleString('es-CO');
}

function ShopVehicleCard({
    vehicle,
    balance,
    owned,
    onPurchase,
}: {
    vehicle: VehicleDefinition;
    balance: number;
    owned: boolean;
    onPurchase?: () => void;
}) {
    const canPurchase =
        !owned && balance >= vehicle.price && Boolean(onPurchase);

    const missingCoins = Math.max(
        0,
        vehicle.price - balance,
    );

    return (
        <View style={styles.card}>
            <View style={styles.preview}>
                <Image
                    source={vehicle.preview}
                    style={styles.vehicleImage}
                    contentFit="contain"
                    accessible={false}
                />

                <View style={styles.vehicleStatus}>
                    <Ionicons
                        name={
                            owned
                                ? 'checkmark-circle'
                                : 'lock-closed'
                        }
                        size={14}
                        color={owned ? '#70d6a3' : '#ffc774'}
                    />

                    <Text
                        style={[
                            styles.statusText,
                            owned && styles.ownedText,
                        ]}
                    >
                        {owned ? 'Adquirido' : 'Bloqueado'}
                    </Text>
                </View>
            </View>

            <View style={styles.cardContent}>
                <Text style={styles.vehicleName}>
                    {vehicle.name}
                </Text>

                <Text style={styles.description}>
                    {vehicle.description}
                </Text>

                <View style={styles.priceRow}>
                    <View style={styles.price}>
                        <Ionicons
                            name="logo-bitcoin"
                            size={25}
                            color="#ffc774"
                        />

                        <Text style={styles.priceText}>
                            {formatCoins(vehicle.price)}
                        </Text>
                    </View>

                    {!owned && missingCoins > 0 && (
                        <Text style={styles.missingCoins}>
                            Te faltan {formatCoins(missingCoins)}
                        </Text>
                    )}
                </View>

                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{
                        disabled: !canPurchase,
                    }}
                    disabled={!canPurchase}
                    onPress={onPurchase}
                    style={({ pressed }) => [
                        styles.purchaseButton,
                        !canPurchase && styles.disabledButton,
                        owned && styles.ownedButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Ionicons
                        name={
                            owned
                                ? 'checkmark-circle-outline'
                                : 'lock-open-outline'
                        }
                        size={20}
                        color={
                            owned
                                ? '#70d6a3'
                                : canPurchase
                                    ? '#20140b'
                                    : '#a99b8b'
                        }
                    />

                    <Text
                        style={[
                            styles.purchaseLabel,
                            !canPurchase && styles.disabledLabel,
                            owned && styles.ownedText,
                        ]}
                    >
                        {owned
                            ? 'Vehículo adquirido'
                            : 'Desbloquear vehículo'}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}

export default function ShopScreen() {
    const { balance, ownedItems, ready, error } = useEconomy();
    const scrollY = useSharedValue(0);
    const scrollHandler = useAnimatedScrollHandler((event) => {
        scrollY.value = event.contentOffset.y;
    });

    const [purchasing, setPurchasing] = useState(false);
    const purchaseLock = useRef(false);

    async function handlePurchase(vehicle: VehicleDefinition) {
        if (purchaseLock.current || !ready || error) return;

        purchaseLock.current = true;
        setPurchasing(true);

        try {
            const result = await purchaseItem(
                `vehicles:${vehicle.id}`,
                vehicle.price,
            );

            switch (result) {
                case 'success':
                    Alert.alert(
                        '¡Vehículo desbloqueado!',
                        `Has adquirido el ${vehicle.name}. Ya puedes encontrarlo en Mis vehículos.`,
                    );
                    break;

                case 'already-owned':
                    Alert.alert(
                        'Vehículo adquirido',
                        'Ya tienes este vehículo en tu colección.',
                    );
                    break;

                case 'insufficient-funds':
                    Alert.alert(
                        'Monedas insuficientes',
                        'Necesitas más monedas para adquirir este vehículo.',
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
            setPurchasing(false);
        }
    }

    function confirmPurchase(vehicle: VehicleDefinition) {
        if (!ready || error || purchaseLock.current) return;

        if (ownedItems.includes(`vehicles:${vehicle.id}`)) return;

        if (balance < vehicle.price) return;

        Alert.alert(
            'Confirmar compra',
            `¿Deseas desbloquear el ${vehicle.name} por ${formatCoins(vehicle.price)} monedas?`,
            [
                {
                    text: 'Cancelar',
                    style: 'cancel',
                },
                {
                    text: 'Comprar',
                    onPress: () => {
                        void handlePurchase(vehicle);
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

            <View
                style={styles.scrim}
                pointerEvents="none"
            />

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
                                onPress={() => {
                                    if (router.canGoBack()) {
                                        router.back();
                                    } else {
                                        router.replace('/(tabs)/shop');
                                    }
                                }}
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
                                Vehículos
                            </Text>
                        </View>

                        <View style={styles.balance}>
                            <Ionicons
                                name="logo-bitcoin"
                                size={25}
                                color="#ffc774"
                            />

                            <Text style={styles.balanceText}>
                                {error
                                    ? '!'
                                    : ready
                                        ? formatCoins(balance)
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
                    {/* BOTÓN TEMPORAL DE DESARROLLO */}
                    {/* BOTÓN TEMPORAL DE DESARROLLO */}
                    {/* BOTÓN TEMPORAL DE DESARROLLO */}
                    {/* BOTÓN TEMPORAL DE DESARROLLO */}
                    {/* BOTÓN TEMPORAL DE DESARROLLO */}
                    {__DEV__ && (
                        <Pressable
                            style={styles.purchaseButton}
                            onPress={() => {
                                void addCoins(1000).catch(() => {
                                    Alert.alert(
                                        'Error',
                                        'No se pudieron agregar las monedas.',
                                    );
                                });
                            }}
                        >
                            <Text style={styles.purchaseLabel}>
                                DEV: Agregar 1.000 monedas
                            </Text>
                        </Pressable>
                    )}

                    <Text style={styles.subtitle}>
                        Desbloquea nuevos compañeros para tus aventuras.
                    </Text>

                    <View style={styles.sectionHeader}>
                        <Ionicons
                            name="car-sport-outline"
                            size={22}
                            color="#ffc774"
                        />

                        <Text style={styles.sectionTitle}>
                            Vehículos disponibles
                        </Text>
                    </View>

                    <View style={styles.catalog}>
                        {shopVehicles.map((vehicle) => (
                            <ShopVehicleCard
                                key={vehicle.id}
                                vehicle={vehicle}
                                balance={balance}
                                owned={ownedItems.includes(
                                    `vehicles:${vehicle.id}`,
                                )}
                                onPurchase={
                                    ready && !error && !purchasing
                                        ? () => confirmPurchase(vehicle)
                                        : undefined
                                }
                            />
                        ))}
                    </View>

                    <View style={styles.tip}>
                        <Ionicons
                            name="information-circle-outline"
                            size={24}
                            color="#ffc774"
                        />

                        <Text style={styles.tipText}>
                            Recoge monedas durante tus aventuras
                            para desbloquear nuevos vehículos.
                        </Text>
                    </View>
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
    scroll: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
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
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 4,
    },
    sectionTitle: {
        color: '#fff4de',
        fontSize: 19,
        fontWeight: '800',
    },
    catalog: {
        gap: 16,
    },
    card: {
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 14,
        overflow: 'hidden',
    },
    preview: {
        height: 170,
        backgroundColor: '#32251c',
        justifyContent: 'center',
        alignItems: 'center',
    },
    vehicleImage: {
        width: '100%',
        height: '100%',
    },
    vehicleStatus: {
        position: 'absolute',
        top: 10,
        right: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: '#171310',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 20,
    },
    statusText: {
        color: '#ffc774',
        fontSize: 11,
        fontWeight: '700',
    },
    cardContent: {
        padding: 15,
        gap: 10,
    },
    vehicleName: {
        color: '#fff4de',
        fontSize: 24,
        fontWeight: '900',
    },
    description: {
        color: '#ead8bf',
        fontSize: 13,
        lineHeight: 19,
    },
    priceRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        marginVertical: 3,
    },
    price: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    priceText: {
        color: '#ffc774',
        fontSize: 24,
        fontWeight: '900',
    },
    missingCoins: {
        color: '#a99b8b',
        fontSize: 12,
        fontWeight: '600',
    },
    purchaseButton: {
        minHeight: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#ffc774',
        borderWidth: 1,
        borderColor: '#ffda9d',
        borderRadius: 8,
    },
    purchaseLabel: {
        color: '#20140b',
        fontSize: 15,
        fontWeight: '900',
    },
    disabledButton: {
        backgroundColor: '#32251c',
        borderColor: '#604b39',
    },
    disabledLabel: {
        color: '#a99b8b',
    },
    ownedButton: {
        backgroundColor: '#20372c',
        borderColor: '#416b53',
    },
    ownedText: {
        color: '#70d6a3',
    },
    pressed: {
        opacity: 0.75,
    },
    tip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 10,
        padding: 12,
    },
    tipText: {
        flex: 1,
        color: '#ead8bf',
        fontSize: 13,
        lineHeight: 19,
    },
    headerTitle: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    backButton: {
        width: 44,
        height: 44,
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
});