import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, } from 'react-native';
import Animated, { Easing, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SceneBoundary } from '@/scenes/scene-boundary';
import { GarageFraming, VehicleCanvas, VehicleInstance, type FrameTiming } from '@/scenes/vehicle-canvas.native';
import { VehicleTransition } from '@/scenes/vehicle-transition.native';
import { prepareVehicle, useVehicle, vehicleStageLabels } from '@/scenes/vehicle-session.native';
import { useVehicleConfiguration } from '@/vehicles/configuration-store';
import { useGarageLoading } from './garage-loading-context';

import { PersonalRecordModal } from './personal-record-modal.native';
import { vehicleCatalog } from '@/vehicles/vehicle-catalog';

const workshop: number = require('@/assets/images/industrial-garage.jpg');
const vehicleRotation = -0.45;
const reveal = FadeOut.duration(200).easing(Easing.bezier(0.23, 1, 0.32, 1));

function MenuButton({
  label,
  onPress,
  primary = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  icon?: SymbolViewProps['name'];
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
      ]}>
      <View style={styles.buttonContent}>
        {icon && <SymbolView name={icon} size={20} tintColor={primary ? '#20140b' : '#ffc774'} accessible={false} />}
        <Text style={[styles.buttonLabel, primary && styles.primaryLabel]}>{label}</Text>
      </View>
    </Pressable>
  );
}

