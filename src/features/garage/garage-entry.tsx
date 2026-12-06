import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function GarageEntry() {
  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sign}>
          <Text accessibilityRole="header" style={styles.title}>Garaje</Text>
          <Text style={styles.subtitle}>Aventuras sobre ruedas</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#10282d' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 32 },
  sign: { borderLeftWidth: 6, borderLeftColor: '#ffd369', paddingLeft: 18, gap: 6 },
  title: { color: '#fff8e9', fontSize: 48, fontWeight: '900' },
  subtitle: { color: '#c4e0dc', fontSize: 18 },
});
