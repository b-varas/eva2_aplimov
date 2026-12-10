import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';

import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  let service: CryptoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CryptoService);
  });

  it('cifra y descifra un texto correctamente', async () => {
    const original = 'Tarea confidencial con foto y ubicación';
    const cifrado = await service.encrypt(original, 'clave-de-prueba');

    expect(cifrado).not.toContain('confidencial');

    const descifrado = await service.decrypt(cifrado, 'clave-de-prueba');
    expect(descifrado).toBe(original);
  });

  it('genera un ciphertext distinto en cada ejecución (IV aleatorio)', async () => {
    const a = await service.encrypt('mismo texto', 'clave-de-prueba');
    const b = await service.encrypt('mismo texto', 'clave-de-prueba');
    expect(a).not.toBe(b);
  });

  it('no puede descifrar con una clave distinta', async () => {
    const cifrado = await service.encrypt('datos', 'clave-correcta');
    await expect(service.decrypt(cifrado, 'clave-incorrecta')).rejects.toBeTruthy();
  });

  it('genera hashes deterministas por sal y distintos entre sales', async () => {
    const hashA = await service.hash('password123', 'sal-a');
    const hashB = await service.hash('password123', 'sal-a');
    const hashC = await service.hash('password123', 'sal-b');

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(hashA).not.toBe('password123');
  });
});
