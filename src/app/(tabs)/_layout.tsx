import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGarageLoading } from '@/features/garage/garage-loading-context';

export const unstable_settings = {
  anchor: 'index',
};

const ACTIVE_COLOR = '#ffc774';
const INACTIVE_COLOR = '#a99b8b';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  const { garageReady } = useGarageLoading();

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ACTIVE_COLOR,
        tabBarInactiveTintColor: INACTIVE_COLOR,
        tabBarHideOnKeyboard: true,

        tabBarStyle: {
          display: garageReady ? 'flex' : 'none',
          backgroundColor: '#191410',
          borderTopColor: '#78614b',
          borderTopWidth: 1,
          height: 62 + bottomPadding,
          paddingTop: 8,
          paddingBottom: bottomPadding,
        },

        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="story"
        options={{
          title: 'Historia',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'book' : 'book-outline'}
              size={size}
              color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="index"
        options={{
          title: 'Jugar',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={
                focused
                  ? 'game-controller'
                  : 'game-controller-outline'
              }
              size={size}
              color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="shop"
        options={{
          title: 'Tienda',
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? 'cart' : 'cart-outline'}
              size={size}
              color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
            />
          ),
        }}
      />
    </Tabs>
  );
}