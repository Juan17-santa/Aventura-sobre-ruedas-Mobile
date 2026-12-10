import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useEconomy } from '@/features/economy/economy-store';
import { useVehicleConfiguration } from '@/vehicles/configuration-store';
import { vehicleCatalog } from '@/vehicles/vehicle-catalog';

import { ChapterLandscape } from './chapter-landscape';
import { getStoryChapter, storyChapters } from './story-catalog';

const returnToStory = () => router.dismissTo('/(tabs)/story');

export default function ChapterPresentationScreen() {
  const { chapterId } = useLocalSearchParams<{ chapterId?: string }>();
  const chapter = getStoryChapter(chapterId);
  const economy = useEconomy();
  const vehicles = useVehicleConfiguration();
  const vehicleName = vehicleCatalog[vehicles.equippedVehicleId].name;
  const completed = new Set(economy.storyProgress.completedChapterIds);
  const claimed = new Set(economy.storyProgress.firstClearClaimedChapterIds);
  const chapterIndex = chapter ? storyChapters.indexOf(chapter) : -1;
  const previous = chapterIndex > 0 ? storyChapters[chapterIndex - 1] : undefined;
  const unlocked = chapterIndex === 0 || (previous !== undefined && completed.has(previous.id));
  const ready = economy.ready && vehicles.ready;

  if (!chapter) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.invalidContent}>
          <Text accessibilityRole="header" style={styles.title}>Capítulo no disponible</Text>
          <Text style={styles.body}>No encontramos esta etapa de la aventura.</Text>
          <PageAction label="Volver a Historia" onPress={returnToStory} primary />
        </View>
      </SafeAreaView>
    );
  }

  const start = () => router.push({
    pathname: '/adventure',
    params: {
      mode: 'story',
      chapterId: chapter.id,
    },
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.page}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver a Historia"
            onPress={returnToStory}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <SymbolView
              name={{ ios: 'arrow.left', android: 'arrow_back' }}
              size={19}
              tintColor="#fff4de"
              accessible={false}
            />
            <Text style={styles.backText}>Historia</Text>
          </Pressable>

          <View style={styles.heading}>
            <Text style={styles.eyebrow}>CAPÍTULO {chapter.number} DE {storyChapters.length}</Text>
            <Text accessibilityRole="header" style={styles.title}>{chapter.title}</Text>
          </View>

          <ChapterLandscape scenery={chapter.scenery} height={198} />

          <Text style={styles.summary}>{chapter.summary}</Text>

          <View style={styles.vehicleCard}>
            <View style={styles.vehicleIcon}>
              <SymbolView
                name={{ ios: 'car.side.fill', android: 'directions_car' }}
                size={24}
                tintColor="#ffc774"
                accessible={false}
              />
            </View>
            <View style={styles.vehicleCopy}>
              <Text style={styles.label}>VEHÍCULO DE ESTA AVENTURA</Text>
              <Text style={styles.vehicleName}>{vehicleName}</Text>
              <Text style={styles.smallText}>
                Se mantendrá equipado durante toda la partida.
              </Text>
            </View>
          </View>

          <View style={styles.goalCard}>
            <Text style={styles.sectionTitle}>OBJETIVOS DEL CAPÍTULO</Text>
            <GoalRow
              icon={{ ios: 'point.topleft.down.curvedto.point.bottomright.up', android: 'flag' }}
              label="Recorre"
              value={`${chapter.distanceGoal.toLocaleString('es-CO')} metros`}
            />
            <GoalRow
              icon={{ ios: 'circle.fill', android: 'monetization_on' }}
              label="Recoge al menos"
              value={`${chapter.coinGoal} monedas`}
            />
            <GoalRow
              icon={{ ios: 'sparkles', android: 'auto_awesome' }}
              label="Premio de primera victoria"
              value={`+${chapter.firstClearReward} monedas`}
            />
            <GoalRow
              icon={{ ios: 'speedometer', android: 'speed' }}
              label="Nivel"
              value={chapter.difficultyLabel}
            />
          </View>

          {claimed.has(chapter.id) && (
            <Text style={styles.claimedNotice}>
              El premio de primera victoria de este capítulo ya fue obtenido.
            </Text>
          )}

          {unlocked && !ready && (
            <Text style={styles.loadingNotice}>
              Cargando tu vehículo y progreso guardado…
            </Text>
          )}
          {!unlocked && (
            <Text style={styles.lockNotice}>
              Completa primero el capítulo {chapter.number - 1} para desbloquear esta ruta.
            </Text>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <PageAction
            label={unlocked ? (completed.has(chapter.id) ? 'Repetir capítulo' : 'Comenzar capítulo') : 'Capítulo bloqueado'}
            onPress={start}
            disabled={!unlocked || !ready}
            primary
          />
          <Pressable
            accessibilityRole="button"
            onPress={returnToStory}
            style={({ pressed }) => [styles.returnButton, pressed && styles.pressed]}
          >
            <Text style={styles.returnText}>Regresar a los capítulos</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function GoalRow({
  icon,
  label,
  value,
}: {
  icon: SymbolViewProps['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.goalRow}>
      <View style={styles.goalIcon}>
        <SymbolView name={icon} size={17} tintColor="#ffc774" accessible={false} />
      </View>
      <Text style={styles.goalLabel}>{label}</Text>
      <Text style={styles.goalValue}>{value}</Text>
    </View>
  );
}

function PageAction({
  label,
  onPress,
  primary,
  disabled,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        primary && styles.primaryAction,
        (pressed || disabled) && styles.pressed,
      ]}
    >
      <Text style={[styles.actionText, primary && styles.primaryActionText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#17151b',
  },
  page: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 720,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 20,
    gap: 16,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  backText: {
    color: '#fff4de',
    fontSize: 15,
    fontWeight: '700',
  },
  heading: {
    gap: 5,
  },
  eyebrow: {
    color: '#ffc774',
    fontSize: 12,
    letterSpacing: 1.4,
    fontWeight: '900',
  },
  title: {
    color: '#fff4de',
    fontSize: 31,
    lineHeight: 37,
    fontWeight: '900',
  },
  summary: {
    color: '#d6c6bf',
    fontSize: 16,
    lineHeight: 23,
  },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#554850',
    backgroundColor: '#242027',
  },
  vehicleIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#3a3038',
  },
  vehicleCopy: {
    flex: 1,
    gap: 3,
  },
  label: {
    color: '#b9a6a4',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  vehicleName: {
    color: '#fff4de',
    fontSize: 18,
    fontWeight: '900',
  },
  smallText: {
    color: '#c4b7b2',
    fontSize: 12,
    lineHeight: 16,
  },
  goalCard: {
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#554850',
    backgroundColor: '#242027',
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 1,
    color: '#ffc774',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  goalRow: {
    minHeight: 29,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  goalIcon: {
    width: 27,
    height: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#3b3238',
  },
  goalLabel: {
    flex: 1,
    color: '#d5c6bf',
    fontSize: 13,
    lineHeight: 18,
  },
  goalValue: {
    maxWidth: '43%',
    color: '#fff4de',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
  },
  claimedNotice: {
    color: '#70d6a3',
    fontSize: 13,
    lineHeight: 19,
  },
  loadingNotice: {
    color: '#d4c7bd',
    fontSize: 13,
    lineHeight: 19,
  },
  lockNotice: {
    color: '#ffcb96',
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderColor: '#393139',
    backgroundColor: '#17151b',
  },
  action: {
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#79616a',
    backgroundColor: '#302831',
  },
  primaryAction: {
    minHeight: 56,
    borderColor: '#ffe0a7',
    backgroundColor: '#ffc774',
  },
  actionText: {
    color: '#fff4de',
    fontSize: 16,
    fontWeight: '800',
  },
  primaryActionText: {
    color: '#271917',
    fontSize: 18,
    fontWeight: '900',
  },
  returnButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  returnText: {
    color: '#cbbdb9',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.65,
  },
  invalidContent: {
    flex: 1,
    maxWidth: 480,
    alignSelf: 'center',
    justifyContent: 'center',
    gap: 18,
    padding: 22,
  },
  body: {
    color: '#d6c6bf',
    fontSize: 16,
    lineHeight: 23,
  },
});
