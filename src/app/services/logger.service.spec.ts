import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LoggerService } from './logger.service';

describe('LoggerService', () => {
  let service: LoggerService;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.configureTestingModule({});
    service = TestBed.inject(LoggerService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registra eventos con nivel y marca de tiempo', () => {
    service.info('sesión iniciada');
    service.error('fallo de red', { status: 500 });

    const entries = service.entries();
    expect(entries).toHaveLength(2);
    expect(entries[0].level).toBe('info');
    expect(entries[1].level).toBe('error');
    expect(entries[0].timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('exporta el historial como texto', () => {
    service.warn('advertencia');
    const texto = service.exportAsText();
    expect(texto).toContain('[WARN] advertencia');
  });

  it('limita el historial y permite limpiarlo', () => {
    for (let i = 0; i < 250; i += 1) {
      service.debug(`evento ${i}`);
    }
    expect(service.entries().length).toBeLessThanOrEqual(200);

    service.clear();
    expect(service.entries()).toHaveLength(0);
  });
});
