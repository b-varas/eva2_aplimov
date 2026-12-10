import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import type { Task } from '../models/task.model';

import { CloudSyncService } from './cloud-sync.service';
import { CryptoService } from './crypto.service';
import { LoggerService } from './logger.service';

/**
 * Gestión de tareas con persistencia local cifrada, sincronización con la API
 * externa (Unidad 2) y sincronización en tiempo real con Firestore (Unidad 3).
 */
@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly crypto = inject(CryptoService);
  private readonly cloud = inject(CloudSyncService);
  private readonly logger = inject(LoggerService);
  private readonly apiUrl = environment.apiUrl;

  tasks = signal<Task[]>([]);
  currentUser = signal<string>('');

  private applyingRemote = false;

  private get storageKey(): string {
    return `tasks_${this.currentUser()}`;
  }

  async login(username: string): Promise<void> {
    const normalized = username.trim();
    if (!normalized || normalized === this.currentUser()) {
      return;
    }
    this.currentUser.set(normalized);
    await Preferences.set({ key: 'active_user', value: normalized });
    await this.load();
    this.startCloudSync();
  }

  async logout(): Promise<void> {
    this.cloud.stop();
    this.currentUser.set('');
    this.tasks.set([]);
    await Preferences.remove({ key: 'active_user' });
  }

  async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: this.storageKey });
      if (!value) {
        this.tasks.set([]);
        return;
      }

      const tasks = await this.readStoredTasks(value);
      this.tasks.set(tasks);
    } catch (error) {
      this.logger.error('Error al leer las tareas locales', error);
      this.tasks.set([]);
    }
  }

  async add(data: Pick<Task, 'title' | 'description'> & Partial<Task>): Promise<Task> {
    const task: Task = {
      id: this.crypto.randomUUID(),
      completed: false,
      createdAt: new Date().toISOString(),
      synced: false,
      ...data,
    };
    this.tasks.update((list) => [task, ...list]);
    await this.persist();
    this.pushToCloud(task);
    return task;
  }

  async update(id: string, changes: Partial<Task>): Promise<void> {
    let updated: Task | undefined;
    this.tasks.update((list) =>
      list.map((task) => {
        if (task.id !== id) {
          return task;
        }
        updated = { ...task, ...changes, synced: false };
        return updated;
      }),
    );
    await this.persist();
    if (updated) {
      this.pushToCloud(updated);
    }
  }

  async remove(id: string): Promise<void> {
    this.tasks.update((list) => list.filter((task) => task.id !== id));
    await this.persist();
    if (this.cloud.enabled && this.currentUser()) {
      void this.cloud.remove(this.currentUser(), id);
    }
  }

  async importMany(items: Pick<Task, 'title' | 'description' | 'completed' | 'remoteId'>[]): Promise<number> {
    const existentes = new Set(
      this.tasks()
        .map((task) => task.remoteId)
        .filter((remoteId) => remoteId !== undefined),
    );
    const nuevas: Task[] = items
      .filter((item) => item.remoteId === undefined || !existentes.has(item.remoteId))
      .map((item) => ({
        id: this.crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        synced: true,
        ...item,
      }));
    this.tasks.update((list) => [...nuevas, ...list]);
    await this.persist();
    nuevas.forEach((task) => this.pushToCloud(task));
    return nuevas.length;
  }

  /**
   * Envía a la API externa las tareas pendientes. Solo marca como sincronizadas
   * aquellas que realmente se enviaron, de modo que un fallo de red no pierda
   * tareas (mejora de estabilidad respecto de la Unidad 2).
   */
  async syncPendingTasks(): Promise<number> {
    const pending = this.tasks().filter((task) => !task.synced);
    const syncedIds = new Map<string, number | undefined>();

    for (const task of pending) {
      try {
        const remote = await firstValueFrom(
          this.http.post<{ id?: number }>(`${this.apiUrl}/todos`, {
            title: task.title,
            body: task.description,
            completed: task.completed,
            userId: 1,
          }),
        );
        syncedIds.set(task.id, remote?.id);
      } catch (error) {
        this.logger.warn(`No se pudo sincronizar la tarea ${task.id}`, error);
      }
    }

    if (syncedIds.size) {
      this.tasks.update((list) =>
        list.map((task) => {
          if (!syncedIds.has(task.id)) {
            return task;
          }
          return {
            ...task,
            synced: true,
            remoteId: syncedIds.get(task.id) ?? task.remoteId,
          };
        }),
      );
      await this.persist();
    }

    return syncedIds.size;
  }

  private async readStoredTasks(value: string): Promise<Task[]> {
    try {
      const plain = await this.crypto.decrypt(value);
      const tasks = JSON.parse(plain) as Task[];
      return Array.isArray(tasks) ? tasks : [];
    } catch {
      // Compatibilidad con datos planos de la Unidad 2: se migran a cifrado.
      try {
        const legacy = JSON.parse(value) as Task[];
        if (Array.isArray(legacy)) {
          this.tasks.set(legacy);
          await this.persist();
          this.logger.info('Tareas de la Unidad 2 migradas a almacenamiento cifrado');
          return legacy;
        }
      } catch {
        // El valor no es JSON plano ni un payload cifrado válido.
      }
      throw new Error('El almacenamiento local de tareas no se pudo descifrar.');
    }
  }

  private async persist(): Promise<void> {
    try {
      const payload = await this.crypto.encrypt(JSON.stringify(this.tasks()));
      await Preferences.set({ key: this.storageKey, value: payload });
    } catch (error) {
      this.logger.error('No se pudieron guardar las tareas cifradas', error);
    }
  }

  private startCloudSync(): void {
    if (!this.cloud.enabled || !this.currentUser()) {
      return;
    }
    this.cloud.start(this.currentUser(), (remoteTasks) => {
      void this.applyRemoteTasks(remoteTasks);
    });
  }

  private async applyRemoteTasks(remoteTasks: Task[]): Promise<void> {
    if (!remoteTasks.length) {
      return;
    }
    this.applyingRemote = true;
    this.tasks.update((local) => {
      const merged = new Map(local.map((task) => [task.id, task]));
      for (const remote of remoteTasks) {
        merged.set(remote.id, { ...(merged.get(remote.id) ?? {}), ...remote, synced: true });
      }
      return Array.from(merged.values());
    });
    await this.persist();
    this.applyingRemote = false;
  }

  private pushToCloud(task: Task): void {
    if (!this.cloud.enabled || !this.currentUser() || this.applyingRemote) {
      return;
    }
    void this.cloud.push(this.currentUser(), task);
  }
}
