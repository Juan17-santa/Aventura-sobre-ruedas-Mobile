import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { vehicleList, type VehicleDefinition, } from '@/vehicles/vehicle-catalog';
import { useEconomy } from '@/features/economy/economy-store';
import { useVehicleConfiguration } from '@/vehicles/configuration-store';

const backdrop: number = require(
    '@/assets/images/industrial-garage.jpg'
);

function goBack() {
    if (router.canGoBack()) {
        router.back();
    } else {
        router.replace('/');
    }
}

function VehicleCard({
    vehicle,
}: {
    vehicle: VehicleDefinition;
}) {
    const economy = useEconomy();
    const garage = useVehicleConfiguration();

    const unlocked = economy.ownedItems.includes(
        `vehicles:${vehicle.id}`,
    );

    const equipped = garage.equippedVehicleId === vehicle.id;

    const ready = economy.ready && garage.ready;

    function handlePress() {
        if (!ready) return;

        if (!unlocked) {
            router.dismissTo('/(tabs)/shop/vehicles');
            return;
        }

        router.push({
            pathname: '/workshop',
            params: {
                vehicleId: vehicle.id,
            },
        });
    }

    return (
        <View
            style={[
                styles.card,
                equipped && styles.equippedCard,
            ]}
        >
            <View style={styles.cardContent}>
                <View style={styles.vehiclePreview}>
                    <Image
                        source={vehicle.preview}
                        style={styles.vehicleImage}
                        contentFit="contain"
                        accessible={false}
                    />
                </View>

                <View style={styles.vehicleInfo}>
                    <Text style={styles.vehicleName}>
                        {vehicle.name}
                    </Text>

                    <Text style={styles.description}>
                        {vehicle.description}
                    </Text>

                    <View style={styles.status}>
                        <Ionicons
                            name={
                                equipped
                                    ? 'checkmark-circle'
                                    : unlocked
                                        ? 'checkmark-circle-outline'
                                        : 'lock-closed'
                            }
                            size={15}
                            color={unlocked ? '#ffc774' : '#a99b8b'}
                        />

                        <Text
                            style={[
                                styles.statusLabel,
                                unlocked && styles.equippedLabel,
                            ]}
                        >
                            {equipped
                                ? 'Equipado'
                                : unlocked
                                    ? 'Disponible'
                                    : 'Bloqueado'}
                        </Text>
                    </View>
                </View>
            </View>

            <Pressable
                accessibilityRole="button"
                onPress={handlePress}
                disabled={!ready}
                style={({ pressed }) => [
                    styles.button,
                    unlocked && styles.primaryButton,
                    pressed && styles.pressed,
                ]}
            >
                <Ionicons
                    name={
                        unlocked
                            ? 'construct-outline'
                            : 'cart-outline'
                    }
                    size={20}
                    color={unlocked ? '#20140b' : '#ffc774'}
                />

                <Text
                    style={[
                        styles.buttonLabel,
                        unlocked && styles.primaryLabel,
                    ]}
                >
                    {unlocked ? 'Personalizar' : 'Ir a la tienda'}
                </Text>
            </Pressable>
        </View>
    );
}

export default function VehicleSelectionScreen() {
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

            <SafeAreaView style={styles.safe}>
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Volver al garaje"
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
                            Mis vehículos
                        </Text>
                    </View>

                    <Text style={styles.subtitle}>
                        Selecciona el compañero de tu próxima
                        aventura.
                    </Text>

                    <View style={styles.catalog}>
                        {vehicleList.map((vehicle) => (
                            <VehicleCard
                                key={vehicle.id}
                                vehicle={vehicle}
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
        backgroundColor: 'rgba(17,13,10,0.65)',
    },
    content: {
        flexGrow: 1,
        padding: 20,
        gap: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    backButton: {
        width: 48,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#211b16',
        borderColor: '#78614b',
        borderWidth: 1,
        borderRadius: 8,
    },
    title: {
        flexShrink: 1,
        fontSize: 32,
        fontWeight: '900',
        color: '#fff4de',
    },
    subtitle: {
        fontSize: 15,
        color: '#ead8bf',
        lineHeight: 22,
    },
    catalog: {
        gap: 14,
    },
    card: {
        backgroundColor: '#211b16',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 12,
        padding: 14,
        gap: 14,
    },
    equippedCard: {
        borderColor: '#ffc774',
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    vehiclePreview: {
        width: 125,
        height: 100,
        borderRadius: 10,
        backgroundColor: '#32251c',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    vehicleImage: {
        width: '100%',
        height: '100%',
    },
    vehicleInfo: {
        flex: 1,
        gap: 6,
    },
    vehicleName: {
        color: '#fff4de',
        fontSize: 22,
        fontWeight: '900',
    },
    description: {
        color: '#ead8bf',
        fontSize: 13,
        lineHeight: 18,
    },
    status: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    statusLabel: {
        color: '#a99b8b',
        fontSize: 12,
        fontWeight: '700',
    },
    equippedLabel: {
        color: '#ffc774',
    },
    button: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#32251c',
        borderWidth: 1,
        borderColor: '#78614b',
        borderRadius: 8,
    },
    primaryButton: {
        backgroundColor: '#ffc774',
        borderColor: '#ffda9d',
    },
    buttonLabel: {
        color: '#ffc774',
        fontSize: 15,
        fontWeight: '700',
    },
    primaryLabel: {
        color: '#20140b',
        fontWeight: '900',
    },
    pressed: {
        opacity: 0.75,
    },
});