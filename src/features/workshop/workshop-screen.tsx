import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function WorkshopScreen() {
  return (
    <View style={styles.page}>
      <Pressable accessibilityRole="button" onPress={() => router.replace('/')}>
        <Text style={styles.text}>Volver al garaje</Text>
      </Pressable>
      <Text style={styles.text}>El taller 3D está disponible en la app móvil.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, gap: 16, backgroundColor: '#211b16' },
  text: { color: '#fff4de', fontSize: 17 },
});
