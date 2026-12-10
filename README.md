# 🏎️ Aventuras sobre ruedas | Mobile v1.1.0

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)
![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)

## 📖 Descripción

**Aventuras sobre ruedas** es una aplicación móvil interactiva que combina la personalización de vehículos, la visualización de modelos tridimensionales y un videojuego de conducción en una misma experiencia.

El proyecto nace como una adaptación móvil de la experiencia web Aventuras sobre ruedas, aprovechando las capacidades de los dispositivos móviles para ofrecer una interacción más inmersiva mediante controles táctiles, gráficos 3D, animaciones, sonido y vibración.

## ✨ Funcionalidades

- **Garaje multivehículo:** colección y equipamiento de tres vehículos con modelos 3D.
- **Taller de personalización:** colores de carrocería, acabados de pintura y colores de rines, guardados individualmente por vehículo.
- **Tienda:** adquisición de vehículos y artículos de personalización con las monedas obtenidas en las aventuras.
- **Aventura infinita:** recorrido 3D con obstáculos, monedas y dificultad progresiva.
- **Modo Historia:** campaña de seis capítulos con escenarios, objetivos y progreso persistente.
- **Controles táctiles:** desplazamiento entre carriles mediante gestos horizontales.
- **Economía y progreso local:** saldo, artículos adquiridos, configuraciones de vehículos, progreso de Historia y récord global guardados en el dispositivo.
- **Funcionamiento offline:** ejecución de la aplicación instalada en Android sin depender de una conexión a internet.

## 🛠️ Tecnologías utilizadas

| Tecnología | Propósito |
| --- | --- |
| React Native | Desarrollo de interfaces y funcionalidades móviles. |
| Expo | Entorno de desarrollo y acceso a capacidades nativas. |
| TypeScript | Tipado estático y mantenimiento del código. |
| Expo Router | Navegación entre las pantallas de la aplicación. |
| Three.js | Creación y renderizado de entornos tridimensionales. |
| React Three Fiber | Integración declarativa de escenas 3D con React. |
| Expo GL | Renderizado gráfico mediante un contexto OpenGL. |
| React Native Reanimated | Animaciones fluidas y transiciones. |
| React Native Gesture Handler | Gestión de gestos y controles táctiles. |
| Expo Audio | Reproducción de efectos de sonido. |
| AsyncStorage | Persistencia local de la economía, vehículos, configuraciones, progreso y récord. |
| EAS Build | Compilación y distribución de la aplicación Android. |

## 📂 Estructura del proyecto

- **`src/app/`** — Pantallas, rutas y configuración de navegación.
- **`src/features/`** — Funcionalidades principales del garaje, taller y videojuego.
- **`src/scenes/`** — Configuración y recursos relacionados con las escenas 3D.
- **`src/vehicles/`** — Apariencia y personalización de los vehículos.
- **`assets/`** — Modelos GLB, imágenes, sonidos y recursos gráficos.
- **`plugins/`** — Plugins personalizados de configuración nativa.
- **`.agents/`** — Skills utilizadas durante el desarrollo asistido por inteligencia artificial.

## 🚀 Clonar y ejecutar el proyecto

### Requisitos

- Node.js
- npm
- Expo Go para realizar pruebas durante el desarrollo.

### Clonar el repositorio

```bash
git clone https://github.com/Juan17-santa/Aventura-sobre-ruedas-Mobile.git

cd aventura-sobre-ruedas-mobile
```

### Instalar dependencias

```bash
npm install
```

### Iniciar el proyecto

```bash
npx expo start --go
```

Escanea el código QR generado desde Expo Go para ejecutar la aplicación en un dispositivo compatible.

## 📱 Compilación para Android

Para generar un archivo APK instalable mediante EAS Build, primero asegúrate de tener una cuenta en [Expo](https://expo.dev/), haber iniciado sesión y tener el proyecto vinculado a EAS. Luego, ejecuta el siguiente comando:

```bash
npx eas-cli@latest build --platform android --profile preview
```

La aplicación compilada puede instalarse directamente en un dispositivo Android, sin necesidad de utilizar Expo Go ni mantener activo el servidor de desarrollo.