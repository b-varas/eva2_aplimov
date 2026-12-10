import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

const KEY_STORAGE = 'sec_local_key';
const ALGORITHM = 'AES-GCM';
const IV_LENGTH = 12;

/**
 * Servicio de cifrado para proteger los datos sensibles almacenados en el
 * dispositivo (tareas, imágenes y credenciales del modo local).
 *
 * Usa AES-GCM de Web Crypto. La clave del dispositivo se genera una sola vez y
 * se guarda separada de los datos cifrados. En producción se recomienda mover
 * esa clave al keystore del sistema operativo mediante un plugin de secure
 * storage; se documenta esta limitación en el informe de la Unidad 3.
 */
@Injectable({ providedIn: 'root' })
export class CryptoService {
  private deviceKeyPromise?: Promise<string>;

  /** Genera un hash SHA-256 (con sal) para no almacenar contraseñas en texto plano. */
  async hash(value: string, salt = 'eva-u3'): Promise<string> {
    const data = new TextEncoder().encode(`${salt}:${value}`);
    const digest = await this.subtle().digest('SHA-256', data);
    return this.toBase64(new Uint8Array(digest));
  }

  /** UUID v4 con respaldo para WebViews antiguos que no exponen `crypto.randomUUID`. */
  randomUUID(): string {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    const bytes = this.randomBytes(16);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  /** Cifra un texto y devuelve `iv + ciphertext` en base64. */
  async encrypt(plainText: string, keyMaterial?: string): Promise<string> {
    const key = await this.getKey(keyMaterial);
    const iv = this.randomBytes(IV_LENGTH);
    const cipher = await this.subtle().encrypt({ name: ALGORITHM, iv }, key, new TextEncoder().encode(plainText));
    return this.toBase64(this.concat(iv, new Uint8Array(cipher)));
  }

  /** Descifra un valor generado por `encrypt`. */
  async decrypt(payload: string, keyMaterial?: string): Promise<string> {
    const key = await this.getKey(keyMaterial);
    const bytes = this.fromBase64(payload);
    const iv = bytes.slice(0, IV_LENGTH);
    const data = bytes.slice(IV_LENGTH);
    const plain = await this.subtle().decrypt({ name: ALGORITHM, iv }, key, data);
    return new TextDecoder().decode(plain);
  }

  private subtle(): SubtleCrypto {
    return globalThis.crypto.subtle;
  }

  private async getKey(keyMaterial?: string): Promise<CryptoKey> {
    const material = keyMaterial ?? (await this.deviceKeyMaterial());
    const raw = await this.subtle().digest('SHA-256', new TextEncoder().encode(material));
    return this.subtle().importKey('raw', raw, { name: ALGORITHM }, false, ['encrypt', 'decrypt']);
  }

  private deviceKeyMaterial(): Promise<string> {
    if (!this.deviceKeyPromise) {
      this.deviceKeyPromise = this.loadOrCreateDeviceKey();
    }
    return this.deviceKeyPromise;
  }

  private async loadOrCreateDeviceKey(): Promise<string> {
    const { value } = await Preferences.get({ key: KEY_STORAGE });
    if (value) {
      return value;
    }
    const generated = this.toBase64(this.randomBytes(32));
    await Preferences.set({ key: KEY_STORAGE, value: generated });
    return generated;
  }

  private randomBytes(length: number): Uint8Array<ArrayBuffer> {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
  }

  private concat(a: Uint8Array<ArrayBuffer>, b: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(a.length + b.length);
    out.set(a, 0);
    out.set(b, a.length);
    return out;
  }

  private toBase64(bytes: Uint8Array): string {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + chunkSize)));
    }
    return btoa(binary);
  }

  private fromBase64(value: string): Uint8Array<ArrayBuffer> {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
