import type { ErrorHandler } from '@angular/core';
import { Injectable, inject } from '@angular/core';

import { LoggerService } from './logger.service';

/**
 * Captura los errores no controlados de Angular para que no derriben la app.
 * Sirve como evidencia de depuración: todos los fallos quedan registrados con
 * marca de tiempo y contexto.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly logger = inject(LoggerService);

  handleError(error: unknown): void {
    this.logger.error('Error no controlado en la aplicación', error);
  }
}
