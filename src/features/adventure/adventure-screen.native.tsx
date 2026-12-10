import { router, useFocusEffect } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { ActivityIndicator, Alert, AppState, BackHandler, StyleSheet, Text, Vibration, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { SceneBoundary } from '@/scenes/scene-boundary';
import { prepareVehicle, useVehicle } from '@/scenes/vehicle-session.native';
import type { VehicleConfiguration } from '@/vehicles/configuration';
import { useVehicleConfiguration } from '@/vehicles/configuration-store';
import { vehicleCatalog } from '@/vehicles/vehicle-catalog';
import type { VehicleId } from '@/vehicles/vehicle-catalog';

import { Action, Hud, Introduction, Overlay, Results, styles } from './adventure-ui.native';
import { readRecord, saveRecord, type PersonalRecord } from './record-storage';
import { useCrashSound } from './runner-audio.native';
import { runner } from './runner-config';
import { RunnerScene, type Phase } from './runner-scene.native';
import { RunnerSimulation } from './runner-simulation';
import { addCoins } from '@/features/economy/economy-store';

const emptyStats = { distance: 0, coins: 0 };
const distanceUpdateMs = 100;
const exit = () => router.dismissTo('/');

function createHudStats() {
  let snapshot = emptyStats;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    publish(distance: number, coins: number) {
      if (snapshot.distance !== distance || snapshot.coins !== coins) {
        snapshot = { distance, coins };
        listeners.forEach((listener) => listener());
      }
      return snapshot;
    },
  };
}

function LiveHud({ stats, playing, onPause }: {
  stats: ReturnType<typeof createHudStats>; playing: boolean; onPause: () => void;
}) {
  const snapshot = useSyncExternalStore(stats.subscribe, stats.getSnapshot);
  return <Hud {...snapshot} onPause={onPause} hint={playing && snapshot.distance < 88} />;
}

