import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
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

import {
  Action,
  ChapterHud,
  ChapterResults,
  Hud,
  Introduction,
  Overlay,
  Results,
  styles,
} from './adventure-ui.native';
import { readRecord, saveRecord, type PersonalRecord } from './record-storage';
import { useCrashSound } from './runner-audio.native';
import { runner } from './runner-config';
import { RunnerScene, type Phase } from './runner-scene.native';
import { RunnerSimulation } from './runner-simulation';
import {
  addCoins,
  retryEconomy,
  settleStoryRun,
  useEconomy,
  type StorySettlementResult,
} from '@/features/economy/economy-store';
import {
  getStoryChapter,
  storyChapters,
  type StoryChapter,
} from '@/features/story/story-catalog';

const emptyStats = { distance: 0, coins: 0 };
const distanceUpdateMs = 100;
const exit = () => router.dismissTo('/');

type StoryOutcome = 'collision' | 'coin-shortage' | 'victory';

function createStoryRunId() {
  return `story-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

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

function ChapterLiveHud({ stats, chapter, playing, onPause }: {
  stats: ReturnType<typeof createHudStats>;
  chapter: NonNullable<ReturnType<typeof getStoryChapter>>;
  playing: boolean;
  onPause: () => void;
}) {
  const snapshot = useSyncExternalStore(stats.subscribe, stats.getSnapshot);
  return (
    <ChapterHud
      chapter={chapter}
      {...snapshot}
      onPause={onPause}
      hint={playing && snapshot.distance < 88}
    />
  );
}

export default function AdventureScreen() {
  const { mode: routeMode, chapterId } = useLocalSearchParams<{
    mode?: string;
    chapterId?: string;
  }>();
  const storyMode = routeMode === 'story';
  const storyChapter = storyMode ? getStoryChapter(chapterId) : undefined;
  const economy = useEconomy();
  const saved = useVehicleConfiguration();
  const returnToStory = () => router.dismissTo('/(tabs)/story');
  const previousChapter = storyChapter
    ? storyChapters[storyChapter.number - 2]
    : undefined;
  const storyLocked = Boolean(
    storyMode &&
    storyChapter &&
    economy.ready &&
    previousChapter &&
    !economy.storyProgress.completedChapterIds.includes(previousChapter.id),
  );

  if (storyMode && !storyChapter) {
    return (
      <StoryLaunchGate
        title="Capítulo no disponible"
        body="No encontramos esta etapa de la aventura."
        actionLabel="Volver a Historia"
        onAction={returnToStory}
      />
    );
  }

  if (storyMode && economy.error) {
    return (
      <StoryLaunchGate
        title="No se pudo cargar el progreso"
        body={economy.error}
        actionLabel="Reintentar progreso"
        onAction={() => {
          void retryEconomy().catch((cause: unknown) => {
            console.error('No se pudo reintentar la carga del progreso de Historia.', cause);
          });
        }}
        secondaryLabel="Volver a Historia"
        onSecondaryAction={returnToStory}
      />
    );
  }

  if (storyMode && (!saved.ready || !economy.ready)) {
    return (
      <StoryLaunchGate
        title="Preparando la aventura"
        body="Cargando tu vehículo y el progreso guardado."
        actionLabel="Volver a Historia"
        onAction={returnToStory}
        loading
      />
    );
  }

  if (storyLocked) {
    return (
      <StoryLaunchGate
        title="Capítulo bloqueado"
        body={`Completa el capítulo ${storyChapter?.number ? storyChapter.number - 1 : ''} antes de continuar.`}
        actionLabel="Volver a Historia"
        onAction={returnToStory}
      />
    );
  }

  const initialRunVehicle = storyMode && storyChapter
    ? {
        id: saved.equippedVehicleId,
        configuration: { ...saved.configurations[saved.equippedVehicleId] },
      }
    : null;

  return (
    <AdventureRun
      storyMode={storyMode}
      storyChapter={storyChapter}
      initialRunVehicle={initialRunVehicle}
      saved={saved}
    />
  );
}

function StoryLaunchGate({
  title,
  body,
  actionLabel,
  onAction,
  loading = false,
  secondaryLabel,
  onSecondaryAction,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
  loading?: boolean;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <View style={page.root}>
      <StatusBar style="light" />
      <Overlay title={title} reducedMotion={reducedMotion}>
        {loading && !reducedMotion && <ActivityIndicator color="#ffc774" />}
        <Text style={styles.body} accessibilityLiveRegion="polite">{body}</Text>
        <Action label={actionLabel} onPress={onAction} primary />
        {secondaryLabel && onSecondaryAction && (
          <Action label={secondaryLabel} onPress={onSecondaryAction} />
        )}
      </Overlay>
    </View>
  );
}

function AdventureRun({
  storyMode,
  storyChapter,
  initialRunVehicle,
  saved,
}: {
  storyMode: boolean;
  storyChapter?: StoryChapter;
  initialRunVehicle: { id: VehicleId; configuration: VehicleConfiguration } | null;
  saved: ReturnType<typeof useVehicleConfiguration>;
}) {
  const [sim] = useState(() => new RunnerSimulation(
    Math.random,
    storyChapter
      ? {
          kind: 'story',
          targetDistance: storyChapter.distanceGoal,
          requiredCoins: storyChapter.coinGoal,
          difficulty: storyChapter.difficulty,
        }
      : { kind: 'infinite' },
  ));
  const [hudStats] = useState(createHudStats);
  const initialPhase: Phase = storyMode ? 'loading' : 'intro';
  const [phase, setPhase] = useState<Phase>(initialPhase);
  const livePhase = useRef<Phase>(initialPhase);
  const setStage = useCallback((stage: Phase) => {
    livePhase.current = stage;
    setPhase(stage);
  }, []);

  const [attempt, setAttempt] = useState(storyMode ? 1 : 0);
  const [sceneKey, setSceneKey] = useState(0);
  const [count, setCount] = useState(3);
  const [finalStats, setFinalStats] = useState(emptyStats);
  const [runVehicle, setRunVehicle] = useState<{
    id: VehicleId;
    configuration: VehicleConfiguration;
  } | null>(initialRunVehicle);

  const [rewardStatus, setRewardStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [storyOutcome, setStoryOutcome] = useState<StoryOutcome>();
  const [storySettlementStatus, setStorySettlementStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [storySettlement, setStorySettlement] = useState<StorySettlementResult>();

  const rewardLock = useRef(false);
  const rewardSaved = useRef(false);
  const storySettlementLock = useRef(false);
  const storySettlementSaved = useRef(false);
  const [storyRunId, setStoryRunId] = useState<string | undefined>(
    () => storyMode ? createStoryRunId() : undefined,
  );

  const [record, setRecord] = useState<PersonalRecord | null>(null);
  const bestDistance = record?.distance ?? 0;
  const [recordReady, setRecordReady] = useState(false);
  const [recordProblem, setRecordProblem] = useState<'read' | 'write'>();
  const [newRecord, setNewRecord] = useState(false);
  const [active, setActive] = useState(!AppState.currentState || AppState.currentState === 'active');
  const activeRef = useRef(active);
  const introFailed = useRef(false);
  const focused = useIsFocused();
  const vehicleId = runVehicle?.id ?? saved.equippedVehicleId;
  const configuration = runVehicle?.configuration ?? saved.configurations[vehicleId];
  const prepared = useVehicle(saved.ready && focused, vehicleId);
  const loadFailed = phase === 'loading' && prepared.status === 'error';
  const displayPhase: Phase = loadFailed ? 'error' : phase;
  const reducedMotion = useReducedMotion();
  const distancePublishedAt = useRef(0);
  const mounted = useRef(false);
  const playCrashSound = useCrashSound();
  const vehicle = prepared.status === 'ready' ? prepared.vehicle : undefined;
  const vehicleName = vehicleCatalog[vehicleId].name;
  const leave = useCallback(() => {
    if (storyMode) router.dismissTo('/(tabs)/story');
    else exit();
  }, [storyMode]);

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
          if (storyMode
            ? storySettlementLock.current || !storySettlementSaved.current
            : rewardLock.current || !rewardSaved.current) {
            return true;
          }

          leave();
          return true;
        case 'loading':
        case 'paused':
          Alert.alert('¿Salir de la partida?', 'Se perderá el avance de esta partida.', [
            { text: 'Cancelar', style: 'cancel' }, { text: 'Salir', onPress: leave },
          ]);
          return true;
        default:
          leave();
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
  }, [leave, pause, storyMode]));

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
    if (prepared.status === 'error') return;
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
    if (storyMode) {
      setStoryRunId(createStoryRunId());
      storySettlementLock.current = false;
      storySettlementSaved.current = false;
      setStoryOutcome(undefined);
      setStorySettlement(undefined);
      setStorySettlementStatus('idle');
    }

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

  const updateRecord = (finished: PersonalRecord) => {
    if (finished.distance > bestDistance) {
      setNewRecord(recordProblem !== 'read');
      setRecord(finished);
      persist(finished);
    } else if (recordProblem) {
      persist(record);
    }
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

  const settleStoryResult = async (result: {
    outcome: StoryOutcome;
    distance: number;
    coins: number;
  }) => {
    if (storySettlementLock.current || storySettlementSaved.current) return;
    const runId = storyRunId;
    if (!storyChapter || !runId) {
      console.error('No se pudo guardar el resultado: falta el capítulo o el identificador de partida.');
      setStorySettlementStatus('error');
      return;
    }

    storySettlementLock.current = true;
    setStorySettlementStatus('saving');
    try {
      const settlement = await settleStoryRun({
        runId,
        chapterId: storyChapter.id,
        coinsCollected: result.coins,
        won: result.outcome === 'victory',
      });
      storySettlementSaved.current = true;
      if (mounted.current) {
        setStorySettlement(settlement);
        setStorySettlementStatus('saved');
      }
    } catch (cause: unknown) {
      console.error('No se pudo acreditar el resultado del capítulo.', cause);
      if (mounted.current) setStorySettlementStatus('error');
    } finally {
      storySettlementLock.current = false;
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

      if (storyMode) {
        setStoryOutcome('collision');
        void settleStoryResult({ outcome: 'collision', ...finished });
      } else {
        void creditReward(finished.coins);
      }
      updateRecord(finished);

      void playCrashSound();
      Vibration.vibrate(65);

      return;
    }

    if (storyMode && sim.finished && storyChapter) {
      const outcome: StoryOutcome = sim.outcome ?? 'coin-shortage';
      const distance = Math.floor(sim.distance);
      const finished = hudStats.publish(distance, coins);
      setFinalStats(finished);
      setStoryOutcome(outcome);
      setStage('results');
      updateRecord(finished);
      void settleStoryResult({ outcome, ...finished });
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
    restart
      ? '¿Reiniciar la partida?'
      : storyMode
        ? '¿Regresar a Historia?'
        : '¿Regresar al garaje?',
    'Se perderá el avance de esta partida.',
    [{ text: 'Cancelar', style: 'cancel' }, { text: restart ? 'Reiniciar' : 'Regresar', onPress: restart ? start : leave }],
  );
  const sceneError = () => {
    if (livePhase.current === 'intro') introFailed.current = true;
    else setStage('error');
  };
  return (
    <View style={page.root}>
      <StatusBar style="light" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {displayPhase !== 'error' && focused && active && !loadFailed && (
          <SceneBoundary key={sceneKey} fallback={null} onError={sceneError}>
            <RunnerScene vehicle={vehicle} configuration={configuration}
              scenery={storyMode ? storyChapter?.scenery : undefined}
              sim={sim} phase={displayPhase} livePhase={livePhase} attempt={attempt} active={active && focused} reducedMotion={reducedMotion}
              onReady={() => {
                if (livePhase.current === 'loading') setStage(activeRef.current ? 'countdown' : 'paused');
              }}
              onTick={tick} onError={sceneError} />
          </SceneBoundary>
        )}
      </View>
      {displayPhase === 'playing' && <DrivingSurface sim={sim} livePhase={livePhase} />}

      {displayPhase === 'intro' && <Introduction vehicleName={vehicleName} best={bestDistance} ready={recordReady && saved.ready}
        onStart={start} onExit={leave} />}
      {(displayPhase === 'playing' || displayPhase === 'countdown') && (
        storyMode && storyChapter
          ? <ChapterLiveHud stats={hudStats} chapter={storyChapter}
              onPause={pause} playing={displayPhase === 'playing'} />
          : <LiveHud stats={hudStats} onPause={pause} playing={displayPhase === 'playing'} />
      )}
      {displayPhase === 'countdown' && (
        <View style={styles.countdown} pointerEvents="none">
          <Text style={styles.count} accessibilityLiveRegion="polite">{count || '¡Vamos!'}</Text>
        </View>
      )}
      {displayPhase === 'loading' && (
        <Overlay
          title={storyChapter ? `Preparando ${storyChapter.title}` : 'Preparando el valle'}
          reducedMotion={reducedMotion}
        >
          {!reducedMotion && <ActivityIndicator color="#ffc774" />}
          <Text style={styles.body} accessibilityLiveRegion="polite">
            Tu {vehicleName} estará listo en un momento.
          </Text>
          <Action
            label={storyMode ? 'Regresar a Historia' : 'Regresar al garaje'}
            onPress={() => confirm(false)}
          />
        </Overlay>
      )}
      {displayPhase === 'error' && (
        <Overlay
          title="La aventura no pudo cargar"
          reducedMotion={reducedMotion}
        >
          <Action label="Reintentar" onPress={retry} primary />
          <Action
            label={storyMode ? 'Regresar a Historia' : 'Regresar al garaje'}
            onPress={leave}
          />
        </Overlay>
      )}
      {displayPhase === 'paused' && (
        <Overlay title={storyChapter ? 'Capítulo en pausa' : 'Aventura en pausa'} reducedMotion={reducedMotion}>
          <Action label="Continuar" primary onPress={() => { setCount(2); setStage('countdown'); }} />
          <Action label="Reiniciar partida" onPress={() => confirm(true)} />
          <Action
            label={storyMode ? 'Regresar a Historia' : 'Regresar al garaje'}
            onPress={() => confirm(false)}
          />
        </Overlay>
      )}
      {displayPhase === 'crash' && !reducedMotion && <View style={[StyleSheet.absoluteFill, page.impact]} />}
      {displayPhase === 'results' && (
        storyMode && storyChapter && storyOutcome
          ? (
            <Overlay
              title={storyOutcome === 'victory'
                ? (storyChapter.number === storyChapters.length
                  ? '¡Destino alcanzado!'
                  : '¡Capítulo superado!')
                : storyOutcome === 'coin-shortage'
                  ? 'Casi lo logras'
                  : 'Fin de la aventura'}
              reducedMotion={reducedMotion}
            >
              <ChapterResults
                chapter={storyChapter}
                outcome={storyOutcome}
                distance={finalStats.distance}
                coins={finalStats.coins}
                personalBest={bestDistance}
                newRecord={newRecord}
                reducedMotion={reducedMotion}
                settlement={storySettlement}
                settlementStatus={storySettlementStatus === 'saved'
                  ? 'saved'
                  : storySettlementStatus === 'error'
                    ? 'error'
                    : 'saving'}
                onRetrySettlement={() => {
                  void settleStoryResult({
                    outcome: storyOutcome,
                    ...finalStats,
                  });
                }}
                onRetry={start}
                onNextChapter={() => {
                  const nextChapter = storyChapters[storyChapter.number];
                  if (nextChapter) {
                    router.replace({
                      pathname: '/story-chapter',
                      params: { chapterId: nextChapter.id },
                    });
                  }
                }}
                onReturn={leave}
                hasNextChapter={storyChapter.number < storyChapters.length}
                campaignComplete={
                  storyChapter.number === storyChapters.length &&
                  storyOutcome === 'victory'
                }
              />
              {recordProblem === 'write' && (
                <Action label="Reintentar guardar récord" onPress={() => persist(record)} />
              )}
              {recordProblem === 'read' && (
                <Text style={styles.body}>El récord personal no está disponible.</Text>
              )}
            </Overlay>
          )
          : (
            <Overlay title="¡Fin de la aventura!" reducedMotion={reducedMotion}>
              <Results
                {...finalStats}
                best={bestDistance}
                newRecord={newRecord}
                reducedMotion={reducedMotion}
              />

              {rewardStatus === 'saving' && (
                <Text style={styles.body}>Guardando tus monedas...</Text>
              )}

              {rewardStatus === 'saved' && finalStats.coins > 0 && (
                <Text style={page.rewardSuccess}>
                  +{finalStats.coins} monedas agregadas a tu saldo
                </Text>
              )}

              {rewardStatus === 'error' && (
                <>
                  <Text style={page.rewardError}>No se pudieron guardar tus monedas.</Text>
                  <Action
                    label="Reintentar guardar monedas"
                    onPress={() => { void creditReward(finalStats.coins); }}
                  />
                </>
              )}

              {recordProblem === 'write' && (
                <Action label="Reintentar guardar récord" onPress={() => persist(record)} />
              )}
              {recordProblem === 'read' && (
                <Text style={styles.body}>El récord guardado no está disponible.</Text>
              )}

              {rewardStatus === 'saved' && (
                <>
                  <Action label="Volver a jugar" onPress={start} primary />
                  <Action label="Regresar al garaje" onPress={leave} />
                </>
              )}
            </Overlay>
          )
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