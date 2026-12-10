import { DecimalPipe } from '@angular/common';
import type { OnDestroy, OnInit } from '@angular/core';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { camera, cloudUpload, create, logOut, trash } from 'ionicons/icons';

import { environment } from '../../environments/environment';
import type { Task } from '../models/task.model';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';
import { LocationService } from '../services/location.service';
import { LoggerService } from '../services/logger.service';
import { PhotoService } from '../services/photo.service';
import { TaskService } from '../services/task.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    DecimalPipe,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    IonTextarea,
    IonButton,
    IonButtons,
    IonIcon,
    IonNote,
  ],
})
export class HomePage implements OnInit, OnDestroy {
  private readonly taskService = inject(TaskService);
  private readonly photoService = inject(PhotoService);
  private readonly locationService = inject(LocationService);
  private readonly apiService = inject(ApiService);
  private readonly logger = inject(LoggerService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly tareas = this.taskService.tasks;
  readonly usuario = computed(() => this.auth.user()?.email ?? '');
  readonly proveedor = computed(() =>
    this.auth.user()?.provider === 'firebase' ? 'Firebase' : 'Almacenamiento local',
  );

  titulo = '';
  descripcion = '';
  editandoId: string | null = null;
  foto = signal<string | null>(null);
  cargando = false;
  mensaje: string | null = null;

  private autoSyncTimer?: ReturnType<typeof setInterval>;

  constructor() {
    addIcons({ camera, trash, create, cloudUpload, logOut });
    this.startAutoSync();
  }

  async ngOnInit(): Promise<void> {
    await this.auth.init();
    const user = this.auth.user();
    if (user && this.taskService.currentUser() !== user.uid) {
      await this.taskService.login(user.uid);
    }
  }

  ngOnDestroy(): void {
    if (this.autoSyncTimer) {
      clearInterval(this.autoSyncTimer);
    }
  }

  async cerrarSesion(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  async tomarFoto(): Promise<void> {
    const nuevaFoto = await this.photoService.takePhoto();
    if (nuevaFoto) {
      this.foto.set(nuevaFoto);
    }
  }

  async guardar(): Promise<void> {
    if (!this.titulo.trim()) {
      return;
    }
    const fotoActual = this.foto();

    if (this.editandoId !== null) {
      await this.taskService.update(this.editandoId, {
        title: this.titulo,
        description: this.descripcion,
        ...(fotoActual ? { photo: fotoActual } : {}),
      });
      this.editandoId = null;
    } else {
      const coords = await this.locationService.getCurrentLocation();
      await this.taskService.add({
        title: this.titulo,
        description: this.descripcion,
        photo: fotoActual ?? undefined,
        lat: coords?.lat,
        lng: coords?.lng,
      });
    }
    this.logger.info('Tarea guardada', { titulo: this.titulo });
    this.limpiar();
  }

  async importar(): Promise<void> {
    this.cargando = true;
    this.mensaje = null;
    try {
      const remotas = await this.apiService.fetchTodos(10);
      const n = await this.taskService.importMany(
        remotas.map((r) => ({
          title: r.title,
          description: 'Importada desde API externa',
          completed: r.completed,
          remoteId: r.id,
        })),
      );
      this.mensaje = n > 0 ? `Se importaron ${n} tareas.` : 'No hay tareas nuevas para importar.';
    } catch (error) {
      this.logger.error('Error al importar tareas desde la API externa', error);
      this.mensaje = 'No se pudo conectar con la API. Revisa tu conexión e inténtalo de nuevo.';
    } finally {
      this.cargando = false;
    }
  }

  async sincronizar(): Promise<void> {
    this.cargando = true;
    this.mensaje = null;
    try {
      const n = await this.taskService.syncPendingTasks();
      this.mensaje =
        n > 0 ? `Se sincronizaron ${n} tareas con el servidor.` : 'Todas las tareas ya están sincronizadas.';
    } catch (error) {
      this.logger.error('Error al sincronizar tareas con la API', error);
      this.mensaje = 'Error al sincronizar con la API.';
    } finally {
      this.cargando = false;
    }
  }

  editar(t: Task): void {
    this.editandoId = t.id;
    this.titulo = t.title;
    this.descripcion = t.description;
    this.foto.set(t.photo ?? null);
  }

  async eliminar(id: string): Promise<void> {
    await this.taskService.remove(id);
    if (this.editandoId === id) {
      this.editandoId = null;
      this.limpiar();
    }
  }

  private limpiar(): void {
    this.titulo = '';
    this.descripcion = '';
    this.foto.set(null);
  }

  /** Sincronización automática cada 30 s: acerca la app a "tiempo real". */
  private startAutoSync(): void {
    this.autoSyncTimer = setInterval(() => {
      if (navigator.onLine && this.taskService.currentUser()) {
        this.taskService
          .syncPendingTasks()
          .catch((error) => this.logger.warn('Sincronización automática fallida', error));
      }
    }, environment.autoSyncIntervalMs);
  }
}
