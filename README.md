# To-Do List (Mis Tareas) con Ionic y Angular

Aplicación móvil híbrida desarrollada para la **Evaluación Sumativa de la Unidad 2** (Instituto Profesional San Sebastián), que extiende el proyecto básico de la Unidad 1 con captura de fotografías, geolocalización GPS, persistencia offline, perfiles multiusuario y sincronización con APIs externas.

## Tecnologías

| Tecnología | Uso |
|---|---|
| [Ionic](https://ionicframework.com/) 9 (`@ionic/angular` 9.0.0) | Componentes de interfaz móvil |
| [Angular](https://angular.dev/) 22.2.3 (componentes standalone y Signals) | Framework de frontend y gestión reactiva de estado |
| [Capacitor](https://capacitorjs.com) (`@capacitor/camera`, `geolocation`, `preferences`) | Acceso a cámara, GPS y almacenamiento local |
| Vitest (`npm run test:unit`) | Pruebas unitarias automatizadas de periféricos |
| Node.js, npm, Ionic CLI, HTML/SCSS, TypeScript, Git/GitHub | Entorno de ejecución, construcción y control de versiones |

## Funcionalidades Principales

- **Gestión completa de tareas:** Permite agregar, editar y eliminar tareas con validación de título y limpieza automática de formularios.
- **Captura de fotos (`@capacitor/camera`) y GPS (`@capacitor/geolocation`):** Adjunta imágenes con vista previa y coordenadas geográficas automáticas a cada tarea.
- **Persistencia offline y Multi-usuario (`@capacitor/preferences`):** Almacena las tareas en formato JSON por perfil de usuario (`tasks_<usuario>`) sin requerir conexión continua.
- **Sincronización con API externa:** Importa tareas remotas (evitando duplicados mediante `remoteId`) y sincroniza registros locales pendientes.

## Instalación y Ejecución

```bash
# 1. Clonar el repositorio e instalar dependencias
git clone https://github.com/b-varas/eva1_aplimov.git
cd eva1_aplimov && npm install

# 2. Sincronizar plugins nativos y levantar servidor
npx cap sync
ionic serve
```
*Las pruebas unitarias automatizadas pueden ejecutarse mediante `npm run test:unit`.*

## Estructura y Arquitectura del Proyecto

El proyecto se estructura bajo Angular standalone, organizando la lógica en servicios especializados (`TaskService`, `PhotoService`, `LocationService`, `ApiService`) y modelos tipados (`Task`), cuyos detalles completos de implementación y configuración de Vitest se encuentran en el código fuente del repositorio.

## Autor

**[Brayan Varas Beltran]**  
Asignatura: [Desarrollo de Aplicaciones Moviles]  
Profesor: [Vicente Zapata]  
Instituto Profesional San Sebastián
