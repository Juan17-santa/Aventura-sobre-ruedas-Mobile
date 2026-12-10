import { Image } from 'expo-image';
import { router, useNavigation, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { Ionicons } from '@expo/vector-icons';
import { useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SceneBoundary } from '@/scenes/scene-boundary';
import { GarageFraming, VehicleCanvas, VehicleInstance } from '@/scenes/vehicle-canvas.native';
import { VehicleTransition } from '@/scenes/vehicle-transition.native';
import { prepareVehicle, useVehicle, type Vehicle, vehicleStageLabels } from '@/scenes/vehicle-session.native';
import { originalConfiguration, type VehicleConfiguration } from '@/vehicles/configuration';
import { saveAndEquipVehicle, useVehicleConfiguration } from '@/vehicles/configuration-store';

import {
  vehicleCatalog,
  type VehicleId,
} from '@/vehicles/vehicle-catalog';
import {
  getShopItems,
  isShopItemIdForCategory,
  isShopItemOwned,
} from '@/features/shop/catalog/shop-catalog';
import type {
  ShopCategory,
  ShopItemId,
  StoredShopItemId,
} from '@/features/economy/economy-types';
import { useEconomy } from '@/features/economy/economy-store';

const backdrop: number = require('@/assets/images/industrial-garage.jpg');
const initialYaw = -0.45;
const categories = [
  { id: 'body-colors', label: 'Carrocería', configKey: 'bodyColor' },
  { id: 'paint-finishes', label: 'Acabado', configKey: 'paintFinish' },
  { id: 'rim-colors', label: 'Color de rines', configKey: 'rimColor' },
] as const;
type WorkshopCategoryId = (typeof categories)[number]['id'];
const panelsIn = FadeIn.duration(160).easing(Easing.bezier(0.23, 1, 0.32, 1));

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function Control({
  label, onPress, disabled, primary, children,
}: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean; children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.control, primary && styles.primary, pressed && styles.pressed, disabled && styles.disabled]}>
      {children ?? <Text style={[styles.label, primary && styles.primaryLabel]}>{label}</Text>}
    </Pressable>
  );
}

