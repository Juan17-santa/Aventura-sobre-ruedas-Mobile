import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useEconomy, retryEconomy } from '@/features/economy/economy-store';
import { useVehicleConfiguration } from '@/vehicles/configuration-store';
import { vehicleCatalog } from '@/vehicles/vehicle-catalog';

import { ChapterLandscape } from './chapter-landscape';
import {
  storyChapters,
  totalFirstClearReward,
  type StoryChapter,
} from './story-catalog';

export default function StoryScreen() {
  const economy = useEconomy();
  const vehicles = useVehicleConfiguration();
  const completed = useMemo(
    () => new Set(economy.storyProgress.completedChapterIds),
    [economy.storyProgress.completedChapterIds],
  );
  const completedCount = completed.size;
  const campaignComplete = completedCount === storyChapters.length;
  const vehicleName = vehicleCatalog[vehicles.equippedVehicleId].name;
  const canLaunch = economy.ready && vehicles.ready;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>MODO HISTORIA</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Tu gran aventura
          </Text>
          <Text style={styles.subtitle}>
            Seis caminos, un solo viaje. Completa cada etapa para descubrir la siguiente.
          </Text>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressTitleRow}>
            <View>
              <Text style={styles.progressLabel}>PROGRESO DE CAMPAÑA</Text>
              <Text style={styles.progressCount}>
                {completedCount} de {storyChapters.length} capítulos
              </Text>
            </View>
            <View style={styles.progressIcon}>
              <SymbolView
                name={{ ios: 'map.fill', android: 'map' }}
                size={23}
                tintColor="#ffc774"
                accessible={false}
              />
            </View>
          </View>
          <View
            style={styles.track}
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 0,
              max: storyChapters.length,
              now: completedCount,
              text: `${completedCount} de ${storyChapters.length} capítulos`,
            }}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${(completedCount / storyChapters.length) * 100}%` },
              ]}
            />
          </View>
          <Text style={styles.progressHint}>
            Hasta {totalFirstClearReward.toLocaleString('es-CO')} monedas en premios de primera victoria.
          </Text>
          {campaignComplete && (
            <Text style={styles.campaignComplete} accessibilityLiveRegion="polite">
              ¡Campaña completada! Puedes repetir cualquier capítulo.
            </Text>
          )}
        </View>

        <View style={styles.vehicleBanner}>
          <View style={styles.vehicleIcon}>
            <SymbolView
              name={{ ios: 'car.side.fill', android: 'directions_car' }}
              size={22}
              tintColor="#e9cda6"
              accessible={false}
            />
          </View>
          <View style={styles.vehicleCopy}>
            <Text style={styles.vehicleLabel}>VEHÍCULO EQUIPADO</Text>
            <Text style={styles.vehicleName}>{vehicleName}</Text>
          </View>
          {!vehicles.ready && <Text style={styles.loadingText}>Cargando…</Text>}
        </View>

        {economy.error && (
          <View style={styles.errorCard} accessibilityLiveRegion="polite">
            <Text style={styles.errorText}>
              No se pudo cargar el progreso: {economy.error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void retryEconomy().catch((cause: unknown) => {
                  console.error('No se pudo reintentar la carga de economía.', cause);
                });
              }}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.chapterList}>
          {storyChapters.map((chapter, index) => {
            const previous = storyChapters[index - 1];
            const unlocked = index === 0 || (previous !== undefined && completed.has(previous.id));
            const isCompleted = completed.has(chapter.id);
            return (
              <ChapterCard
                key={chapter.id}
                chapter={chapter}
                completed={isCompleted}
                unlocked={unlocked}
                ready={canLaunch}
                onPress={() => router.push({
                  pathname: '/story-chapter',
                  params: { chapterId: chapter.id },
                })}
              />
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ChapterCard({
  chapter,
  completed,
  unlocked,
  ready,
  onPress,
}: {
  chapter: StoryChapter;
  completed: boolean;
  unlocked: boolean;
  ready: boolean;
  onPress: () => void;
}) {
  const locked = !unlocked;
  const disabled = locked || !ready;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Capítulo ${chapter.number}: ${chapter.title}`}
      accessibilityHint={
        locked
          ? 'Completa el capítulo anterior para desbloquearlo'
          : 'Abre los detalles de este capítulo'
      }
      accessibilityState={{ disabled, selected: completed }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chapterCard,
        locked && styles.lockedCard,
        pressed && styles.pressedCard,
      ]}
    >
      <View style={styles.landscapeWrap}>
        <ChapterLandscape scenery={chapter.scenery} height={118} />
        <View style={[
          styles.chapterNumber,
          completed && styles.chapterNumberCompleted,
          locked && styles.chapterNumberLocked,
        ]}>
          <Text style={styles.chapterNumberText}>
            {String(chapter.number).padStart(2, '0')}
          </Text>
        </View>
        <View style={styles.statusBadge}>
          <SymbolView
            name={completed
              ? { ios: 'checkmark.circle.fill', android: 'check_circle' }
              : locked
                ? { ios: 'lock.fill', android: 'lock' }
                : { ios: 'play.circle.fill', android: 'play_circle' }}
            size={18}
            tintColor={completed ? '#70d6a3' : locked ? '#a59ba2' : '#ffc774'}
            accessible={false}
          />
          <Text style={[styles.statusText, completed && styles.completedText]}>
            {completed ? 'Completado' : locked ? 'Bloqueado' : 'Disponible'}
          </Text>
        </View>
      </View>
      <View style={styles.chapterInfo}>
        <Text style={styles.chapterTitle}>{chapter.title}</Text>
        <Text style={styles.chapterSummary}>{chapter.summary}</Text>
        <View style={styles.chapterGoals}>
          <Goal icon="distance" value={`${chapter.distanceGoal.toLocaleString('es-CO')} m`} />
          <Goal icon="coins" value={`${chapter.coinGoal} monedas`} />
          <Goal icon="reward" value={`+${chapter.firstClearReward}`} />
        </View>
        {locked && (
          <Text style={styles.lockHint}>
            Completa el capítulo {chapter.number - 1} para continuar.
          </Text>
        )}
        {!ready && !locked && (
          <Text style={styles.lockHint}>Cargando el progreso guardado…</Text>
        )}
      </View>
    </Pressable>
  );
}

