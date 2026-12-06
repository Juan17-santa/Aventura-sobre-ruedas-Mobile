---
name: mobile-design
description: Diseña o revisa interfaces táctiles infantiles de Aventuras sobre ruedas Mobile, incluida la accesibilidad, el diseño adaptable y los controles de personalización de vehículos.
---

# Diseño móvil infantil

## Objetivo

Crear interacciones claras y expresivas que permitan explorar y personalizar vehículos con autonomía.

## Cuándo usarla

Úsala para diseñar o revisar pantallas, controles táctiles, jerarquía visual, accesibilidad o distribución adaptable. Carga también expo-router si cambia el recorrido entre pantallas y expo-animation si el diseño incluye gestos o movimiento.

## Instrucciones y buenas prácticas

1. Define la acción principal y cómo se confirma. En un selector de color, muestra el color, su nombre y un indicador visible de selección. Ofrece una forma clara de deshacer cambios cuando corresponda.
2. Coloca los controles frecuentes al alcance del pulgar y separados entre sí. Usa como referencia 44 × 44 pt en iOS y 48 × 48 dp en Android. Ajusta las áreas táctiles sin solaparlas.
3. Describe los controles con rol, nombre y estado accesibles. Respeta el texto ampliado, el lector de pantalla, el contraste y la preferencia de movimiento reducido. Ofrece un control alternativo cuando un gesto sea el único camino para completar una acción.
4. Aprovecha la identidad de vehículos mediante ilustración, formas y colores que ayuden a reconocer cada acción. Mantén textos breves y evita destellos o estímulos persistentes.
5. Considera áreas seguras, pantallas pequeñas, textos largos y cambios en el tamaño de fuente. Mantén disponibles las acciones principales al desplazarse o ampliar el texto.

## Restricciones

Trabaja con componentes nativos compatibles con las versiones del repositorio y con Expo Go. Evita depender del cursor, eventos del DOM, estilos web o una escena 3D para realizar acciones esenciales. Para un visor 3D autorizado, diseña una vista previa estática y controles comprensibles mientras carga o si falla.

## Revisión

Verifica que se pueda elegir y revertir un cambio con el pulgar y con lector de pantalla, que el texto ampliado no oculte controles y que el estado seleccionado se distinga sin depender del color. Comprueba pantallas pequeñas y grandes, Android e iOS cuando estén disponibles. Identifica las comprobaciones que queden pendientes.

## Referencias oficiales

- [Accesibilidad en React Native](https://reactnative.dev/docs/accessibility)
- [Áreas seguras en Expo](https://docs.expo.dev/develop/user-interface/safe-areas/)
- [Apple Human Interface Guidelines sobre accesibilidad](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Accesibilidad en Android](https://developer.android.com/guide/topics/ui/accessibility/apps)
