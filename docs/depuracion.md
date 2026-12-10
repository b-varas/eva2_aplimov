# Depuración y estabilidad — Unidad 3

Este documento respalda el indicador **“Implementa técnicas de depuración, utilizando
emuladores para identificar y resolver errores en aplicaciones móviles, mejorando la
estabilidad y rendimiento”**.

## 1. Herramientas utilizadas

| Herramienta | Uso |
| --- | --- |
| Chrome DevTools (`chrome://inspect`) | Inspección del WebView de Ionic en el emulador Android |
| `adb logcat` | Logs nativos del dispositivo (Capacitor, permisos, crashes) |
| Breakpoints de DevTools | Análisis paso a paso de servicios y componentes |
| `LoggerService` | Registro centralizado con nivel y marca de tiempo |
| `GlobalErrorHandler` | Captura de errores no controlados sin tumbar la app |
| Playwright trace | Reproducción de flujos E2E fallidos |

## 2. Errores identificados y corregidos

### 2.1 URL de sincronización incorrecta
- **Síntoma:** al presionar “Sincronizar” la app mostraba error de red.
- **Causa:** `TaskService` apuntaba a `https://typicode.com` (dominio inexistente) en lugar
  de `https://jsonplaceholder.typicode.com`.
- **Solución:** la URL se centralizó en `environment.apiUrl` y se validó el endpoint `/todos`.

### 2.2 Pérdida de tareas al fallar una sincronización
- **Síntoma:** si una tarea fallaba, todas se marcaban como sincronizadas.
- **Causa:** el método original marcaba todas las tareas como `synced: true` sin importar el
  resultado individual.
- **Solución:** se sincroniza tarea por tarea y solo se marcan las que respondieron
  correctamente; los fallos quedan registrados en el logger.

### 2.3 Datos sensibles en texto plano
- **Síntoma:** las tareas y contraseñas locales se guardaban legibles en `Preferences`.
- **Solución:** cifrado AES-GCM de las tareas y hash SHA-256 con sal para contraseñas.
  Los datos de la Unidad 2 se migran automáticamente al nuevo formato cifrado.

### 2.4 Errores no controlados
- **Síntoma:** un fallo en una promesa dejaba la pantalla sin respuesta.
- **Solución:** `GlobalErrorHandler` + `LoggerService` registran el error y permiten
  diagnosticarlo desde DevTools o `adb logcat`.

## 3. Procedimiento de depuración en emulador

```bash
# 1. Encender emulador y ver dispositivos
emulator -avd eva_api33
adb devices

# 2. Ver logs nativos en tiempo real
adb logcat | grep -i "Capacitor\|chromium\|eva"

# 3. Inspeccionar el WebView
#    Abrir Chrome en el PC y visitar chrome://inspect
```

Rendimiento:

- Uso de **Signals** para evitar ciclos de detección innecesarios.
- Carga diferida de las páginas (`loadComponent`).
- Sincronización automática cada 30 s solo si hay conexión (`navigator.onLine`).
- Imágenes de vista previa acotadas y adjuntas solo cuando el usuario las selecciona.

## 4. Evidencia sugerida para el informe

1. Captura de `chrome://inspect` con el WebView de la app.
2. Captura de `adb logcat` mostrando eventos `[eva][INFO]` / `[eva][ERROR]`.
3. Comparación antes/después del error de sincronización.
4. Ejecución de `npm run test:unit` y `npm run test:e2e` en verde.
