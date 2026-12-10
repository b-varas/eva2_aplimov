# Mis Tareas — Ionic + Angular

Aplicación móvil híbrida del Instituto Profesional San Sebastián, desarrollada para la
**Evaluación Sumativa de la Unidad 3** de *Desarrollo de Aplicaciones Móviles*.

El proyecto **mantiene la continuidad de las Unidades 1 y 2** (CRUD de tareas, cámara, GPS,
persistencia offline, multiusuario y API externa) y agrega las capacidades exigidas por la
Unidad 3: **autenticación con Firebase, cifrado de datos, sincronización en tiempo real,
pruebas automatizadas sobre emuladores y depuración guiada por evidencia**.

## Continuidad con evaluaciones anteriores

| Unidad | Funcionalidad | Estado en la U3 |
| --- | --- | --- |
| U1 | CRUD de tareas con Ionic/Angular | Se conserva |
| U2 | Cámara (`@capacitor/camera`) y GPS (`@capacitor/geolocation`) | Se conserva y se prueba |
| U2 | Persistencia offline (`@capacitor/preferences`) multiusuario | Se conserva, ahora **cifrada** |
| U2 | Importación/sincronización con API externa | Se conserva y se corrige |
| U3 | Autenticación Firebase Authentication | **Nuevo** |
| U3 | Cifrado AES-GCM de datos locales | **Nuevo** |
| U3 | Sincronización en tiempo real con Firestore | **Nuevo** |
| U3 | Logger central + manejo global de errores | **Nuevo** |
| U3 | Pruebas Vitest, Playwright y Appium | **Nuevo/ampliado** |
| U3 | Auditoría de seguridad | **Nuevo** |

## Tecnologías

| Tecnología | Uso |
| --- | --- |
| Ionic 9 + Angular 22 (standalone, Signals) | Interfaz y estado reactivo |
| Capacitor 8 | Cámara, GPS, Preferences y acceso nativo |
| Firebase 13 (Authentication + Firestore) | Autenticación y sincronización en tiempo real |
| Web Crypto API (AES-GCM / SHA-256) | Cifrado de datos y hash de contraseñas |
| Vitest | Pruebas unitarias |
| Playwright | Pruebas E2E web (emulación de dispositivo) |
| Appium + WebdriverIO | Pruebas E2E sobre emulador Android |
| Node.js, TypeScript, SCSS | Entorno de desarrollo |

## Requisitos

- Node.js 20+ y npm
- Ionic CLI (`npm i -g @ionic/cli`) — opcional
- Android Studio + Android SDK para emuladores
- Un proyecto de Firebase (para el modo real)

## Instalación

```bash
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200`.

### Configurar Firebase

1. Crea un proyecto en <https://console.firebase.google.com/>.
2. Habilita **Authentication → Correo electrónico/contraseña**.
3. Crea una app web y copia las credenciales en `src/environments/environment.ts`
   (y en `environment.prod.ts` para producción).
4. Crea una base **Firestore** y publica las reglas incluidas:
   `firebase deploy --only firestore:rules`.

Si no configuras Firebase, la app funciona en **modo local de respaldo** (útil para pruebas y
para revisar el proyecto sin credenciales): las contraseñas se guardan con hash SHA-256 + sal y
las tareas cifradas con AES-GCM.

## Scripts

```bash
npm start              # servidor de desarrollo
npm run build          # build de producción
npm run test:unit      # pruebas unitarias (Vitest)
npm run test:e2e       # pruebas E2E web (Playwright)
npm run test:appium    # pruebas E2E en emulador (Appium)
npm run appium:start   # inicia el servidor Appium
npm run security:audit # auditoría de dependencias de producción
npm run build:android  # build web + sincronización con Android
```

## Pruebas automatizadas

- **Vitest:** cifrado, autenticación local, tareas, logging y periféricos (cámara/GPS).
- **Playwright:** redirección por sesión, validaciones y flujo registro → tarea → logout.
- **Appium:** mismo flujo sobre un emulador Android real (WebView de Ionic).

Guía completa en [`docs/pruebas.md`](docs/pruebas.md).

## Emuladores

Configuración de AVD, versiones de Android y matriz de escenarios en
[`docs/emuladores.md`](docs/emuladores.md).

## Depuración y seguridad

- [`docs/depuracion.md`](docs/depuracion.md)
- [`docs/seguridad.md`](docs/seguridad.md)

## Estructura principal

```
src/app/
├── guards/auth.guard.ts          # protección de rutas
├── home/                         # pantalla principal de tareas
├── models/task.model.ts          # modelo de tarea
├── pages/login/                  # login / registro
├── services/
│   ├── auth.service.ts           # Firebase Auth + modo local
│   ├── cloud-sync.service.ts     # Firestore en tiempo real
│   ├── crypto.service.ts         # AES-GCM / SHA-256
│   ├── logger.service.ts         # registro centralizado
│   ├── task.service.ts           # tareas, cifrado y sincronización
│   ├── photo.service.ts          # cámara
│   ├── location.service.ts       # GPS
│   └── api.service.ts            # API externa
└── ...
e2e/                              # Playwright
e2e-mobile/                       # Appium + WebdriverIO
docs/                             # guías e informe
```

## Entregables

| Archivo | Contenido |
| --- | --- |
| `EVU3_VARAS_BRAYAN.pdf` | Informe de la Unidad 3 (6 páginas, Arial 12, 1,15, justificado y numerado). |
| `EVU3_VARAS_BRAYAN.rar` | Código fuente completo del proyecto (sin `node_modules`). |
| `docs/informe-u3/informe.html` | Fuente editable del informe. |
| `docs/EVU3_VARAS_BRAYAN.pdf` | Copia del informe dentro de `docs/`. |

Para regenerar el informe y las capturas:

```bash
npm start                     # terminal 1
node scripts/capture.mjs      # capturas reales de la app
node scripts/build-report.mjs # PDF A4 con numeración
```

## Autor

**Brayan Varas Beltrán**
Asignatura: Desarrollo de Aplicaciones Móviles
Profesor: Vicente Zapata
Instituto Profesional San Sebastián
