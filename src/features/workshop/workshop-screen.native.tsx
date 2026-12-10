import { Image } from 'expo-image';
import { router, useNavigation, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SceneBoundary } from '@/scenes/scene-boundary';
import { GarageFraming, VehicleCanvas, VehicleInstance } from '@/scenes/vehicle-canvas.native';
import { VehicleTransition } from '@/scenes/vehicle-transition.native';
import { prepareVehicle, useVehicle, type Vehicle, vehicleStageLabels } from '@/scenes/vehicle-session.native';
import { originalConfiguration, paints, rims, type VehicleConfiguration } from '@/vehicles/configuration';
import { saveAndEquipVehicle, useVehicleConfiguration } from '@/vehicles/configuration-store';

import {
  vehicleCatalog,
  type VehicleId,
} from '@/vehicles/vehicle-catalog';
import { useEconomy } from '@/features/economy/economy-store';

const backdrop: number = require('@/assets/images/industrial-garage.jpg');
const initialYaw = -0.45;
const categories = [
  { key: 'paint', label: 'Pintura' },
  { key: 'rims', label: 'Rines' },
] as const;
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

function Swatches<T extends string>({
  options, selected, onSelect,
}: {
  options: ReadonlyArray<{ id: T; label: string; color: string }>;
  selected: T;
  onSelect: (id: T) => void;
}) {
  return (
    <View style={styles.options}>
      {options.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={option.label}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [styles.swatch, active && styles.selected, pressed && styles.pressed]}>
            <View style={[styles.chip, { backgroundColor: option.color }]}>
              {active && <View style={styles.check}><Text style={styles.checkText}>✓</Text></View>}
            </View>
            <Text style={styles.swatchLabel}>{option.label}</Text>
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
}: {
  saved: VehicleConfiguration;
  vehicleId: VehicleId;
}) {
  const navigation = useNavigation();
  const focused = useIsFocused();

  const definition = vehicleCatalog[vehicleId];
  const vehicle = useVehicle(focused, vehicleId);
  const { height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [category, setCategory] = useState<(typeof categories)[number]['key']>('paint');
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const savingLock = useRef(false);
  const [saveError, setSaveError] = useState(false);
  const [renderAttempt, setRenderAttempt] = useState(0);
  const minViewportHeight = Math.max(215, Math.min(345, height * 0.38));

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
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Control label="Volver al garaje" disabled={saving} onPress={goBack}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back' }} tintColor="#ffc774" size={19} accessible={false} />
        </Control>
        <Text accessibilityRole="header" style={styles.title}>
          {definition.name}
        </Text>
        <Control label="Restablecer" disabled={saving} onPress={() => setDraft(originalConfiguration)} />
      </View>
      <View style={[styles.stage, { minHeight: minViewportHeight }]}>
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
        {vehicleId === 'sports' ? (
          <>
            <View style={styles.tabs}>
              {categories.map((tab) => (
                <Pressable
                  key={tab.key}
                  accessibilityRole="tab"
                  accessibilityState={{
                    selected: category === tab.key,
                  }}
                  onPress={() => setCategory(tab.key)}
                  style={({ pressed }) => [
                    styles.tab,
                    category === tab.key && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      category === tab.key && styles.activeLabel,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Animated.View
              key={category}
              entering={reducedMotion ? undefined : panelsIn}
              style={styles.panelBody}
            >
              {category === 'paint' && (
                <Swatches
                  options={paints}
                  selected={draft.paint}
                  onSelect={(paint) =>
                    setDraft((value) => ({ ...value, paint }))
                  }
                />
              )}

              {category === 'rims' && (
                <Swatches
                  options={rims}
                  selected={draft.rims}
                  onSelect={(rims) =>
                    setDraft((value) => ({ ...value, rims }))
                  }
                />
              )}
            </Animated.View>
          </>
        ) : (
          <Text style={styles.label}>
            La personalización de este vehículo estará
            disponible próximamente.
          </Text>
        )}

        {saveError && (
          <Text accessibilityRole="alert" style={styles.label}>
            No se pudo guardar. Puedes volver a intentarlo.
          </Text>
        )}

        <Control
          label={
            saving
              ? 'Guardando…'
              : vehicleId === 'sports'
                ? 'Guardar y equipar'
                : 'Equipar vehículo'
          }
          primary
          disabled={saving || vehicle.status !== 'ready'}
          onPress={() => {
            void save();
          }}
        />
      </View>
    </ScrollView>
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
  content: { flexGrow: 1, paddingTop: 8, paddingBottom: 14 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginHorizontal: 16 },
  title: { flexShrink: 1, fontSize: 34, fontWeight: '900', color: '#fff4de', textShadowColor: '#100a07', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  stage: { flexGrow: 1, justifyContent: 'center' },
  viewport: { flexGrow: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  control: { minWidth: 48, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#78614b', borderRadius: 8, backgroundColor: '#211b16' },
  primary: { minHeight: 54, backgroundColor: '#ffc774', borderColor: '#ffda9d' },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.55 },
  label: { color: '#fff4de', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  primaryLabel: { color: '#20140b', fontSize: 17, fontWeight: '900' },
  panel: { gap: 10, marginHorizontal: 14, padding: 12, borderWidth: 1, borderColor: '#78614b', borderRadius: 12, backgroundColor: '#211913' },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { flex: 1, minHeight: 48, justifyContent: 'center', padding: 5, borderRadius: 8, borderColor: '#604b39', borderWidth: 1, backgroundColor: '#32251c' },
  tabLabel: { color: '#f1dbc0', textAlign: 'center', fontWeight: '700', fontSize: 14 },
  activeLabel: { color: '#ffc774', fontWeight: '900' },
  panelBody: { minHeight: 76 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatch: { flexGrow: 1, flexBasis: 49, minHeight: 62, paddingVertical: 6, paddingHorizontal: 4, gap: 4, alignItems: 'center', borderRadius: 7, borderColor: '#604b39', borderWidth: 1, backgroundColor: '#32251c' },
  selected: { borderColor: '#ffc774', backgroundColor: '#493322' },
  chip: { borderRadius: 15, width: 29, height: 29, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fff4de55' },
  check: { borderRadius: 9, backgroundColor: '#211b16', width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#fff4de', fontSize: 12, fontWeight: '900' },
  swatchLabel: { color: '#fff4de', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  sceneLoading: { flexGrow: 1, padding: 16, justifyContent: 'center', alignItems: 'center', gap: 8 },
  error: { padding: 24, alignItems: 'center', gap: 12 },
});
