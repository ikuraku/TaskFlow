import { Injectable, signal } from '@angular/core';

// Service simulé : pas de vraie connexion, juste un interrupteur
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly isAdmin = signal(false);

  toggle(): void {
    this.isAdmin.update(v => !v);
  }
}
