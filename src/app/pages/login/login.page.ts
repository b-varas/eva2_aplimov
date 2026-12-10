import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonNote,
    IonSpinner,
  ],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly modo = signal<'login' | 'registro'>('login');
  readonly errorLocal = signal<string | null>(null);
  readonly cargando = this.auth.loading;
  readonly error = this.auth.error;
  readonly esFirebase = this.auth.isFirebaseEnabled;
  readonly proveedor = this.auth.providerLabel;

  email = '';
  password = '';
  confirmar = '';

  get modoRegistro(): boolean {
    return this.modo() === 'registro';
  }

  async enviar(): Promise<void> {
    this.errorLocal.set(null);
    const email = this.email.trim();
    const validacion = this.validar(email);
    if (validacion) {
      this.errorLocal.set(validacion);
      return;
    }

    const ok = this.modoRegistro
      ? await this.auth.register(email, this.password)
      : await this.auth.login(email, this.password);

    if (ok) {
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    }
  }

  alternarModo(): void {
    this.modo.set(this.modoRegistro ? 'login' : 'registro');
    this.errorLocal.set(null);
    this.confirmar = '';
  }

  private validar(email: string): string | null {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (this.password.length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (this.modoRegistro && this.password !== this.confirmar) {
      return 'Las contraseñas no coinciden.';
    }
    return null;
  }
}
