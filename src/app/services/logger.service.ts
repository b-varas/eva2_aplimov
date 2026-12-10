import { Injectable, signal } from '@angular/core';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: unknown;
}

/**
 * Registro centralizado de eventos de la aplicación. Facilita la depuración
 * sobre emuladores: los eventos quedan disponibles en memoria (y por lo tanto
 * en la consola del dispositivo o en la vista de depuración remota).
 */
@Injectable({ providedIn: 'root' })
export class LoggerService {
  private readonly maxEntries = 200;
  private readonly _entries = signal<LogEntry[]>([]);

  readonly entries = this._entries.asReadonly();

  debug(message: string, context?: unknown): void {
    this.add('debug', message, context);
  }

  info(message: string, context?: unknown): void {
    this.add('info', message, context);
  }

  warn(message: string, context?: unknown): void {
    this.add('warn', message, context);
  }

  error(message: string, context?: unknown): void {
    this.add('error', message, context);
  }

  clear(): void {
    this._entries.set([]);
  }

  exportAsText(): string {
    return this._entries()
      .map((entry) => `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}`)
      .join('\n');
  }

  private add(level: LogLevel, message: string, context?: unknown): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
    };

    this._entries.update((list) => [...list.slice(-(this.maxEntries - 1)), entry]);

    const line = `[eva][${level.toUpperCase()}] ${message}`;
    if (level === 'error') {
      console.error(line, context ?? '');
    } else if (level === 'warn') {
      console.warn(line, context ?? '');
    } else {
      console.log(line, context ?? '');
    }
  }
}
