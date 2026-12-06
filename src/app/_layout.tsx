import { Stack } from 'expo-router/stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

export default function RootLayout() {
  const reducedMotion = useReducedMotion();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ animation: reducedMotion ? 'fade' : 'default', headerShown: false }}>
        <Stack.Screen name="index" options={{ title: 'Garaje' }} />
        <Stack.Screen name="taller" options={{ title: 'Taller', animation: 'fade' }} />
        <Stack.Screen
          name="aventura"
          options={{ title: 'La aventura del Deportivo', animation: 'fade', orientation: 'portrait_up', gestureEnabled: false }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}
