# Pruebas automatizadas — Unidad 3

Este documento respalda el indicador **“Realiza pruebas automatizadas en emuladores para
asegurar la calidad continua de las aplicaciones móviles durante el desarrollo”**.

## 1. Pirámide de pruebas del proyecto

| Nivel | Herramienta | Alcance |
| --- | --- | --- |
| Unitarias | Vitest | Cifrado, autenticación, tareas, logging, cámara y GPS |
| Integración / E2E web | Playwright | Rutas protegidas, validaciones, CRUD y sesión |
| E2E móvil | Appium + WebdriverIO | Mismo flujo sobre emulador Android (WebView) |

## 2. Pruebas unitarias (Vitest)

```bash
npm run test:unit
```

Cobertura funcional:

- `crypto.service.spec.ts`: cifra/descifra, IV aleatorio y hash con sal.
- `auth.service.spec.ts`: registro, login correcto/incorrecto, duplicados y logout.
- `task.service.spec.ts`: almacenamiento cifrado, importación sin duplicados,
  sincronización selectiva y eliminación.
- `logger.service.spec.ts`: niveles, historial y exportación.
- `perifericos.spec.ts`: captura de cámara y obtención de GPS con mocks de Capacitor.

Resultado esperado: **20 pruebas en verde**.

## 3. Pruebas E2E web (Playwright)

```bash
npm run test:e2e
```

Casos:

1. Redirección al login cuando no hay sesión.
2. Validación de contraseña mínima.
3. Registro → creación de tarea → cierre de sesión.

Playwright emula un **Pixel 7** (vista móvil) y genera trazas ante fallos.

## 4. Pruebas E2E móviles (Appium)

Requisitos:

```bash
npx appium driver install uiautomator2
npm run build:android
npm run appium:start      # terminal 1
npm run test:appium       # terminal 2 (con emulador encendido)
```

Configuración en `e2e-mobile/wdio.conf.ts`:

- `automationName: UiAutomator2`
- `autoWebview: true` (selectores CSS del WebView de Ionic)
- `autoGrantPermissions: true` (cámara y GPS)
- Dispositivo y versión configurables con `ANDROID_DEVICE` y `ANDROID_VERSION`.

Casos:

1. Registro de usuario en el emulador.
2. Creación de tarea y verificación en la lista.
3. Cierre de sesión y retorno al login.

## 5. Integración continua (opcional)

```bash
npm run test              # unitarias + E2E web
npm run test:appium       # E2E móvil en emulador
```

Se recomienda ejecutar `npm run test` en cada commit y `npm run test:appium` antes de la
entrega, sobre al menos dos versiones de Android (por ejemplo API 30 y API 35).
