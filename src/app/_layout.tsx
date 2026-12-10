import { GarageLoadingProvider } from '@/features/garage/garage-loading-context';
import { Stack } from 'expo-router/stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

export default function RootLayout() {
  const reducedMotion = useReducedMotion();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GarageLoadingProvider>
        <Stack
          screenOptions={{
            animation: reducedMotion ? 'fade' : 'default',
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" />

          <Stack.Screen
            name="vehicles"
            options={{
              title: 'Mis vehículos',
              animation: 'fade',
            }}
          />

          <Stack.Screen
            name="workshop"
            options={{
              title: 'Taller',
              animation: 'fade',
            }}
          />

          <Stack.Screen
            name="adventure"
            options={{
              title: 'Aventura',
              animation: 'fade',
              orientation: 'portrait_up',
              gestureEnabled: false,
            }}
          />

          <Stack.Screen
            name="story-chapter"
            options={{
              title: 'Capítulo',
              animation: 'fade',
            }}
          />
        </Stack>
      </GarageLoadingProvider>
    </GestureHandlerRootView>
  );
}