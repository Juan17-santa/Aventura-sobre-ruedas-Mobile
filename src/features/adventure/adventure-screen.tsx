import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function AdventureFallback() {
  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.title}>La aventura del Deportivo</Text>
      <Text style={styles.body}>Abre el juego en Android o iOS para conducir por el valle.</Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => router.dismissTo('/')}>
        <Text style={styles.label}>Regresar al garaje</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#211923', padding: 24, gap: 16 },
  title: { color: '#fff4de', fontSize: 36, fontWeight: '900', textAlign: 'center' },
  body: { color: '#fff4de', fontSize: 17, textAlign: 'center' },
  button: { padding: 15, backgroundColor: '#ffc774', borderRadius: 12 },
  label: { color: '#25181a', fontSize: 17, fontWeight: '800' },
});
