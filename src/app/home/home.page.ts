import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem,
  IonLabel, IonInput, IonTextarea, IonButton, IonButtons, IonIcon,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { camera, trash, create, cloudUpload, person } from 'ionicons/icons';
import { TaskService } from '../services/task.service';
import { PhotoService } from '../services/photo.service';
import { LocationService } from '../services/location.service';
import { ApiService } from '../services/api.service';
import { Task } from '../models/task.model';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    DecimalPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonList, IonItem, IonLabel, IonInput, IonTextarea, IonButton,
    IonButtons, IonIcon,
  ],
})
export class HomePage implements OnInit {
  private taskService = inject(TaskService);
  private photoService = inject(PhotoService);
  private locationService = inject(LocationService);
  private apiService = inject(ApiService);

  tareas = this.taskService.tasks;
  usuario = 'usuario1';
  titulo = '';
  descripcion = '';
  editandoId: string | null = null;
  foto = signal<string | null>(null);
  cargando = false;
  mensaje: string | null = null;

  constructor() {
    addIcons({ camera, trash, create, cloudUpload, person });
  }

  async ngOnInit() {
    await this.taskService.login(this.usuario);
  }

  async cambiarUsuario() {
    if (!this.usuario.trim()) return;
    await this.taskService.login(this.usuario);
    this.mensaje = `Sesión iniciada como: ${this.usuario}`;
  }

  async tomarFoto() {
    const nuevaFoto = await this.photoService.takePhoto();
    if (nuevaFoto) {
      this.foto.set(nuevaFoto);
    }
  }

  async guardar() {
    if (!this.titulo.trim()) return;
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
    this.limpiar();
  }

  async importar() {
    this.cargando = true;
    this.mensaje = null;
    try {
      const remotas = await this.apiService.fetchTodos(10);
      const n = await this.taskService.importMany(
        remotas.map(r => ({
          title: r.title,
          description: 'Importada desde API externa',
          completed: r.completed,
          remoteId: r.id,
        }))
      );
      this.mensaje = n > 0
        ? `Se importaron ${n} tareas.`
        : 'No hay tareas nuevas para importar.';
    } catch (e) {
      console.error(e);
      this.mensaje = 'No se pudo conectar con la API. Revisa tu conexión e inténtalo de nuevo.';
    } finally {
      this.cargando = false;
    }
  }

  async sincronizar() {
    this.cargando = true;
    this.mensaje = null;
    try {
      const n = await this.taskService.syncPendingTasks();
      this.mensaje = n > 0
        ? `Se sincronizaron ${n} tareas con el servidor.`
        : 'Todas las tareas ya están sincronizadas.';
    } catch (e) {
      console.error(e);
      this.mensaje = 'Error al sincronizar con la API.';
    } finally {
      this.cargando = false;
    }
  }

  editar(t: Task) {
    this.editandoId = t.id;
    this.titulo = t.title;
    this.descripcion = t.description;
    this.foto.set(t.photo ?? null);
  }

  async eliminar(id: string) {
    await this.taskService.remove(id);
    if (this.editandoId === id) {
      this.editandoId = null;
      this.limpiar();
    }
  }

  private limpiar() {
    this.titulo = '';
    this.descripcion = '';
    this.foto.set(null);
  }
}
