import { CanDeactivateFn } from '@angular/router';

// Tout composant protégé doit offrir cette méthode
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = component =>
  !component.hasUnsavedChanges() ||
  confirm('Vous avez des modifications non enregistrées. Quitter cette page ?');
