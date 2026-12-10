import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from './auth.service';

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

describe('AuthService (modo local)', () => {
  let service: AuthService;

  beforeEach(async () => {
    memory.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    service = TestBed.inject(AuthService);
    // Se fuerza el modo local para que la prueba no dependa de credenciales reales.
    (service as unknown as { isFirebaseEnabled: boolean }).isFirebaseEnabled = false;
    await service.init();
  });

  it('inicia sin sesión', () => {
    expect(service.isFirebaseEnabled).toBe(false);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('registra un usuario y crea la sesión', async () => {
    const ok = await service.register('alumno@correo.cl', 'secreta123');

    expect(ok).toBe(true);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.email).toBe('alumno@correo.cl');
    expect(service.user()?.provider).toBe('local');
  });

  it('rechaza credenciales incorrectas', async () => {
    await service.register('alumno2@correo.cl', 'secreta123');
    await service.logout();

    const ok = await service.login('alumno2@correo.cl', 'incorrecta');

    expect(ok).toBe(false);
    expect(service.error()).toContain('incorrectos');
  });

  it('permite iniciar sesión con la contraseña correcta y cerrar sesión', async () => {
    await service.register('alumno3@correo.cl', 'secreta123');
    await service.logout();

    const ok = await service.login('alumno3@correo.cl', 'secreta123');
    expect(ok).toBe(true);

    await service.logout();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('no registra dos veces el mismo correo', async () => {
    await service.register('duplicado@correo.cl', 'secreta123');
    await service.logout();

    const ok = await service.register('duplicado@correo.cl', 'secreta123');
    expect(ok).toBe(false);
    expect(service.error()).toContain('registrado');
  });
});