function Goal({ icon, value }: {
  icon: 'distance' | 'coins' | 'reward';
  value: string;
}) {
  const symbol: SymbolViewProps['name'] = icon === 'distance'
    ? { ios: 'flag.fill', android: 'flag' }
    : icon === 'coins'
      ? { ios: 'circle.fill', android: 'monetization_on' }
      : { ios: 'sparkles', android: 'auto_awesome' };
  return (
    <View style={styles.goal}>
      <SymbolView
        name={symbol}
        size={14}
        tintColor="#ffc774"
        accessible={false}
      />
      <Text style={styles.goalText}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#17151b',
  },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 30,
    gap: 18,
  },
  heading: {
    gap: 6,
  },
  eyebrow: {
    color: '#ffc774',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  title: {
    color: '#fff4de',
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    maxWidth: 520,
    color: '#cbbdb9',
    fontSize: 15,
    lineHeight: 21,
  },
  progressCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#584a50',
    backgroundColor: '#242027',
    gap: 12,
  },
  progressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: '#b9a6a4',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  progressCount: {
    marginTop: 4,
    color: '#fff4de',
    fontSize: 18,
    fontWeight: '800',
  },
  progressIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#3a3038',
  },
  track: {
    height: 8,
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: '#403940',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#ffc774',
  },
  progressHint: {
    color: '#cbbdb9',
    fontSize: 13,
    lineHeight: 18,
  },
  campaignComplete: {
    color: '#70d6a3',
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '800',
  },
  vehicleBanner: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#28242b',
    borderWidth: 1,
    borderColor: '#443b43',
  },
  vehicleIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#40363b',
  },
  vehicleCopy: {
    flex: 1,
    gap: 2,
  },
  vehicleLabel: {
    color: '#b9a6a4',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  vehicleName: {
    color: '#fff4de',
    fontSize: 16,
    fontWeight: '800',
  },
  loadingText: {
    color: '#cbbdb9',
    fontSize: 12,
  },
  errorCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a65e5e',
    backgroundColor: '#37252b',
    gap: 10,
  },
  errorText: {
    color: '#ffd0ca',
    fontSize: 14,
    lineHeight: 20,
  },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: '#ffc774',
  },
  retryText: {
    color: '#271917',
    fontSize: 15,
    fontWeight: '900',
  },
  chapterList: {
    gap: 14,
  },
  chapterCard: {
    overflow: 'hidden',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#53464d',
    backgroundColor: '#242027',
  },
  lockedCard: {
    borderColor: '#3f3940',
    opacity: 0.78,
  },
  pressedCard: {
    opacity: 0.83,
  },
  landscapeWrap: {
    position: 'relative',
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  chapterNumber: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#fff0d3',
    backgroundColor: '#29252bdf',
  },
  chapterNumberCompleted: {
    borderColor: '#70d6a3',
  },
  chapterNumberLocked: {
    borderColor: '#777078',
  },
  chapterNumberText: {
    color: '#fff4de',
    fontSize: 14,
    fontWeight: '900',
  },
  statusBadge: {
    position: 'absolute',
    right: 19,
    top: 18,
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: '#201b22e8',
  },
  statusText: {
    color: '#ffc774',
    fontSize: 12,
    fontWeight: '800',
  },
  completedText: {
    color: '#70d6a3',
  },
  chapterInfo: {
    padding: 15,
    gap: 8,
  },
  chapterTitle: {
    color: '#fff4de',
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '900',
  },
  chapterSummary: {
    color: '#cbbdb9',
    fontSize: 14,
    lineHeight: 20,
  },
  chapterGoals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 13,
    rowGap: 8,
    marginTop: 2,
  },
  goal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  goalText: {
    color: '#f1dfca',
    fontSize: 12,
    fontWeight: '700',
  },
  lockHint: {
    marginTop: 2,
    color: '#a59ba2',
    fontSize: 12,
    lineHeight: 17,
  },
});
