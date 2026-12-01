import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// 3.1 : le titre ne doit pas contenir uniquement des espaces
// (le champ vide est déjà traité par Validators.required)
export function notBlank(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    return typeof value === 'string' && value.length > 0 && value.trim().length === 0
      ? { blank: true }
      : null;
  };
}

// Date du jour au format YYYY-MM-DD, en heure locale
function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// 3.2 : l'échéance doit être >= à aujourd'hui.
// En modification, une date inchangée reste acceptée (les tâches 3 et 8 sont déjà en retard
// dans les données : sans cela on ne pourrait plus changer leur priorité).
export function dueDateNotPast(
  originalDate: () => string | null | undefined = () => null
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value) return null; // le champ vide est traité par required
    if (value === originalDate()) return null;

    const today = todayIso();
    return value < today ? { pastDate: { value, today } } : null;
  };
}

// 3.3 : validation de groupe : une tâche « Terminé » doit avoir une date d'échéance
export const doneNeedsDueDate: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const status = group.get('status')?.value;
  const dueDate = group.get('dueDate')?.value;
  return status === 'Terminé' && !dueDate ? { doneWithoutDueDate: true } : null;
};
