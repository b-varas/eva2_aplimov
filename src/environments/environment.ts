// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

/**
 * Configuración de Firebase Authentication / Firestore.
 *
 * 1. Crea un proyecto en https://console.firebase.google.com/
 * 2. Habilita "Authentication > Correo electrónico/contraseña".
 * 3. Crea una app web y copia aquí los valores de "Configuración del proyecto".
 *
 * Si `apiKey` está vacío la aplicación funciona en "modo local" (sin Firebase),
 * lo que permite probar la app, las pruebas unitarias y Playwright sin credenciales.
 */
const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const environment = {
  production: false,
  firebase: firebaseConfig,
  /** API externa usada para importar/sincronizar tareas (Unidad 2). */
  apiUrl: 'https://jsonplaceholder.typicode.com',
  /** Intervalo de sincronización automática de tareas pendientes. */
  autoSyncIntervalMs: 30_000,
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
