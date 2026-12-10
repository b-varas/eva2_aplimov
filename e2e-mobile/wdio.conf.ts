/**
 * Configuración de Appium + WebdriverIO para ejecutar la app Ionic sobre un
 * emulador Android real (indicador de pruebas automatizadas de la Unidad 3).
 *
 * Requisitos previos:
 *   1. Android Studio con un AVD creado y encendido.
 *   2. `npx cap add android` y `npm run build:android` (genera el APK).
 *   3. `npx appium driver install uiautomator2`.
 *   4. `npm run appium:start` en una terminal.
 *   5. `npm run test:appium` en otra terminal.
 */
export const config = {
  runner: 'local',
  hostname: process.env.APPIUM_HOST ?? '127.0.0.1',
  port: Number(process.env.APPIUM_PORT ?? 4723),
  path: '/',
  specs: ['./e2e-mobile/**/*.e2e.ts'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:deviceName': process.env.ANDROID_DEVICE ?? 'emulator-5554',
      'appium:platformVersion': process.env.ANDROID_VERSION ?? '14',
      'appium:automationName': 'UiAutomator2',
      'appium:app': process.env.ANDROID_APP ?? './android/app/build/outputs/apk/debug/app-debug.apk',
      'appium:appPackage': 'io.ionic.starter',
      'appium:appActivity': 'io.ionic.starter.MainActivity',
      'appium:autoGrantPermissions': true,
      'appium:autoWebview': true,
      'appium:noReset': false,
    },
  ],
  logLevel: 'info',
  bail: 0,
  waitforTimeout: 30_000,
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 2,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 180_000,
  },
};
