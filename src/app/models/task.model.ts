export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
  photo?: string;
  lat?: number;
  lng?: number;
  synced: boolean;
  remoteId?: number;
}
