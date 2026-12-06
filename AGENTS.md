# Aventuras sobre ruedas Mobile

Experiencia móvil infantil de exploración y personalización de vehículos, independiente de la versión web. Usa Expo, React Native, Expo Router y TypeScript estricto. Prioriza Android, iOS, rendimiento y compatibilidad con Expo Go.

## Skills

Antes de implementar una funcionalidad autorizada, lee [SKILLS.md](SKILLS.md) y las guías pertinentes.

| Skill | Cuándo usarla |
| --- | --- |
| [expo-router](.agents/skills/expo-router/SKILL.md) | Rutas, navegación, layouts, pestañas, modales y parámetros. |
| [mobile-design](.agents/skills/mobile-design/SKILL.md) | Diseño infantil, controles táctiles, accesibilidad y adaptación a pantallas. |
| [expo-animation](.agents/skills/expo-animation/SKILL.md) | Gestos, transiciones, microinteracciones y rendimiento del movimiento. |

En un flujo de personalización, define primero la interacción con mobile-design, consulta expo-router si cambia la navegación y aplica expo-animation para los gestos y las transiciones. Lee las referencias que correspondan al caso. Las versiones y el alcance del proyecto prevalecen sobre los ejemplos externos. Comprueba que la dependencia ya exista antes de usarla. Instalar paquetes, publicar o enviar datos a terceros requiere autorización acorde a la tarea.

La configuración de skills por sí sola no autoriza implementar pantallas ni funcionalidades.

## Versiones de Expo

Antes de escribir código que use APIs de Expo, EAS o React Native, lee la versión mayor de expo en package.json y verifica la versión resuelta en package-lock.json. Abre la referencia en `https://docs.expo.dev/versions/v<major>.0.0/` con esa versión. Para las demás guías, usa el [índice de Expo](https://docs.expo.dev/llms.txt) y sigue el enlace a la página específica. Comprueba la compatibilidad de cada ejemplo con las versiones instaladas.

## Comandos

Usa npx con el lockfile npm actual y bunx si el proyecto adopta bun.lock. Usa `npx expo install <paquete>` para dependencias autorizadas y `npx expo install --fix` para correcciones autorizadas. Usa `npx expo start` para iniciar y `npx expo-doctor` para diagnosticar. Ejecuta `npx expo lint` y `npx tsc --noEmit` antes de cerrar una tarea y comunica los bloqueos.

## Navegación y configuración nativa

- Usa Expo Router para toda la navegación. Mantén las rutas en src/app/ y los navegadores en archivos _layout.tsx. Coloca componentes, hooks y utilidades fuera de src/app/. Importa Link, router y useLocalSearchParams desde expo-router. [Documentación de Expo Router](https://docs.expo.dev/router/introduction.md).
- Con Continuous Native Generation, conserva ios/ y android/ como directorios generados y configura el comportamiento nativo en app.json mediante config plugins. Expo Go solo admite los módulos nativos incluidos en su binario. Cuando se requiera un módulo nativo adicional, documenta el impacto y usa un development build si se autoriza el cambio.
- Para builds, firma, envíos y actualizaciones OTA autorizados, usa EAS CLI con `npx eas-cli@latest` o `bunx eas-cli`. Los development builds se pueden generar con el perfil development de EAS o con Expo CLI si se dispone del entorno nativo local. [Documentación de EAS](https://docs.expo.dev/eas/index.md).
