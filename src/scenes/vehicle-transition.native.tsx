import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeOut, useReducedMotion } from 'react-native-reanimated';

const vehiclePreview: number = require('@/assets/images/vehicle-preview.png');
const exit = FadeOut.duration(160).easing(Easing.bezier(0.23, 1, 0.32, 1));

export function VehicleTransition({ lowered = false }: { lowered?: boolean }) {
  const reducedMotion = useReducedMotion();
  const [showIndicator, setShowIndicator] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setShowIndicator(true), 1000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <Animated.View
      exiting={reducedMotion ? undefined : exit}
      style={[styles.overlay, lowered && styles.lowered]}
      pointerEvents="none"
      importantForAccessibility="no">
      <Image source={vehiclePreview} contentFit="contain" style={styles.preview} accessible={false} />
      {showIndicator && (
        <View style={styles.status} accessibilityRole="progressbar" accessibilityLabel="Preparando vista 3D">
          {reducedMotion ? <View style={styles.dot} /> : <ActivityIndicator color="#ffc774" />}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingTop: '9%' },
  lowered: { paddingTop: '20%' },
  preview: { width: '82%', height: '58%' },
  status: { position: 'absolute', bottom: 8, alignSelf: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#ffc774' },
});
