import { useAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';

const crash: number = require('@/assets/audio/crash.wav');

export function useCrashSound() {
  const impact = useAudioPlayer(crash, { downloadFirst: true });

  useEffect(() => {
    let lastError: string | null = null;
    const subscription = impact.addListener('playbackStatusUpdate', ({ error }) => {
      if (error && error !== lastError) console.warn('Error de audio del choque.', error);
      lastError = error;
    });
    return () => subscription.remove();
  }, [impact]);

  return async () => {
    try {
      await impact.seekTo(0);
      impact.play();
    } catch (error) {
      console.warn('No se pudo reproducir el sonido del choque.', error);
    }
  };
}