function ShopOptions({
  category,
  selected,
  vehicleId,
  ownedItems,
  onSelect,
}: {
  category: ShopCategory;
  selected?: ShopItemId;
  vehicleId: VehicleId;
  ownedItems: readonly StoredShopItemId[];
  onSelect: (itemId: ShopItemId) => void;
}) {
  const options = getShopItems(category).filter(
    (item) => !item.compatibleVehicleIds || item.compatibleVehicleIds.includes(vehicleId),
  );

  return (
    <View style={styles.options}>
      {options.map((item) => {
        const active = item.id === selected;
        const owned = isShopItemOwned(item, ownedItems);
        return (
          <Pressable
            key={item.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled: !owned }}
            accessibilityLabel={`${item.name}, ${active ? 'seleccionado' : owned ? 'disponible' : `bloqueado, ${item.price} monedas`}`}
            disabled={!owned}
            onPress={() => onSelect(item.id)}
            style={({ pressed }) => [
              styles.swatch,
              active && styles.selected,
              !owned && styles.locked,
              pressed && styles.pressed,
            ]}>
            <View style={styles.visual}>
              {item.visual.type === 'swatch' ? (
                <View style={[styles.chip, { backgroundColor: item.visual.color }]} />
              ) : item.visual.type === 'icon' ? (
                <Ionicons name={item.visual.name} size={24} color={item.visual.color} />
              ) : null}
              {!owned && (
                <View style={styles.lockBadge}>
                  <Ionicons name="lock-closed" size={10} color="#ffc774" />
                </View>
              )}
              {active && <View style={styles.check}><Text style={styles.checkText}>✓</Text></View>}
            </View>
            <Text style={styles.swatchLabel} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={styles.optionStatus} numberOfLines={1}>
              {active ? 'Seleccionado' : owned ? 'En tu colección' : `${item.price} monedas`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function WorkshopVehicle({ vehicle, configuration }: {
  vehicle: Vehicle; configuration: VehicleConfiguration;
}) {
  const [ready, setReady] = useState(false);
  const yaw = useRef(initialYaw);
  const gestureStart = useRef(initialYaw);
  const rotate = useRef<((angle: number) => void) | null>(null);

  function setYaw(angle: number) {
    yaw.current = angle;
    rotate.current?.(angle);
  }

  // Expo GL and Three render on the JS side; update the group directly without React renders.
  const pan = usePanGesture({
    enabled: ready,
    runOnJS: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    onBegin: () => { gestureStart.current = yaw.current; },
    onUpdate: ({ translationX }) => setYaw(gestureStart.current + translationX * 0.012),
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        style={styles.viewport}
        accessible={ready}
        accessibilityRole="adjustable"
        accessibilityLabel={`Orientación del ${vehicleCatalog[vehicle.id].name}`}
        accessibilityActions={[
          { name: 'decrement', label: 'Girar a la izquierda' },
          { name: 'increment', label: 'Girar a la derecha' },
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (!ready) return;
          if (nativeEvent.actionName === 'decrement') setYaw(yaw.current - Math.PI / 4);
          if (nativeEvent.actionName === 'increment') setYaw(yaw.current + Math.PI / 4);
        }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <VehicleCanvas onReady={() => setReady(true)}>
            <GarageFraming vehicle={vehicle} rotation={initialYaw} orbit />
            <VehicleInstance vehicle={vehicle} configuration={configuration} rotation={initialYaw} rotationControl={rotate} shadow />
          </VehicleCanvas>
        </View>
        {!ready && <VehicleTransition lowered />}
      </View>
    </GestureDetector>
  );
}

function Workshop({
  saved,
  vehicleId,
  ownedItems,
  economyError,
}: {
  saved: VehicleConfiguration;
  vehicleId: VehicleId;
  ownedItems: readonly StoredShopItemId[];
  economyError: string | null;
}) {
  const navigation = useNavigation();
  const focused = useIsFocused();

  const definition = vehicleCatalog[vehicleId];
  const vehicle = useVehicle(focused, vehicleId);
  const reducedMotion = useReducedMotion();
  const [category, setCategory] = useState<WorkshopCategoryId>('body-colors');
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const savingLock = useRef(false);
  const [saveError, setSaveError] = useState(false);
  const [renderAttempt, setRenderAttempt] = useState(0);
  const activeCategory = categories.find((entry) => entry.id === category);

  function chooseItem(itemId: ShopItemId) {
    if (category === 'body-colors' && isShopItemIdForCategory(itemId, 'body-colors')) {
      setDraft((value) => ({ ...value, bodyColor: itemId }));
    } else if (category === 'paint-finishes' && isShopItemIdForCategory(itemId, 'paint-finishes')) {
      setDraft((value) => ({ ...value, paintFinish: itemId }));
    } else if (category === 'rim-colors' && isShopItemIdForCategory(itemId, 'rim-colors')) {
      setDraft((value) => ({ ...value, rimColor: itemId }));
    }
  }

  async function save() {
    if (
      savingLock.current ||
      vehicle.status !== 'ready'
    ) return;

    savingLock.current = true;
    setSaving(true);
    setSaveError(false);

    try {
      await saveAndEquipVehicle(vehicleId, draft);

      if (navigation.isFocused()) {
        router.dismissTo('/(tabs)');
      }
    } catch {
      setSaveError(true);
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={styles.content}>
      <View style={styles.header}>
        <Control label="Volver al garaje" disabled={saving} onPress={goBack}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back' }} tintColor="#ffc774" size={19} accessible={false} />
        </Control>
        <Text accessibilityRole="header" style={styles.title}>
          {definition.name}
        </Text>
        <Control label="Restablecer" disabled={saving} onPress={() => setDraft(originalConfiguration)} />
      </View>
      <View style={styles.stage}>
        {!focused ? <VehicleTransition lowered /> : vehicle.status === 'ready' ? (
          <SceneBoundary key={renderAttempt} fallback={
            <View style={styles.error}>
              <Text accessibilityRole="alert" style={styles.label}>
                No se pudo mostrar el {definition.name}.
              </Text>
              <Control label="Reintentar vista 3D" onPress={() => setRenderAttempt((value) => value + 1)} />
            </View>
          }>
            <WorkshopVehicle vehicle={vehicle.vehicle} configuration={draft} />
          </SceneBoundary>
        ) : (
          <View style={styles.sceneLoading} accessibilityLiveRegion="polite">
            {vehicle.status === 'error' ? (
              <>
                <Text accessibilityRole="alert" style={styles.label}>{vehicle.message}</Text>
                <Control
                  label="Reintentar"
                  onPress={() => prepareVehicle(vehicleId)}
                />
              </>
            ) : (
              <>
                {!reducedMotion && <ActivityIndicator color="#ffc774" />}
                <Text style={styles.label}>{vehicle.status === 'loading' ? vehicleStageLabels[vehicle.stage] : vehicleStageLabels.asset}</Text>
              </>
            )}
          </View>
        )}
      </View>
      <View style={styles.panel}>
        <View
          style={styles.tabs}
          accessibilityRole="tablist"
        >
          {categories.map((tab) => (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{
                selected: category === tab.id,
              }}
              onPress={() => setCategory(tab.id)}
              style={({ pressed }) => [
                styles.tab,
                category === tab.id && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.tabLabel,
                  category === tab.id && styles.activeLabel,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView
          style={styles.categoryScroll}
          contentContainerStyle={styles.panelBody}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <Animated.View
            key={category}
            entering={reducedMotion ? undefined : panelsIn}
          >
            {activeCategory && (
              <ShopOptions
                category={category}
                selected={draft[activeCategory.configKey]}
                vehicleId={vehicleId}
                ownedItems={ownedItems}
                onSelect={chooseItem}
              />
            )}
          </Animated.View>
        </ScrollView>

        <Text style={styles.helper}>
          Los artículos bloqueados se adquieren en la Tienda.
        </Text>

        {saveError && (
          <Text accessibilityRole="alert" style={styles.label}>
            {economyError ?? 'No se pudo guardar. Comprueba los artículos seleccionados e inténtalo de nuevo.'}
          </Text>
        )}

        <Control
          label={
            saving
              ? 'Guardando…'
              : 'Guardar y equipar'
          }
          primary
          disabled={saving || vehicle.status !== 'ready'}
          onPress={() => {
            void save();
          }}
        />
      </View>
    </View>
  );
}

export default function WorkshopScreen() {
  const state = useVehicleConfiguration();
  const economy = useEconomy();

  const params = useLocalSearchParams<{
    vehicleId?: string;
  }>();

  const requestedId =
    params.vehicleId ?? state.equippedVehicleId;

  const vehicleId: VehicleId | undefined =
    requestedId === 'sports' ||
      requestedId === 'explorer' ||
      requestedId === 'messenger'
      ? requestedId
      : undefined;

  const unlocked =
    vehicleId !== undefined &&
    economy.ownedItems.includes(`vehicles:${vehicleId}`);

  const ready = state.ready && economy.ready;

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
        {!ready ? (
          <View
            style={styles.error}
            accessibilityLiveRegion="polite"
          >
            <Control
              label="Volver"
              onPress={goBack}
            />

            <Text style={styles.label}>
              {economy.error
                ? 'No se pudo cargar tu colección.'
                : 'Cargando personalización…'}
            </Text>
          </View>
        ) : vehicleId && unlocked ? (
          <Workshop
            key={vehicleId}
            vehicleId={vehicleId}
            saved={state.configurations[vehicleId]}
            ownedItems={economy.ownedItems}
            economyError={economy.error}
          />
        ) : (
          <View style={styles.error}>
            <Text style={styles.label}>
              Este vehículo no está disponible
              en tu colección.
            </Text>

            <Control
              label="Volver"
              onPress={goBack}
            />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#171310' },
  safe: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17,13,10,0.35)' },
  content: { flex: 1, paddingTop: 8, paddingBottom: 14 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginHorizontal: 16 },
  title: { flexShrink: 1, fontSize: 34, fontWeight: '900', color: '#fff4de', textShadowColor: '#100a07', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  stage: { flex: 1.15, minHeight: 0, justifyContent: 'center' },
  viewport: { flex: 1, minHeight: 0, width: '100%', maxWidth: 600, alignSelf: 'center' },
  control: { minWidth: 48, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#78614b', borderRadius: 8, backgroundColor: '#211b16' },
  primary: { minHeight: 54, backgroundColor: '#ffc774', borderColor: '#ffda9d' },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.55 },
  label: { color: '#fff4de', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  primaryLabel: { color: '#20140b', fontSize: 17, fontWeight: '900' },
  panel: { flex: 1, minHeight: 0, gap: 6, marginHorizontal: 14, padding: 12, borderWidth: 1, borderColor: '#78614b', borderRadius: 12, backgroundColor: '#211913' },
  tabs: { width: '100%', height: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  tab: { flex: 1, minWidth: 0, height: 40, minHeight: 40, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 8, borderColor: '#604b39', borderWidth: 1, backgroundColor: '#32251c' },
  tabLabel: { color: '#f1dbc0', textAlign: 'center', fontWeight: '700', fontSize: 12, lineHeight: 14 },
  activeLabel: { color: '#ffc774', fontWeight: '900' },
  categoryScroll: { flex: 1, minHeight: 0 },
  panelBody: { flexGrow: 1, paddingBottom: 4 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatch: { flexGrow: 0, flexShrink: 0, flexBasis: '23%', minHeight: 72, paddingVertical: 3, paddingHorizontal: 2, gap: 2, alignItems: 'center', borderRadius: 7, borderColor: '#604b39', borderWidth: 1, backgroundColor: '#32251c' },
  locked: { opacity: 0.6 },
  selected: { borderColor: '#ffc774', backgroundColor: '#493322' },
  visual: { position: 'relative', width: 26, height: 26, justifyContent: 'center', alignItems: 'center' },
  chip: { borderRadius: 12, width: 24, height: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fff4de55' },
  lockBadge: { position: 'absolute', top: -3, right: -5, width: 16, height: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: '#ffc774', backgroundColor: '#211b16' },
  check: { position: 'absolute', right: -4, bottom: -3, borderRadius: 9, backgroundColor: '#211b16', width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#fff4de', fontSize: 12, fontWeight: '900' },
  swatchLabel: { color: '#fff4de', fontSize: 11, lineHeight: 13, fontWeight: '700', textAlign: 'center' },
  optionStatus: { color: '#cbb49b', fontSize: 9, lineHeight: 10, fontWeight: '600', textAlign: 'center' },
  helper: { color: '#dbc9b4', fontSize: 12, lineHeight: 14, fontWeight: '600', textAlign: 'center' },
  sceneLoading: { flex: 1, padding: 16, justifyContent: 'center', alignItems: 'center', gap: 8 },
  error: { padding: 24, alignItems: 'center', gap: 12 },
});