function LoadingCover({ message, retry }: { message: string; retry?: () => void }) {
  const reducedMotion = useReducedMotion();

  return (
    <Animated.View style={styles.cover} exiting={reducedMotion ? undefined : reveal}>
      <SafeAreaView style={styles.coverSafe}>
        <ScrollView contentContainerStyle={styles.coverContent}>
          <View style={styles.coverMark} />
          <Text accessibilityRole="header" style={styles.coverTitle}>Aventuras{"\n"}sobre ruedas</Text>
          {!retry && !reducedMotion && <ActivityIndicator color="#ffc774" size="large" />}
          <Text
            accessibilityRole={retry ? 'alert' : undefined}
            accessibilityLiveRegion="polite"
            style={styles.coverMessage}>{message}</Text>
          {retry && (
            <View style={styles.retryActions}>
              <MenuButton label="Reintentar" onPress={retry} primary />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}

export default function GarageEntry() {
  const saved = useVehicleConfiguration();
  const focused = useIsFocused();

  const vehicleId = saved.equippedVehicleId;
  const definition = vehicleCatalog[vehicleId];

  const state = useVehicle(
    focused && saved.ready,
    vehicleId,
  );
  const { height } = useWindowDimensions();
  const stageHeight = Math.max(228, Math.min(410, height * 0.46));
  const [frame, setFrame] = useState<FrameTiming>();
  const [backgroundReady, setBackgroundReady] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [sceneAttempt, setSceneAttempt] = useState(0);
  const [hasPresented, setHasPresented] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);

  const { setGarageReady } = useGarageLoading();

  useEffect(() => {
    setFrame(undefined);
    setSceneFailed(false);
    setSceneAttempt((attempt) => attempt + 1);
  }, [vehicleId]);

  useFocusEffect(useCallback(() => () => setFrame(undefined), []));
  useEffect(() => {
    if (frame && backgroundReady) {
      setHasPresented(true);
      setGarageReady(true);
    }
  }, [frame, backgroundReady, setGarageReady]);

  const onFrame = (timing: FrameTiming) => {
    setFrame(timing);
  };

  const vehicle = state.status === 'ready' ? state.vehicle : undefined;
  const error = state.status === 'error' ? state.message : sceneFailed ? 'No se pudo iniciar la vista 3D.' : undefined;
  const covered = focused && !hasPresented && (!frame || !backgroundReady || Boolean(error));
  const status = error ?? (vehicle
    ? (saved.ready ? 'Iluminando el garaje…' : 'Cargando personalización…')
    : state.status === 'loading' ? vehicleStageLabels[state.stage] : vehicleStageLabels.asset);
  const retry = error ? () => {
    if (sceneFailed) {
      setSceneFailed(false);
      setFrame(undefined);
      setSceneAttempt((attempt) => attempt + 1);
    } else {
      prepareVehicle(vehicleId);
    }
  } : undefined;

  return (
    <View style={styles.page}>
      <StatusBar style="light" />
      <Image
        source={workshop}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessible={false}
        onLoadEnd={() => setBackgroundReady(true)}
      />
      <View pointerEvents="none" style={styles.scrim} />
      <SafeAreaView
        style={styles.safe}
        edges={['top', 'left', 'right']}
      >
        <ScrollView
          contentContainerStyle={styles.menu}
          importantForAccessibility={covered || recordsOpen ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={covered || recordsOpen}
          pointerEvents={covered || recordsOpen ? 'none' : 'auto'}>
          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <Text accessibilityRole="header" style={styles.title}>Aventuras{"\n"}sobre ruedas</Text>
            </View>
          </View>
          <View style={styles.stageSpace}>
            <View style={[styles.stage, { height: stageHeight }]} pointerEvents="none">
              {focused && vehicle && saved.ready && (
                <View style={StyleSheet.absoluteFill}>
                  <SceneBoundary
                    key={`${vehicleId}-${sceneAttempt}`}
                    onError={() => setSceneFailed(true)}
                    fallback={null}
                  >
                    <VehicleCanvas onReady={onFrame}>
                      <GarageFraming vehicle={vehicle} rotation={vehicleRotation} />
                      <VehicleInstance vehicle={vehicle} configuration={saved.configuration} rotation={vehicleRotation} shadow />
                    </VehicleCanvas>
                  </SceneBoundary>
                </View>
              )}
              {hasPresented && (!frame || !focused) && !error && <VehicleTransition />}
              {hasPresented && error && retry && (
                <View style={styles.stageError}>
                  <Text accessibilityRole="alert" style={styles.buttonLabel}>{error}</Text>
                  <MenuButton label="Reintentar vista 3D" onPress={retry} />
                </View>
              )}
            </View>
          </View>
          <View style={styles.controls}>
            <Text style={styles.carName}>{definition.name}</Text>
            <MenuButton
              icon={{
                ios: 'play.fill',
                android: 'play_arrow',
              }}
              label="Iniciar aventura"
              primary
              onPress={() => {
                if (
                  vehicle &&
                  frame &&
                  !error
                ) {
                  router.push('/adventure');
                }
              }}
            />
            <View style={styles.actions}>
              <View style={styles.action}><MenuButton
                icon={{ ios: 'wrench.fill', android: 'build' }}
                label="Personalizar"
                onPress={() => router.push('/vehicles')}
              /></View>
              <View style={styles.action}><MenuButton icon={{ ios: 'trophy.fill', android: 'emoji_events' }} label="Récords" onPress={() => setRecordsOpen(true)} /></View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      {covered && <LoadingCover message={status} retry={retry} />}
      {recordsOpen && <PersonalRecordModal onClose={() => setRecordsOpen(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#171310' },
  safe: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17,13,10,0.26)' },
  menu: { flexGrow: 1, paddingTop: 14, paddingBottom: 22 },
  header: { marginHorizontal: 20 },
  titleBlock: { flexShrink: 1, borderLeftColor: '#ffc774', borderLeftWidth: 5, paddingLeft: 12 },
  title: { color: '#fff4de', fontSize: 34, fontWeight: '900', letterSpacing: -1.2, textShadowColor: '#100a07', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  stageSpace: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  stage: { width: '100%', maxWidth: 600 },
  stageError: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20 },
  controls: { marginHorizontal: 20, gap: 9 },
  carName: { color: '#fff4de', fontSize: 25, fontWeight: '900', textShadowColor: '#100a07', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  button: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center', borderRadius: 8, borderWidth: 1 },
  primary: { minHeight: 58, backgroundColor: '#ffc774', borderColor: '#ffda9d' },
  primaryPressed: { backgroundColor: '#e9a951' },
  secondary: { backgroundColor: '#211b16', borderColor: '#78614b' },
  secondaryPressed: { backgroundColor: '#423225' },
  buttonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonLabel: { flexShrink: 1, textAlign: 'center', color: '#fff4de', fontSize: 16, fontWeight: '700' },
  primaryLabel: { color: '#20140b', fontSize: 20, fontWeight: '900' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { flexGrow: 1, flexBasis: 124 },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: '#191410' },
  coverSafe: { flex: 1 },
  coverContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 24, padding: 28 },
  coverMark: { width: 64, height: 6, backgroundColor: '#ffc774', borderRadius: 3 },
  coverTitle: { textAlign: 'center', color: '#fff4de', fontSize: 39, fontWeight: '900' },
  coverMessage: { textAlign: 'center', color: '#ead8bf', fontSize: 16 },
  retryActions: { alignSelf: 'stretch', gap: 10 },
});
