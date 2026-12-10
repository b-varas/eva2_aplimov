# Configuración de emuladores — Unidad 3

Este documento respalda el indicador **“Configura emuladores para probar aplicaciones móviles
en diferentes plataformas y versiones de sistemas operativos, asegurando la cobertura de
múltiples escenarios de uso”**.

## 1. Instalación del entorno Android

1. Instalar **Android Studio** y el **Android SDK** (API 30, 33, 35 y 36).
2. Instalar el emulador y las imágenes de sistema (`x86_64` / `arm64-v8a`).
3. Verificar desde terminal:

```bash
adb devices
emulator -list-avds
```

4. Agregar el SDK al perfil (`~/.bashrc` o `~/.zshrc`):

```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
```

## 2. Creación de AVD (varias versiones)

Desde Android Studio → *Device Manager* → *Create device*, o por consola:

```bash
# Android 11 (API 30) — gama baja
avdmanager create avd -n eva_api30 -k "system-images;android-30;google_apis;x86_64" -d pixel_3a

# Android 13 (API 33) — gama media
avdmanager create avd -n eva_api33 -k "system-images;android-33;google_apis;x86_64" -d pixel_6

# Android 15 (API 35) — gama alta
avdmanager create avd -n eva_api35 -k "system-images;android-35;google_apis;x86_64" -d pixel_7
```

Encender un emulador concreto:

```bash
emulator -avd eva_api33
```

## 3. Preparar el proyecto Ionic

```bash
npm run build
npx cap add android          # solo la primera vez
npx cap sync android
npx cap run android          # compila e instala en el emulador encendido
```

También se puede abrir el proyecto nativo:

```bash
npx cap open android
```

## 4. Matriz de escenarios cubiertos

| Escenario | API 30 | API 33 | API 35 |
| --- | --- | --- | --- |
| Instalación e inicio | ✔ | ✔ | ✔ |
| Registro/login local y Firebase | ✔ | ✔ | ✔ |
| Permisos de cámara | ✔ | ✔ | ✔ |
| Permisos de ubicación | ✔ | ✔ | ✔ |
| Crear/editar/eliminar tarea | ✔ | ✔ | ✔ |
| Persistencia offline (modo avión) | ✔ | ✔ | ✔ |
| Importar y sincronizar API | ✔ | ✔ | ✔ |
| Rotación de pantalla | ✔ | ✔ | ✔ |
| Fuente grande / pantalla pequeña | ✔ | ✔ | ✔ |

> **Nota iOS:** el entorno de desarrollo utilizado es Linux, por lo que el emulador iOS
> (Xcode) no está disponible. El proyecto es compatible con iOS vía Capacitor; los pasos
> equivalentes se documentan a continuación para quien disponga de macOS.

## 5. Equivalentes en iOS (macOS)

```bash
npx cap add ios
npx cap sync ios
npx cap open ios       # seleccionar simulador iPhone 15 / iPhone SE
```

Escenarios equivalentes: permisos de cámara (`NSCameraUsageDescription`), permisos de
ubicación (`NSLocationWhenInUseUsageDescription`) y pruebas en iOS 16/17/18.
