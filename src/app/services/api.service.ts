import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface RemoteTodo {
  id: number;
  userId: number;
  title: string;
  completed: boolean;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = 'https://jsonplaceholder.typicode.com';

  fetchTodos(limit = 10): Promise<RemoteTodo[]> {
    return firstValueFrom(
      this.http.get<RemoteTodo[]>(`${this.baseUrl}/todos`, {
        params: { _limit: limit },
      }),
    );
  }
}
