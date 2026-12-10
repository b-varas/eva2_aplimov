# Seguridad y protección de datos — Unidad 3

Este documento respalda los requisitos de **autenticación robusta, cifrado de datos y
auditorías de seguridad**.

## 1. Autenticación

- **Firebase Authentication** (correo/contraseña) cuando el proyecto está configurado.
- **Modo local de respaldo** cuando no hay credenciales: contraseñas con **SHA-256 + sal**
  (nunca en texto plano) y sesión persistida por separado.
- **Guards de ruta** (`authGuard` / `publicGuard`) impiden acceder a `/home` sin sesión y
  volver al login con sesión activa.
- Las tareas se aíslan por usuario: `tasks_<uid>` y `users/<uid>/tasks` en Firestore.

## 2. Protección de datos

| Dato | Protección |
| --- | --- |
| Tareas locales | Cifrado **AES-GCM 256** (IV aleatorio por escritura) |
| Contraseñas del modo local | Hash **SHA-256 con sal** por usuario |
| Token / sesión Firebase | Gestionado por el SDK oficial de Firebase |
| Imágenes | Se adjuntan a la tarea y se cifran junto con ella en el dispositivo |
| Datos remotos | Firestore con reglas por `uid` y HTTPS |

> Limitación documentada: en esta entrega la clave AES del dispositivo se guarda en
> `Preferences` separada de los datos. Para producción se recomienda el **keystore/secure
> storage** del sistema operativo (plugin de secure storage de Capacitor).

### Migración desde la Unidad 2

Al iniciar, `TaskService` intenta descifrar el almacenamiento. Si encuentra JSON plano de la
Unidad 2, lo carga y lo vuelve a guardar cifrado, sin perder las tareas existentes.

### Reglas de Firestore

El archivo [`firestore.rules`](../firestore.rules) restringe el acceso para que cada usuario
autenticado solo pueda leer y escribir `users/{uid}/tasks`. Se despliegan con:

```bash
firebase deploy --only firestore:rules
```

## 3. Auditoría de seguridad

```bash
npm run security:audit     # npm audit sobre dependencias de producción
npm audit                  # informe completo (incluye devDependencies)
```

Checklist aplicada:

- [x] Contraseñas nunca en texto plano.
- [x] Cifrado de datos sensibles en reposo.
- [x] Rutas privadas protegidas por guard.
- [x] Validación de correo y longitud de contraseña.
- [x] Errores de autenticación sin filtrar detalles internos.
- [x] Dependencias de producción auditadas.
- [x] Uso de HTTPS para APIs externas y Firestore.

## 4. Pruebas de penetración básicas (manuales)

| Prueba | Resultado esperado |
| --- | --- |
| Acceder a `/home` sin sesión | Redirección a `/login` |
| Reutilizar correo en registro | Mensaje “ya está registrado” |
| Contraseña menor a 6 caracteres | Bloqueo con mensaje |
| Inspeccionar `localStorage`/Preferences | Sin tareas ni contraseñas legibles |
| Modificar el `uid` en el almacenamiento | Sesión inválida, sin acceso a datos de otro usuario |
| Ejecutar `http://` en lugar de `https://` | La app no envía datos (URLs configuradas en HTTPS) |

## 5. Recomendaciones futuras

- Migrar la clave AES al almacenamiento seguro nativo.
- Agregar verificación de correo y recuperación de contraseña.
- Activar App Check de Firebase para proteger Firestore.
- Añadir reglas de Firestore explícitas y pruebas con el emulador de Firebase.
