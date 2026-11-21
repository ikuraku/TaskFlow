import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info';

export interface Notification {
  id: number;
  message: string;
  type: NotificationType;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;

  readonly notifications = signal<Notification[]>([]);

  // Affiche une notification, qui disparaît seule après `duration` millisecondes
  show(message: string, type: NotificationType = 'info', duration = 3000): void {
    const id = this.nextId++;
    this.notifications.update(list => [...list, { id, message, type }]);
    setTimeout(() => this.dismiss(id), duration);
  }

  dismiss(id: number): void {
    this.notifications.update(list => list.filter(n => n.id !== id));
  }
}
