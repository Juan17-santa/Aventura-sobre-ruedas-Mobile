import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, {
    useAnimatedScrollHandler,
    useSharedValue,
} from 'react-native-reanimated';
import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEconomy } from '@/features/economy/economy-store';
import type { ShopCategory } from '@/features/economy/economy-types';
import {
    hasAvailableItems,
    shopCategories,
    type ShopCategoryDefinition,
} from '@/features/shop/catalog/shop-catalog';
import ShopStickyHeader from '@/features/shop/components/shop-sticky-header';

const backdrop = require('@/assets/images/industrial-garage.jpg');

const categoryRoutes: Record<ShopCategory, Href> = {
    vehicles: '/(tabs)/shop/vehicles',
    'body-colors': '/(tabs)/shop/body-colors',
    'paint-finishes': '/(tabs)/shop/paint-finishes',
    rims: '/(tabs)/shop/rims',
    'rim-colors': '/(tabs)/shop/rim-colors',
    'window-tints': '/(tabs)/shop/window-tints',
    decals: '/(tabs)/shop/decals',
    lights: '/(tabs)/shop/lights',
    accessories: '/(tabs)/shop/accessories',
};

function CategoryCard({
    category,
}: {
    category: ShopCategoryDefinition;
}) {
    const available = hasAvailableItems(category.id);

    function handlePress() {
        router.push(categoryRoutes[category.id]);
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${category.name}${available ? '' : ', próximamente'}`}
            onPress={handlePress}
            style={({ pressed }) => [
                styles.card,
                pressed && styles.pressed,
            ]}
        >
            <View style={styles.iconContainer}>
                <Ionicons
                    name={category.icon}
                    size={32}
                    color={category.color}
                />
            </View>

            <View style={styles.cardContent}>
                <Text style={styles.categoryName}>
                    {category.name}
                </Text>

                <Text style={styles.description}>
                    {category.description}
                </Text>

                {!available && (
                    <Text style={styles.comingSoon}>
                        Próximamente
                    </Text>
                )}
            </View>

            <Ionicons
                name="chevron-forward"
                size={20}
                color="#ffc774"
            />
        </Pressable>
    );
}

export default function ShopScreen() {
    const { balance, ready, error } = useEconomy();
    const scrollY = useSharedValue(0);
    const scrollHandler = useAnimatedScrollHandler((event) => {
        scrollY.value = event.contentOffset.y;
    });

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
                        <Text
                            accessibilityRole="header"
                            style={styles.title}
                        >
                            Tienda
                        </Text>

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
                                        ? balance.toLocaleString('es-CO')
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
                        Personaliza tu aventura a tu manera.
                    </Text>

                    <Text style={styles.sectionTitle}>
                        Explora las categorías
                    </Text>

                    <View style={styles.catalog}>
                        {shopCategories.map((category) => (
                            <CategoryCard
                                key={category.id}
                                category={category}
                            />
                        ))}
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
    title: {
        color: '#fff4de',
        fontSize: 34,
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
    sectionTitle: {
        color: '#fff4de',
        fontSize: 19,
        fontWeight: '800',
        marginTop: 4,
    },
    catalog: {
        gap: 12,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 13,
        minHeight: 94,
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 12,
    },
    iconContainer: {
        width: 58,
        height: 58,
        backgroundColor: '#32251c',
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardContent: {
        flex: 1,
        gap: 5,
    },
    categoryName: {
        color: '#fff4de',
        fontSize: 17,
        fontWeight: '800',
    },
    description: {
        color: '#ead8bf',
        fontSize: 12,
        lineHeight: 17,
    },
    comingSoon: {
        color: '#a99b8b',
        fontSize: 11,
        fontWeight: '600',
    },
    pressed: {
        opacity: 0.75,
    },
});