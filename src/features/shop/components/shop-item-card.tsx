import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ShopCatalogItem } from '../catalog/shop-types';

function formatCoins(coins: number) {
    return coins.toLocaleString('es-CO');
}

function ItemArtwork({ item }: { item: ShopCatalogItem }) {
    const { visual } = item;

    return (
        <View
            style={styles.preview}
            accessible
            accessibilityLabel={`Representación visual de ${item.name}`}
        >
            {visual.type === 'image' ? (
                <Image
                    source={visual.source}
                    style={styles.vehicleImage}
                    contentFit="contain"
                    accessible={false}
                />
            ) : visual.type === 'swatch' ? (
                <View
                    style={[
                        styles.swatch,
                        { backgroundColor: visual.color },
                    ]}
                />
            ) : (
                <Ionicons
                    name={visual.name}
                    size={48}
                    color={visual.color}
                />
            )}
        </View>
    );
}

export default function ShopItemCard({
    item,
    balance,
    owned,
    ready,
    error,
    purchasing,
    onPurchase,
}: {
    item: ShopCatalogItem;
    balance: number;
    owned: boolean;
    ready: boolean;
    error: string | null;
    purchasing: boolean;
    onPurchase: () => void;
}) {
    const insufficient = !owned && item.price > balance;
    const canPurchase =
        item.initiallyAvailable &&
        !owned &&
        item.price > 0 &&
        !insufficient &&
        ready &&
        !error &&
        !purchasing;
    const status = owned
        ? 'Adquirido'
        : !item.initiallyAvailable
            ? 'Próximamente'
            : insufficient
                ? 'Bloqueado'
                : 'Disponible';
    const actionLabel = owned
        ? 'En tu colección'
        : !item.initiallyAvailable
            ? 'Próximamente'
            : insufficient
                ? 'Monedas insuficientes'
                : 'Comprar';

    return (
        <View style={styles.card}>
            <ItemArtwork item={item} />

            <View style={styles.itemStatus}>
                <Ionicons
                    name={owned ? 'checkmark-circle' : 'lock-closed'}
                    size={14}
                    color={owned ? '#70d6a3' : '#ffc774'}
                />
                <Text style={[styles.statusText, owned && styles.ownedText]}>
                    {status}
                </Text>
            </View>

            <View style={styles.cardContent}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.description}>{item.description}</Text>

                <View style={styles.priceRow}>
                    <View style={styles.price}>
                        {item.price > 0 && (
                            <Ionicons
                                name="logo-bitcoin"
                                size={23}
                                color="#ffc774"
                            />
                        )}
                        <Text style={styles.priceText}>
                            {item.price === 0
                                ? 'Gratis'
                                : formatCoins(item.price)}
                        </Text>
                    </View>

                    {insufficient && item.initiallyAvailable && (
                        <Text style={styles.missingCoins}>
                            Te faltan {formatCoins(item.price - balance)}
                        </Text>
                    )}
                </View>

                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canPurchase }}
                    disabled={!canPurchase}
                    onPress={onPurchase}
                    style={({ pressed }) => [
                        styles.purchaseButton,
                        !canPurchase && styles.disabledButton,
                        owned && styles.ownedButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text
                        style={[
                            styles.purchaseLabel,
                            !canPurchase && styles.disabledLabel,
                            owned && styles.ownedText,
                        ]}
                    >
                        {actionLabel}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 14,
        overflow: 'hidden',
    },
    preview: {
        height: 148,
        backgroundColor: '#32251c',
        justifyContent: 'center',
        alignItems: 'center',
    },
    vehicleImage: {
        width: '100%',
        height: '100%',
    },
    swatch: {
        width: 82,
        height: 82,
        borderRadius: 41,
        borderWidth: 4,
        borderColor: '#fff4de',
    },
    itemStatus: {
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
    ownedText: {
        color: '#70d6a3',
    },
    cardContent: {
        padding: 15,
        gap: 10,
    },
    itemName: {
        color: '#fff4de',
        fontSize: 22,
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
        fontSize: 22,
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
        textAlign: 'center',
        paddingHorizontal: 12,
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
    pressed: {
        opacity: 0.75,
    },
});
