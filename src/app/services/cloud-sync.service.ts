import { Injectable, inject } from '@angular/core';
import { getApps } from 'firebase/app';
import type { DocumentData, Firestore } from 'firebase/firestore';
import { collection, deleteDoc, doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';

import { environment } from '../../environments/environment';
import type { Task } from '../models/task.model';

import { LoggerService } from './logger.service';

/**
 * Sincronización en tiempo real de tareas usando Cloud Firestore.
 *
 * Cuando Firebase está configurado, cada usuario tiene su colección
 * `users/{uid}/tasks`. Los cambios locales se replican en la nube y los
 * cambios remotos llegan por `onSnapshot`, lo que permite ver las tareas
 * actualizadas en otros dispositivos sin recargar la aplicación.
 *
 * Si Firebase no está configurado el servicio queda inactivo y la app sigue
 * funcionando con almacenamiento local (continuidad con la Unidad 2).
 */
@Injectable({ providedIn: 'root' })
export class CloudSyncService {
  private readonly logger = inject(LoggerService);
  private db: Firestore | null = null;
  private unsubscribe?: () => void;

  get enabled(): boolean {
    return Boolean(environment.firebase.apiKey && environment.firebase.projectId && environment.firebase.appId);
  }

  start(uid: string, onRemote: (tasks: Task[]) => void): void {
    const db = this.firestore();
    if (!db || !uid) {
      return;
    }

    this.stop();
    const ref = collection(db, 'users', uid, 'tasks');
    this.unsubscribe = onSnapshot(
      ref,
      (snapshot) => {
        const tasks = snapshot.docs.map((docSnap) => ({
          ...(docSnap.data() as Task),
          id: docSnap.id,
          synced: true,
        }));
        onRemote(tasks);
      },
      (error) => this.logger.error('Error en la sincronización en tiempo real', error),
    );
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  async push(uid: string, task: Task): Promise<void> {
    const db = this.firestore();
    if (!db || !uid) {
      return;
    }
    try {
      await setDoc(doc(db, 'users', uid, 'tasks', task.id), this.sanitize(task), { merge: true });
    } catch (error) {
      this.logger.warn('No se pudo replicar la tarea en la nube', error);
    }
  }

  async remove(uid: string, taskId: string): Promise<void> {
    const db = this.firestore();
    if (!db || !uid) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
    } catch (error) {
      this.logger.warn('No se pudo eliminar la tarea remota', error);
    }
  }

  private firestore(): Firestore | null {
    if (!this.enabled) {
      return null;
    }
    if (!this.db) {
      const apps = getApps();
      if (!apps.length) {
        return null;
      }
      this.db = getFirestore(apps[0]);
    }
    return this.db;
  }

  /** Firestore no admite `undefined` y limita el tamaño de cada documento (1 MiB). */
  private sanitize(task: Task): DocumentData {
    const clean: DocumentData = {};
    for (const [key, value] of Object.entries(task)) {
      if (value === undefined) {
        continue;
      }
      if (key === 'photo' && typeof value === 'string' && value.length > 700_000) {
        continue;
      }
      clean[key] = value;
    }
    return clean;
  }
}
