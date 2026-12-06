import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Action, IconAction, metres } from '../adventure/adventure-ui.native';
import { readRecord, type PersonalRecord } from '../adventure/record-storage';

type RecordState = { status: 'loading' | 'error' } | { status: 'ready'; record: PersonalRecord | null };

const gold = '#ffc774';

export function PersonalRecordModal({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<RecordState>({ status: 'loading' });
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let open = true;
    void readRecord().then((record) => {
      if (open) setState({ status: 'ready', record });
    }).catch(() => {
      if (open) setState({ status: 'error' });
    });
    return () => { open = false; };
  }, []);

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent
      animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <ScrollView contentContainerStyle={styles.center}>
          <View style={styles.card} accessibilityViewIsModal>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.title}>Récord personal</Text>
              <IconAction label="Cerrar récord personal" icon={{ ios: 'xmark', android: 'close' }} onPress={onClose} />
            </View>
            <View style={styles.trophy}>
              <SymbolView name={{ ios: 'trophy.fill', android: 'emoji_events' }} size={40} tintColor={gold} accessible={false} />
            </View>
            {state.status === 'loading' && <ActivityIndicator color={gold} accessibilityLabel="Cargando récord personal" />}
            {state.status === 'error' && <Text accessibilityRole="alert" style={styles.message}>El récord guardado no está disponible.</Text>}
            {state.status === 'ready' && (state.record ? (
              <>
                <View style={styles.distance}>
                  <Text style={styles.label}>Mejor distancia</Text>
                  <Text style={styles.distanceValue}>{metres(state.record.distance)}</Text>
                </View>
                <View style={styles.coinRow}>
                  <SymbolView name={{ ios: 'circle.circle.fill', android: 'toll' }} size={25} tintColor={gold} accessible={false} />
                  <View style={styles.coinLabels}>
                    <Text style={styles.coinLabel}>Monedas recogidas</Text>
                    <Text style={styles.caption}>Durante tu mejor partida</Text>
                  </View>
                  <Text style={styles.coinValue} accessibilityLabel={state.record.coins === null ? 'Cantidad desconocida' : undefined}>
                    {state.record.coins?.toLocaleString('es-CO') ?? '—'}
                  </Text>
                </View>
              </>
            ) : (
              <Text style={styles.message}>Completa tu primera aventura para establecer tu récord personal</Text>
            ))}
            <Action label="Cerrar" onPress={onClose} primary />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(17,13,10,0.74)' },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 400, padding: 18, gap: 16, borderRadius: 22, borderWidth: 1, borderColor: '#78614b', backgroundColor: '#211b16' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1, color: '#fff4de', fontSize: 24, fontWeight: '900' },
  trophy: { alignSelf: 'center', width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#78614b', backgroundColor: '#332619' },
  distance: { alignItems: 'center', gap: 2 },
  label: { color: '#fff4de', fontSize: 16, textAlign: 'center', fontWeight: '700' },
  distanceValue: { color: gold, fontSize: 39, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'] },
  coinRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#604b36', backgroundColor: '#2c2219' },
  coinLabels: { flexGrow: 1, flexShrink: 1, flexBasis: 120, gap: 2 },
  coinLabel: { color: '#fff4de', fontSize: 16, fontWeight: '700' },
  caption: { color: '#decab0', fontSize: 13 },
  coinValue: { flexShrink: 1, color: gold, fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
  message: { color: '#fff4de', fontSize: 16, textAlign: 'center', marginVertical: 6 },
});
