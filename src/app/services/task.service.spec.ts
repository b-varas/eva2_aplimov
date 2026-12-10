import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../environments/environment';

import { CryptoService } from './crypto.service';
import { TaskService } from './task.service';

const { memory } = vi.hoisted(() => ({ memory: new Map<string, string>() }));

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: async ({ key }: { key: string }) => ({ value: memory.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => {
      memory.set(key, value);
    },
    remove: async ({ key }: { key: string }) => {
      memory.delete(key);
    },
  },
}));

describe('TaskService', () => {
  let service: TaskService;
  let http: HttpTestingController;

  beforeEach(() => {
    memory.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TaskService);
    http = TestBed.inject(HttpTestingController);
  });

  it('guarda las tareas cifradas (sin texto plano en el almacenamiento)', async () => {
    await service.login('usuario-prueba');
    await service.add({ title: 'Información sensible', description: 'No debe verse en crudo' });

    const stored = memory.get('tasks_usuario-prueba');
    expect(stored).toBeTruthy();
    expect(stored).not.toContain('Información sensible');

    const plain = await TestBed.inject(CryptoService).decrypt(stored as string);
    expect(JSON.parse(plain)[0].title).toBe('Información sensible');
  });

  it('importa tareas sin duplicar por remoteId', async () => {
    await service.login('usuario-import');

    const primera = await service.importMany([{ title: 'Remota', description: 'API', completed: false, remoteId: 7 }]);
    const segunda = await service.importMany([{ title: 'Remota', description: 'API', completed: false, remoteId: 7 }]);

    expect(primera).toBe(1);
    expect(segunda).toBe(0);
    expect(service.tasks()).toHaveLength(1);
  });

  it('sincroniza solo las tareas pendientes y marca su remoteId', async () => {
    await service.login('usuario-sync');
    await service.add({ title: 'Pendiente', description: 'sin enviar' });

    const promesa = service.syncPendingTasks();
    const request = http.expectOne(`${environment.apiUrl}/todos`);
    expect(request.request.method).toBe('POST');
    request.flush({ id: 123 });

    await expect(promesa).resolves.toBe(1);
    const tarea = service.tasks()[0];
    expect(tarea.synced).toBe(true);
    expect(tarea.remoteId).toBe(123);
  });

  it('elimina tareas y actualiza el almacenamiento', async () => {
    await service.login('usuario-borrar');
    const tarea = await service.add({ title: 'Temporal', description: 'x' });

    await service.remove(tarea.id);

    expect(service.tasks()).toHaveLength(0);
    expect(memory.get('tasks_usuario-borrar')).toBeTruthy();
  });
});
