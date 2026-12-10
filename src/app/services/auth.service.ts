import { Injectable, computed, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import type { FirebaseApp } from 'firebase/app';
import { getApps, initializeApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import { environment } from '../../environments/environment';

import { CryptoService } from './crypto.service';
import { LoggerService } from './logger.service';
import { TaskService } from './task.service';

export type AuthProvider = 'firebase' | 'local';

export interface AppUser {
  uid: string;
  email: string;
  provider: AuthProvider;
}

interface LocalUserRecord {
  uid: string;
  email: string;
  passwordHash: string;
  salt: string;
}

const LOCAL_USERS_KEY = 'local_auth_users';
const LOCAL_SESSION_KEY = 'local_auth_session';

/**
 * Autenticación de usuarios con Firebase Authentication.
 *
 * Si no hay credenciales de Firebase configuradas, la aplicación usa un modo
 * local de respaldo (contraseñas con hash SHA-256 + sal) para que el proyecto
 * siga siendo demostrable y testeable sin conexión. El modo activo se informa
 * en la pantalla de login.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly taskService = inject(TaskService);
  private readonly crypto = inject(CryptoService);
  private readonly logger = inject(LoggerService);

  readonly user = signal<AppUser | null>(null);
  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly ready = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly isFirebaseEnabled = AuthService.firebaseConfigured();
  readonly providerLabel = this.isFirebaseEnabled ? 'Firebase Authentication' : 'Modo local de respaldo';

  private auth: Auth | null = null;
  private initPromise?: Promise<void>;

  init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.bootstrap();
    }
    return this.initPromise;
  }

  async login(email: string, password: string): Promise<boolean> {
    this.error.set(null);
    this.loading.set(true);
    try {
      if (this.isFirebaseEnabled) {
        const credential = await signInWithEmailAndPassword(this.firebaseAuth(), email, password);
        await this.applyFirebaseUser(credential.user);
      } else {
        await this.loginLocal(email, password);
      }
      this.logger.info('Inicio de sesión correcto', { email });
      return true;
    } catch (error) {
      this.logger.warn('Inicio de sesión fallido', error);
      this.error.set(this.mapError(error));
      return false;
    } finally {
      this.loading.set(false);
    }
  }

  async register(email: string, password: string): Promise<boolean> {
    this.error.set(null);
    this.loading.set(true);
    try {
      if (this.isFirebaseEnabled) {
        const credential = await createUserWithEmailAndPassword(this.firebaseAuth(), email, password);
        await this.applyFirebaseUser(credential.user);
      } else {
        await this.registerLocal(email, password);
      }
      this.logger.info('Registro de usuario correcto', { email });
      return true;
    } catch (error) {
      this.logger.warn('Registro de usuario fallido', error);
      this.error.set(this.mapError(error));
      return false;
    } finally {
      this.loading.set(false);
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.isFirebaseEnabled && this.auth) {
        await signOut(this.auth);
      }
      await Preferences.remove({ key: LOCAL_SESSION_KEY });
    } catch (error) {
      this.logger.warn('Error al cerrar sesión', error);
    } finally {
      this.user.set(null);
      await this.taskService.logout();
    }
  }

  private async bootstrap(): Promise<void> {
    try {
      if (this.isFirebaseEnabled) {
        this.auth = getAuth(this.firebaseApp());
        await new Promise<void>((resolve) => {
          let firstEmission = true;
          onAuthStateChanged(this.auth as Auth, (firebaseUser) => {
            void this.applyFirebaseUser(firebaseUser).finally(() => {
              if (firstEmission) {
                firstEmission = false;
                resolve();
              }
            });
          });
        });
      } else {
        await this.restoreLocalSession();
      }
    } catch (error) {
      this.logger.error('No se pudo inicializar la autenticación', error);
      this.error.set('No se pudo inicializar la autenticación.');
    } finally {
      this.ready.set(true);
    }
  }

  private async applyFirebaseUser(firebaseUser: User | null): Promise<void> {
    if (!firebaseUser) {
      if (this.user()) {
        this.user.set(null);
        await this.taskService.logout();
      }
      return;
    }

    if (this.user()?.uid === firebaseUser.uid) {
      return;
    }

    const user: AppUser = {
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? firebaseUser.uid,
      provider: 'firebase',
    };
    this.user.set(user);
    await this.taskService.login(user.uid);
  }

  private async loginLocal(email: string, password: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    const users = await this.getLocalUsers();
    const record = users.find((item) => item.email === normalized);
    if (!record) {
      throw { code: 'auth/invalid-credential' };
    }
    const hash = await this.crypto.hash(password, record.salt);
    if (hash !== record.passwordHash) {
      throw { code: 'auth/invalid-credential' };
    }
    const user: AppUser = { uid: record.uid, email: record.email, provider: 'local' };
    await this.setSession(user);
  }

  private async registerLocal(email: string, password: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    const users = await this.getLocalUsers();
    if (users.some((item) => item.email === normalized)) {
      throw { code: 'auth/email-already-in-use' };
    }
    const salt = this.crypto.randomUUID();
    const record: LocalUserRecord = {
      uid: this.crypto.randomUUID(),
      email: normalized,
      passwordHash: await this.crypto.hash(password, salt),
      salt,
    };
    await this.saveLocalUsers([...users, record]);
    await this.setSession({ uid: record.uid, email: record.email, provider: 'local' });
  }

  private async setSession(user: AppUser): Promise<void> {
    this.user.set(user);
    await Preferences.set({ key: LOCAL_SESSION_KEY, value: JSON.stringify(user) });
    await this.taskService.login(user.uid);
  }

  private async restoreLocalSession(): Promise<void> {
    const { value } = await Preferences.get({ key: LOCAL_SESSION_KEY });
    if (!value) {
      return;
    }
    try {
      const user = JSON.parse(value) as AppUser;
      this.user.set(user);
      await this.taskService.login(user.uid);
    } catch (error) {
      this.logger.warn('La sesión local estaba corrupta; se descarta', error);
      await Preferences.remove({ key: LOCAL_SESSION_KEY });
    }
  }

  private async getLocalUsers(): Promise<LocalUserRecord[]> {
    const { value } = await Preferences.get({ key: LOCAL_USERS_KEY });
    if (!value) {
      return [];
    }
    try {
      const parsed = JSON.parse(value) as LocalUserRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private async saveLocalUsers(users: LocalUserRecord[]): Promise<void> {
    await Preferences.set({ key: LOCAL_USERS_KEY, value: JSON.stringify(users) });
  }

  private firebaseApp(): FirebaseApp {
    const apps = getApps();
    return apps.length ? apps[0] : initializeApp(environment.firebase);
  }

  private firebaseAuth(): Auth {
    if (!this.auth) {
      this.auth = getAuth(this.firebaseApp());
    }
    return this.auth;
  }

  private mapError(error: unknown): string {
    const code = (error as { code?: string })?.code ?? '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Correo o contraseña incorrectos.';
      case 'auth/email-already-in-use':
        return 'Ese correo ya está registrado.';
      case 'auth/weak-password':
        return 'La contraseña debe tener al menos 6 caracteres.';
      case 'auth/invalid-email':
        return 'El correo ingresado no es válido.';
      case 'auth/network-request-failed':
        return 'Sin conexión. Revisa tu red e inténtalo de nuevo.';
      default:
        return 'No se pudo completar la autenticación. Inténtalo nuevamente.';
    }
  }

  private static firebaseConfigured(): boolean {
    return Boolean(environment.firebase.apiKey && environment.firebase.projectId && environment.firebase.appId);
  }
}
