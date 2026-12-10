import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEconomy } from '@/features/economy/economy-store';

const backdrop = require('@/assets/images/industrial-garage.jpg');

type ShopCategory = {
    id: string;
    name: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    available: boolean;
};

const categories: ShopCategory[] = [
    {
        id: 'vehicles',
        name: 'Vehículos',
        description: 'Desbloquea nuevos compañeros de aventura.',
        icon: 'car-sport-outline',
        color: '#ffc774',
        available: true,
    },
    {
        id: 'body-colors',
        name: 'Colores de carrocería',
        description: 'Encuentra el color perfecto para tu vehículo.',
        icon: 'color-palette-outline',
        color: '#79b8f2',
        available: false,
    },
    {
        id: 'paint-finishes',
        name: 'Acabados de pintura',
        description: 'Dale un acabado único a tu carro.',
        icon: 'brush-outline',
        color: '#c3a4ed',
        available: false,
    },
    {
        id: 'rims',
        name: 'Diseños de rines',
        description: 'Renueva el estilo de tus ruedas.',
        icon: 'disc-outline',
        color: '#cbd5e1',
        available: false,
    },
    {
        id: 'rim-colors',
        name: 'Colores de rines',
        description: 'Personaliza hasta el último detalle.',
        icon: 'color-fill-outline',
        color: '#d6a275',
        available: false,
    },
    {
        id: 'window-tints',
        name: 'Tintado de cristales',
        description: 'Transforma la apariencia de tus ventanas.',
        icon: 'layers-outline',
        color: '#80bcb8',
        available: false,
    },
    {
        id: 'decals',
        name: 'Vinilos y diseños',
        description: 'Haz que tu vehículo sea único.',
        icon: 'sparkles-outline',
        color: '#ec8989',
        available: false,
    },
    {
        id: 'lights',
        name: 'Luces decorativas',
        description: 'Ilumina tus aventuras con nuevos estilos.',
        icon: 'bulb-outline',
        color: '#e7d175',
        available: false,
    },
    {
        id: 'accessories',
        name: 'Accesorios',
        description: 'Completa el estilo de tu vehículo.',
        icon: 'construct-outline',
        color: '#a1c397',
        available: false,
    },
];

function CategoryCard({
    category,
}: {
    category: ShopCategory;
}) {
    function handlePress() {
        if (category.id === 'vehicles') {
            router.push('/(tabs)/shop/vehicles');
        }
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{
                disabled: !category.available,
            }}
            disabled={!category.available}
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

                {!category.available && (
                    <Text style={styles.comingSoon}>
                        Próximamente
                    </Text>
                )}
            </View>

            <Ionicons
                name={
                    category.available
                        ? 'chevron-forward'
                        : 'lock-closed-outline'
                }
                size={20}
                color={
                    category.available
                        ? '#ffc774'
                        : '#a99b8b'
                }
            />
        </Pressable>
    );
}

export default function ShopScreen() {
    const { balance, ready, error } = useEconomy();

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
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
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

                    <Text style={styles.subtitle}>
                        Personaliza tu aventura a tu manera.
                    </Text>

                    <Text style={styles.sectionTitle}>
                        Explora las categorías
                    </Text>

                    <View style={styles.catalog}>
                        {categories.map((category) => (
                            <CategoryCard
                                key={category.id}
                                category={category}
                            />
                        ))}
                    </View>
                </ScrollView>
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
        paddingTop: 14,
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