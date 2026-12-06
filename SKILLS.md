# Reglas de desarrollo móvil

- Trabaja en el frontend móvil con React Native, Expo y TypeScript. Reutiliza componentes y separa presentación, estado, navegación y gestión de recursos. Mantén el proyecto sin backend ni base de datos.
- Diseña interacciones infantiles con identidad de vehículos, acciones reconocibles y respuesta inmediata. Evita diseños genéricos. Adapta áreas táctiles, contraste, etiquetas, tamaño de texto y áreas seguras a pantallas distintas. Verifica VoiceOver y TalkBack cuando haya dispositivos disponibles.
- Aplica animaciones fluidas con una función clara, como confirmar una selección o conservar el contexto al navegar. Respeta el movimiento reducido. Pausa animaciones y escenas fuera de pantalla y mide el rendimiento en equipos representativos.
- Prioriza Android e iOS y conserva Expo Go durante la etapa inicial. Verifica el SDK y las plataformas antes de proponer dependencias. Reutiliza las existentes y respeta la configuración del repositorio.
- Trata el 3D como un recurso con coste de descarga, memoria, GPU y batería. Ajusta la geometría y las texturas, carga bajo demanda, pausa al salir de la vista y libera recursos al desmontar. Prevé un estado de carga, error y una vista alternativa. Verifica la compatibilidad del renderizador y la licencia de cada modelo.
- Usa APIs de React Native para la interfaz nativa. Antes de portar React web, revisa componentes, estilos, eventos, animaciones y dependencias del navegador. Mantén las variantes web en archivos específicos cuando corresponda.

## Origen y uso local

Codex descubre las skills bajo `.agents/skills` y usa sus nombres y descripciones para seleccionar las pertinentes. También se pueden invocar explícitamente con `$expo-router`, `$mobile-design` y `$expo-animation`. [Documentación de Codex](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills).

| Skill | Procedencia y licencia |
| --- | --- |
| expo-router | [Expo, revisión 1223b9b](https://github.com/expo/skills/tree/1223b9b2e3e2081f6728369472601990515d9c58/plugins/expo/skills/expo-router). MIT de 650 Industries, Inc. (Expo). La carpeta incluye la licencia del plugin original. |
| mobile-design | Personalizada para este repositorio, en español, con referencias oficiales de React Native, Expo, Apple y Android. |
| expo-animation | [Expo, revisión 1223b9b](https://github.com/expo/skills/tree/1223b9b2e3e2081f6728369472601990515d9c58/plugins/expo/skills/expo-animation). MIT de Emil Kowalski según el archivo LICENSE de la skill. |

Las skills externas conservan sus nombres, idioma y archivos auxiliares. Contrasta los ejemplos de animación con el SDK instalado y la documentación de [Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/) y [Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/) de Software Mansion.
