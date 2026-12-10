import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { StorySettlementResult } from '@/features/economy/economy-store';

import type { StoryChapter } from '../story/story-catalog';

export const metres = (distance: number) => distance.toLocaleString('es-CO') + ' m';
const enter = FadeIn.duration(230).easing(Easing.out(Easing.cubic));
const sparkle = FadeInDown.duration(470).easing(Easing.out(Easing.cubic));
const chapterCelebration = FadeInDown.duration(260).easing(Easing.out(Easing.cubic));

export function Action({ label, onPress, primary, disabled }: {
  label: string; onPress: () => void; primary?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.action, primary && styles.primary, (pressed || disabled) && styles.dim]}>
      <Text style={[styles.actionText, primary && styles.primaryText]}>{label}</Text>
    </Pressable>
  );
}

export function IconAction({ label, icon, onPress }: {
  label: string; icon: SymbolViewProps['name']; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.dim]}>
      <SymbolView name={icon} size={24} tintColor="#ffe8bd" accessible={false} />
    </Pressable>
  );
}

export function Introduction({ vehicleName, best, ready, onStart, onExit }: {
  vehicleName: string; best: number; ready: boolean; onStart: () => void; onExit: () => void;
}) {
  return (
    <SafeAreaView style={styles.fill} pointerEvents="box-none">
      <ScrollView contentContainerStyle={styles.intro} showsVerticalScrollIndicator={false}>
        <View style={styles.introHeader}>
          <IconAction label="Regresar al garaje" icon={{ ios: 'arrow.left', android: 'arrow_back' }} onPress={onExit} />
        </View>
        <View style={styles.introSpacer} />
        <View style={styles.introContent}>
          <View style={styles.rule} />
          <Text accessibilityRole="header" style={styles.title}>La aventura{'\n'}del {vehicleName}</Text>
          <Text style={styles.body}>Conduce por el valle, esquiva los obstáculos y recoge monedas.</Text>
          <View style={styles.instructions}>
            <View style={styles.arrows} accessible={false}>
              <SymbolView name={{ ios: 'arrow.left', android: 'arrow_back' }} size={22} tintColor="#ffc774" />
              <SymbolView name={{ ios: 'hand.point.up.left.fill', android: 'swipe' }} size={26} tintColor="#fff4de" />
              <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward' }} size={22} tintColor="#ffc774" />
            </View>
            <Text style={styles.body}>Desliza a izquierda o derecha para cambiar de carril.</Text>
          </View>
          <View style={styles.recordLine}>
            <Text style={styles.body}>Récord personal</Text>
            <Text style={styles.record}>{ready ? metres(best) : '…'}</Text>
          </View>
          <Action primary label="Comenzar aventura" onPress={onStart} disabled={!ready} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Hud({ distance, coins, onPause, hint }: {
  distance: number; coins: number; onPause: () => void; hint: boolean;
}) {
  return (
    <SafeAreaView style={styles.hud} pointerEvents="box-none">
      <View style={styles.hudRow} pointerEvents="box-none">
        <View style={styles.hudStats}>
          <Text style={styles.hudNumber} accessibilityLabel={distance + ' metros'}>{metres(distance)}</Text>
          <View style={styles.hudCoin} accessible accessibilityLabel={coins + ' monedas'}>
            <View style={styles.coin} /><Text style={styles.hudNumber}>{coins}</Text>
          </View>
        </View>
        <IconAction label="Pausa" icon={{ ios: 'pause.fill', android: 'pause' }} onPress={onPause} />
      </View>
      {hint && <Text style={styles.hint}>Desliza para cambiar de carril</Text>}
    </SafeAreaView>
  );
}

export function ChapterHud({
  chapter,
  distance,
  coins,
  onPause,
  hint,
}: {
  chapter: StoryChapter;
  distance: number;
  coins: number;
  onPause: () => void;
  hint: boolean;
}) {
  const progress = Math.min(1, distance / chapter.distanceGoal);
  const coinProgress = Math.min(1, coins / chapter.coinGoal);
  return (
    <SafeAreaView style={styles.hud} pointerEvents="box-none">
      <View style={styles.hudRow} pointerEvents="box-none">
        <View style={styles.chapterHudCard}>
          <Text style={styles.chapterHudTitle} numberOfLines={1}>
            {chapter.number}. {chapter.title}
          </Text>
          <View style={styles.chapterHudLine}>
            <Text
              style={styles.chapterHudValue}
              accessibilityLabel={`${distance} de ${chapter.distanceGoal} metros`}
            >
              {metres(distance)} / {metres(chapter.distanceGoal)}
            </Text>
            <Text
              style={styles.chapterHudValue}
              accessibilityLabel={`${coins} de ${chapter.coinGoal} monedas`}
            >
              {coins} / {chapter.coinGoal} ◉
            </Text>
          </View>
          <View
            style={styles.chapterHudTrack}
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 0,
              max: chapter.distanceGoal,
              now: Math.min(distance, chapter.distanceGoal),
              text: `${metres(distance)} de ${metres(chapter.distanceGoal)}`,
            }}
          >
            <View style={[styles.chapterHudFill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.chapterHudCoinTrack}>
            <View style={[styles.chapterHudCoinFill, { width: `${coinProgress * 100}%` }]} />
          </View>
        </View>
        <IconAction label="Pausa" icon={{ ios: 'pause.fill', android: 'pause' }} onPress={onPause} />
      </View>
      {hint && <Text style={styles.hint}>Desliza para cambiar de carril</Text>}
    </SafeAreaView>
  );
}

export function Overlay({ title, children, reducedMotion }: { title: string; children: ReactNode; reducedMotion: boolean }) {
  return (
    <Animated.View style={styles.overlay} entering={reducedMotion ? undefined : enter}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.panelWrap}>
          <View style={styles.panel} accessibilityViewIsModal>
            <View style={styles.rule} />
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            {children}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}

export function ChapterResults({
  chapter,
  outcome,
  distance,
  coins,
  personalBest,
  newRecord,
  reducedMotion,
  settlement,
  settlementStatus,
  onRetrySettlement,
  onRetry,
  onNextChapter,
  onReturn,
  hasNextChapter,
  campaignComplete,
}: {
  chapter: StoryChapter;
  outcome: 'collision' | 'coin-shortage' | 'victory';
  distance: number;
  coins: number;
  personalBest: number;
  newRecord: boolean;
  reducedMotion: boolean;
  settlement?: StorySettlementResult;
  settlementStatus: 'saving' | 'saved' | 'error';
  onRetrySettlement: () => void;
  onRetry: () => void;
  onNextChapter: () => void;
  onReturn: () => void;
  hasNextChapter: boolean;
  campaignComplete: boolean;
}) {
  const won = outcome === 'victory';
  return (
    <>
      {won && (
        <Animated.View entering={reducedMotion ? undefined : chapterCelebration}>
          <Text style={styles.celebration} accessibilityLiveRegion="polite">
            {campaignComplete ? '✦  ¡Completaste toda la aventura!  ✦' : '✦  ¡Capítulo superado!  ✦'}
          </Text>
        </Animated.View>
      )}
      {newRecord && (
        <Animated.View entering={reducedMotion ? undefined : chapterCelebration}>
          <Text style={styles.celebration}>¡Nuevo récord personal global!</Text>
        </Animated.View>
      )}
      <Text style={styles.body}>
        {outcome === 'collision'
          ? 'Una colisión terminó esta partida. Las monedas recogidas se acreditan igualmente.'
          : outcome === 'coin-shortage'
            ? `Llegaste a la meta. Recoge al menos ${chapter.coinGoal} monedas para completar el capítulo.`
            : `Cumpliste los objetivos: ${metres(chapter.distanceGoal)} y ${chapter.coinGoal} monedas.`}
      </Text>
      <View style={styles.results}>
        <Stat label="Distancia" value={`${metres(distance)} / ${metres(chapter.distanceGoal)}`} />
        <Stat label="Monedas recogidas" value={`${coins} / ${chapter.coinGoal}`} />
        <Stat label="Récord personal global" value={metres(personalBest)} />
      </View>

      {settlementStatus === 'saving' && (
        <Text style={styles.body} accessibilityLiveRegion="polite">
          Guardando monedas y progreso…
        </Text>
      )}
      {settlementStatus === 'error' && (
        <>
          <Text style={styles.rewardError}>
            No se pudo guardar el resultado. Reintenta para proteger tus monedas y progreso.
          </Text>
          <Action label="Reintentar guardado" onPress={onRetrySettlement} primary />
        </>
      )}
      {settlementStatus === 'saved' && settlement && (
        <>
          <View style={styles.recordLine}>
            <Text style={styles.body}>Monedas acreditadas</Text>
            <Text style={styles.record}>+{settlement.coinsCredited}</Text>
          </View>
          {settlement.firstClearReward > 0 ? (
            <Text style={styles.rewardSuccess}>
              Incluye +{settlement.firstClearReward} monedas por primera victoria
            </Text>
          ) : won ? (
            <Text style={styles.body}>
              El premio de primera victoria ya se había obtenido.
            </Text>
          ) : null}
          <Action label="Reintentar capítulo" onPress={onRetry} />
          {won && hasNextChapter && (
            <Action label="Siguiente capítulo" onPress={onNextChapter} primary />
          )}
          {won && campaignComplete && (
            <Text style={styles.campaignComplete} accessibilityLiveRegion="polite">
              Los seis capítulos están completos. ¡Enhorabuena!
            </Text>
          )}
          <Action
            label={campaignComplete ? 'Volver a la campaña' : 'Regresar a Historia'}
            onPress={onReturn}
          />
        </>
      )}
    </>
  );
}

export function Results({ distance, coins, best, newRecord, reducedMotion }: {
  distance: number; coins: number; best: number; newRecord: boolean; reducedMotion: boolean;
}) {
  return (
    <>
      {newRecord && (
        <Animated.View entering={reducedMotion ? undefined : sparkle}>
          <Text style={styles.celebration} accessibilityLiveRegion="polite">✦  ¡Nuevo récord personal!  ✦</Text>
        </Animated.View>
      )}
      <View style={styles.results}>
        <Stat label="Distancia" value={metres(distance)} />
        <Stat label="Monedas" value={String(coins)} />
        <Stat label="Récord personal" value={metres(best)} />
      </View>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.recordLine}>
      <Text style={styles.body}>{label}</Text>
      <Text style={styles.record}>{value}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  intro: { flexGrow: 1, justifyContent: 'space-between' },
  introHeader: { padding: 16, flexDirection: 'row' },
  introSpacer: { flexGrow: 1, minHeight: 94 },
  introContent: { alignSelf: 'center', width: '100%', maxWidth: 560, backgroundColor: '#241c25f5', padding: 21, paddingBottom: 12, borderTopWidth: 1, borderColor: '#aa7854', gap: 12 },
  title: { fontSize: 37, lineHeight: 40, fontWeight: '900', letterSpacing: -0.8, color: '#fff4de', flexShrink: 1 },
  body: { fontSize: 16, color: '#f2dac7', flexShrink: 1, lineHeight: 22 },
  rule: { width: 43, height: 4, borderRadius: 2, backgroundColor: '#ffc774' },
  action: { minHeight: 49, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 15, justifyContent: 'center', borderWidth: 1, borderColor: '#a07668', backgroundColor: '#352833' },
  primary: { backgroundColor: '#ffc774', borderColor: '#ffe0a7', minHeight: 54 },
  actionText: { fontSize: 17, fontWeight: '800', textAlign: 'center', color: '#fff4de' },
  primaryText: { color: '#271917' },
  dim: { opacity: 0.65 },
  iconButton: { minWidth: 50, minHeight: 50, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: '#241b25f5', borderColor: '#af8870', borderWidth: 1 },
  instructions: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  arrows: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  recordLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 18, rowGap: 4, borderTopWidth: 1, borderColor: '#67505a', paddingVertical: 7 },
  record: { color: '#ffc774', fontWeight: '900', fontSize: 20, fontVariant: ['tabular-nums'] },
  hud: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  hudRow: { margin: 14, flexDirection: 'row', gap: 10, justifyContent: 'space-between', alignItems: 'flex-start' },
  hudStats: { flexShrink: 1, flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14, backgroundColor: '#251d27f5' },
  hudNumber: { color: '#fff4de', fontSize: 20, fontWeight: '900', fontVariant: ['tabular-nums'] },
  hudCoin: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  coin: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#ffc774', borderWidth: 2, borderColor: '#fff1b9' },
  hint: { alignSelf: 'center', textAlign: 'center', marginHorizontal: 20, marginBottom: 24, color: '#fff4de', backgroundColor: '#251d27f5', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, fontSize: 15 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#170f1ab8' },
  panelWrap: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  panel: { alignSelf: 'center', width: '100%', maxWidth: 480, padding: 21, gap: 13, borderColor: '#b2876e', borderWidth: 1, backgroundColor: '#241c25', borderRadius: 18 },
  results: { gap: 4 },
  celebration: { color: '#ffc774', fontWeight: '900', fontSize: 18, paddingVertical: 4 },
  chapterHudCard: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#251d27f5',
    gap: 7,
  },
  chapterHudTitle: {
    color: '#fff4de',
    fontSize: 14,
    fontWeight: '900',
  },
  chapterHudLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 3,
  },
  chapterHudValue: {
    color: '#f1dfca',
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  chapterHudTrack: {
    height: 6,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: '#4b4049',
  },
  chapterHudFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#ffc774',
  },
  chapterHudCoinTrack: {
    height: 3,
    overflow: 'hidden',
    borderRadius: 2,
    backgroundColor: '#4b4049',
  },
  chapterHudCoinFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#70d6a3',
  },
  rewardSuccess: {
    color: '#70d6a3',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  rewardError: {
    color: '#ff9292',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    textAlign: 'center',
  },
  campaignComplete: {
    color: '#ffc774',
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 21,
    textAlign: 'center',
  },
  countdown: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' },
  count: { color: '#fff4de', fontSize: 60, fontWeight: '900', textAlign: 'center', textShadowColor: '#221721', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 8, paddingHorizontal: 12 },
});
