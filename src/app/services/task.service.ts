import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';
import { Task } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private API_URL = 'https://typicode.com';

  tasks = signal<Task[]>([]);
  currentUser = signal<string>('usuario1');

  private get storageKey(): string {
    return `tasks_${this.currentUser()}`;
  }

  async login(username: string): Promise<void> {
    this.currentUser.set(username.trim() || 'usuario1');
    await Preferences.set({ key: 'active_user', value: this.currentUser() });
    await this.load();
  }

  async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: this.storageKey });
      this.tasks.set(value ? JSON.parse(value) : []);
    } catch (e) {
      console.error('Error al leer tareas', e);
      this.tasks.set([]);
    }
  }

  private async persist(): Promise<void> {
    await Preferences.set({
      key: this.storageKey,
      value: JSON.stringify(this.tasks()),
    });
  }

  async add(data: Pick<Task, 'title' | 'description'> & Partial<Task>): Promise<Task> {
    const task: Task = {
      id: crypto.randomUUID(),
      completed: false,
      createdAt: new Date().toISOString(),
      synced: false,
      ...data,
    };
    this.tasks.update(list => [task, ...list]);
    await this.persist();
    return task;
  }

  async update(id: string, changes: Partial<Task>): Promise<void> {
    this.tasks.update(list =>
      list.map(t => (t.id === id ? { ...t, ...changes, synced: false } : t))
    );
    await this.persist();
  }

  async remove(id: string): Promise<void> {
    this.tasks.update(list => list.filter(t => t.id !== id));
    await this.persist();
  }

  async importMany(
    items: Pick<Task, 'title' | 'description' | 'completed' | 'remoteId'>[]
  ): Promise<number> {
    const existentes = new Set(
      this.tasks().map(t => t.remoteId).filter(id => id !== undefined)
    );
    const nuevas: Task[] = items
      .filter(i => i.remoteId === undefined || !existentes.has(i.remoteId))
      .map(i => ({
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        synced: true,
        ...i,
      }));
    this.tasks.update(list => [...nuevas, ...list]);
    await this.persist();
    return nuevas.length;
  }

  async syncPendingTasks(): Promise<number> {
    const pending = this.tasks().filter(t => !t.synced);
    for (const task of pending) {
      await firstValueFrom(this.http.post(this.API_URL, task));
    }
    this.tasks.update(list => list.map(t => ({ ...t, synced: true })));
    await this.persist();
    return pending.length;
  }
}
