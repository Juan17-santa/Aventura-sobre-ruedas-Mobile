import { Stack } from 'expo-router';

export const unstable_settings = {
    initialRouteName: 'index',
};

export default function ShopLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'fade',
                contentStyle: {
                    backgroundColor: '#171310',
                },
            }}
        >
            <Stack.Screen name="index" />
            <Stack.Screen name="vehicles" />
            <Stack.Screen name="body-colors" />
            <Stack.Screen name="paint-finishes" />
            <Stack.Screen name="rims" />
            <Stack.Screen name="rim-colors" />
            <Stack.Screen name="window-tints" />
            <Stack.Screen name="decals" />
            <Stack.Screen name="lights" />
            <Stack.Screen name="accessories" />
        </Stack>
    );
}