export default function AdventureScreen() {
  const [sim] = useState(() => new RunnerSimulation());
  const [hudStats] = useState(createHudStats);
  const [phase, setPhase] = useState<Phase>('intro');
  const livePhase = useRef<Phase>('intro');
  const setStage = useCallback((stage: Phase) => {
    livePhase.current = stage;
    setPhase(stage);
  }, []);

  const [attempt, setAttempt] = useState(0);
  const [sceneKey, setSceneKey] = useState(0);
  const [count, setCount] = useState(3);
  const [finalStats, setFinalStats] = useState(emptyStats);
  const [runVehicle, setRunVehicle] = useState<{
    id: VehicleId;
    configuration: VehicleConfiguration;
  } | null>(null);

  const [rewardStatus, setRewardStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');

  const rewardLock = useRef(false);
  const rewardSaved = useRef(false);

  const [record, setRecord] = useState<PersonalRecord | null>(null);
  const bestDistance = record?.distance ?? 0;
  const [recordReady, setRecordReady] = useState(false);
  const [recordProblem, setRecordProblem] = useState<'read' | 'write'>();
  const [newRecord, setNewRecord] = useState(false);
  const [active, setActive] = useState(!AppState.currentState || AppState.currentState === 'active');
  const activeRef = useRef(active);
  const introFailed = useRef(false);
  const saved = useVehicleConfiguration();
  const focused = useIsFocused();
  const vehicleId = runVehicle?.id ?? saved.equippedVehicleId;
  const configuration = runVehicle?.configuration ?? saved.configurations[vehicleId];
  const prepared = useVehicle(saved.ready && focused, vehicleId);
  const reducedMotion = useReducedMotion();
  const distancePublishedAt = useRef(0);
  const mounted = useRef(false);
  const playCrashSound = useCrashSound();
  const vehicle = prepared.status === 'ready' ? prepared.vehicle : undefined;
  const vehicleName = vehicleCatalog[vehicleId].name;

  useEffect(() => {
    mounted.current = true;
    void readRecord().then((best) => {
      if (mounted.current) setRecord(best);
    }).catch(() => {
      if (mounted.current) setRecordProblem('read');
    }).finally(() => {
      if (mounted.current) setRecordReady(true);
    });
    return () => { mounted.current = false; };
  }, []);

  const pause = useCallback(() => {
    if (livePhase.current !== 'playing' && livePhase.current !== 'countdown') return;
    setStage('paused');
    hudStats.publish(Math.floor(sim.distance), sim.collected);
  }, [hudStats, setStage, sim]);

  useFocusEffect(useCallback(() => {
    const updateActivity = (inForeground: boolean) => {
      activeRef.current = inForeground;
      setActive(inForeground);
      if (!inForeground) pause();
    };
    updateActivity(!AppState.currentState || AppState.currentState === 'active');
    const stateListener = AppState.addEventListener('change', (state) => updateActivity(state === 'active'));
    const blurListener = AppState.addEventListener('blur', () => updateActivity(false));
    const focusListener = AppState.addEventListener('focus', () => updateActivity(AppState.currentState === 'active'));
    const backListener = BackHandler.addEventListener('hardwareBackPress', () => {
      switch (livePhase.current) {
        case 'playing':
        case 'countdown':
          pause();
          return true;
        case 'crash':
          return true;

        case 'results':
          if (rewardLock.current || !rewardSaved.current) {
            return true;
          }

          exit();
          return true;
        case 'loading':
        case 'paused':
          Alert.alert('¿Salir de la partida?', 'Se perderá el avance de esta partida.', [
            { text: 'Cancelar', style: 'cancel' }, { text: 'Salir', onPress: exit },
          ]);
          return true;
        default:
          exit();
          return true;
      }
    });
    return () => {
      stateListener.remove();
      blurListener.remove();
      focusListener.remove();
      backListener.remove();
      if (mounted.current) updateActivity(false);
    };
  }, [pause]));

  useEffect(() => {
    if (phase !== 'countdown' || !active) return;
    const timer = setTimeout(() => {
      if (livePhase.current !== 'countdown') return;
      if (count > 0) setCount(count - 1);
      else setStage('playing');
    }, count === 0 ? runner.countdownBeat / 2 : runner.countdownBeat);
    return () => clearTimeout(timer);
  }, [active, count, phase, setStage]);

  useEffect(() => {
    if (phase !== 'loading' || !active) return;
    if (prepared.status === 'error') {
      setStage('error');
      return;
    }
    const timer = setTimeout(() => setStage('error'), 18000);
    return () => clearTimeout(timer);
  }, [active, phase, prepared.status, setStage]);

  useEffect(() => {
    if (phase !== 'crash') return;
    const timer = setTimeout(() => setStage('results'), reducedMotion ? 0 : runner.crashDelay);
    return () => clearTimeout(timer);
  }, [phase, reducedMotion, setStage]);

  const start = () => {
    if (rewardLock.current) return;

    const selectedVehicleId = runVehicle?.id ?? saved.equippedVehicleId;
    const selectedConfiguration =
      runVehicle?.configuration ?? saved.configurations[selectedVehicleId];

    if (!runVehicle) {
      setRunVehicle({
        id: selectedVehicleId,
        configuration: { ...selectedConfiguration },
      });
    }

    if (introFailed.current) {
      introFailed.current = false;
      setSceneKey((value) => value + 1);
    }

    if (prepared.status === 'error') prepareVehicle(selectedVehicleId);

    rewardSaved.current = false;
    setRewardStatus('idle');

    sim.reset();
    distancePublishedAt.current = 0;
    hudStats.publish(0, 0);
    setFinalStats(emptyStats);
    setNewRecord(false);
    setCount(3);
    setAttempt((value) => value + 1);
    setStage('loading');
  };

  const retry = () => {
    setSceneKey((value) => value + 1);
    start();
  };

  const persist = (candidate: PersonalRecord | null) => {
    void (candidate ? saveRecord(candidate) : readRecord()).then((best) => {
      if (!mounted.current) return;
      setRecord((value) => best && best.distance >= (value?.distance ?? 0) ? best : value);
      setRecordProblem(undefined);
    }).catch(() => {
      if (mounted.current) setRecordProblem('write');
    });
  };

  const creditReward = async (coins: number) => {
    if (rewardLock.current || rewardSaved.current) return;

    rewardLock.current = true;
    setRewardStatus('saving');

    try {
      await addCoins(coins);

      rewardSaved.current = true;

      if (mounted.current) {
        setRewardStatus('saved');
      }
    } catch {
      if (mounted.current) {
        setRewardStatus('error');
      }
    } finally {
      rewardLock.current = false;
    }
  };

  const tick = () => {
    if (livePhase.current !== 'playing') return;

    const coins = sim.collected;

    if (sim.crashed) {
      const distance = Math.floor(sim.distance);
      const finished = hudStats.publish(distance, coins);

      setStage('crash');
      setFinalStats(finished);

      // Acreditar las monedas de la partida.
      void creditReward(finished.coins);

      // Gestionar el récord personal.
      if (distance > bestDistance) {
        setNewRecord(recordProblem !== 'read');
        setRecord(finished);
        persist(finished);
      } else if (recordProblem) {
        persist(record);
      }

      void playCrashSound();
      Vibration.vibrate(65);

      return;
    }

    const previous = hudStats.getSnapshot();
    const now = performance.now();

    if (now - distancePublishedAt.current >= distanceUpdateMs) {
      distancePublishedAt.current = now;

      hudStats.publish(
        Math.floor(sim.distance),
        coins,
      );
    } else if (coins !== previous.coins) {
      hudStats.publish(previous.distance, coins);
    }
  };

  const confirm = (restart: boolean) => Alert.alert(
    restart ? '¿Reiniciar la partida?' : '¿Regresar al garaje?',
    'Se perderá el avance de esta partida.',
    [{ text: 'Cancelar', style: 'cancel' }, { text: restart ? 'Reiniciar' : 'Regresar', onPress: restart ? start : exit }],
  );
  const sceneError = () => {
    if (livePhase.current === 'intro') introFailed.current = true;
    else setStage('error');
  };
  return (
    <View style={page.root}>
      <StatusBar style="light" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {phase !== 'error' && focused && active && (
          <SceneBoundary key={sceneKey} fallback={null} onError={sceneError}>
            <RunnerScene vehicle={vehicle} configuration={configuration}
              sim={sim} phase={phase} livePhase={livePhase} attempt={attempt} active={active && focused} reducedMotion={reducedMotion}
              onReady={() => {
                if (livePhase.current === 'loading') setStage(activeRef.current ? 'countdown' : 'paused');
              }}
              onTick={tick} onError={sceneError} />
          </SceneBoundary>
        )}
      </View>
      {phase === 'playing' && <DrivingSurface sim={sim} livePhase={livePhase} />}

      {phase === 'intro' && <Introduction vehicleName={vehicleName} best={bestDistance} ready={recordReady && saved.ready}
        onStart={start} onExit={exit} />}
      {(phase === 'playing' || phase === 'countdown') && (
        <LiveHud stats={hudStats} onPause={pause} playing={phase === 'playing'} />
      )}
      {phase === 'countdown' && (
        <View style={styles.countdown} pointerEvents="none">
          <Text style={styles.count} accessibilityLiveRegion="polite">{count || '¡Vamos!'}</Text>
        </View>
      )}
      {phase === 'loading' && (
        <Overlay title="Preparando el valle" reducedMotion={reducedMotion}>
          {!reducedMotion && <ActivityIndicator color="#ffc774" />}
          <Text style={styles.body} accessibilityLiveRegion="polite">Tu {vehicleName} estará listo en un momento.</Text>
          <Action label="Regresar al garaje" onPress={() => confirm(false)} />
        </Overlay>
      )}
      {phase === 'error' && (
        <Overlay title="El valle no pudo cargar" reducedMotion={reducedMotion}>
          <Action label="Reintentar" onPress={retry} primary />
          <Action label="Regresar al garaje" onPress={exit} />
        </Overlay>
      )}
      {phase === 'paused' && (
        <Overlay title="Aventura en pausa" reducedMotion={reducedMotion}>
          <Action label="Continuar" primary onPress={() => { setCount(2); setStage('countdown'); }} />
          <Action label="Reiniciar partida" onPress={() => confirm(true)} />
          <Action label="Regresar al garaje" onPress={() => confirm(false)} />
        </Overlay>
      )}
      {phase === 'crash' && !reducedMotion && <View style={[StyleSheet.absoluteFill, page.impact]} />}
      {phase === 'results' && (
        <Overlay
          title="¡Fin de la aventura!"
          reducedMotion={reducedMotion}
        >
          <Results
            {...finalStats}
            best={bestDistance}
            newRecord={newRecord}
            reducedMotion={reducedMotion}
          />

          {rewardStatus === 'saving' && (
            <Text style={styles.body}>
              Guardando tus monedas...
            </Text>
          )}

          {rewardStatus === 'saved' && finalStats.coins > 0 && (
            <Text style={page.rewardSuccess}>
              +{finalStats.coins} monedas agregadas a tu saldo
            </Text>
          )}

          {rewardStatus === 'error' && (
            <>
              <Text style={page.rewardError}>
                No se pudieron guardar tus monedas.
              </Text>

              <Action
                label="Reintentar guardar monedas"
                onPress={() => {
                  void creditReward(finalStats.coins);
                }}
              />
            </>
          )}

          {recordProblem === 'write' && (
            <Action
              label="Reintentar guardar récord"
              onPress={() => persist(record)}
            />
          )}

          {recordProblem === 'read' && (
            <Text style={styles.body}>
              El récord guardado no está disponible.
            </Text>
          )}

          {rewardStatus === 'saved' && (
            <>
              <Action
                label="Volver a jugar"
                onPress={start}
                primary
              />

              <Action
                label="Regresar al garaje"
                onPress={exit}
              />
            </>
          )}
        </Overlay>
      )}
    </View>
  );
}


function DrivingSurface({ sim, livePhase }: { sim: RunnerSimulation; livePhase: RefObject<Phase> }) {
  const swipeStartX = useRef<number | undefined>(undefined);
  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    activeOffsetX: [-runner.swipeThreshold, runner.swipeThreshold],
    failOffsetY: [-20, 20],
    onBegin: ({ absoluteX }) => {
      swipeStartX.current = livePhase.current === 'playing' ? absoluteX : undefined;
    },
    onActivate: ({ absoluteX }) => {
      // Android resets translationX when the pan activates. Use window coordinates.
      const startX = swipeStartX.current;
      swipeStartX.current = undefined;
      if (livePhase.current !== 'playing' || startX === undefined) return;
      const displacement = absoluteX - startX;
      if (displacement < 0) sim.steer(-1);
      else if (displacement > 0) sim.steer(1);
    },
    onFinalize: () => {
      swipeStartX.current = undefined;
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill} collapsable={false} accessible
        accessibilityLabel="Carretera de tres carriles"
        accessibilityHint="Cambia de carril hacia la izquierda o hacia la derecha"
        accessibilityActions={[{ name: 'left', label: 'Carril izquierdo' }, { name: 'right', label: 'Carril derecho' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (livePhase.current === 'playing') sim.steer(nativeEvent.actionName === 'left' ? -1 : 1);
        }} />
    </GestureDetector>
  );
}

const page = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#51364c',
  },
  impact: {
    backgroundColor: '#29142166',
  },
  rewardSuccess: {
    color: '#70d6a3',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  rewardError: {
    color: '#ff9292',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});