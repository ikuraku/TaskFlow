import { NgClass } from '@angular/common';
import { AbstractControlDirective, FormsModule, NgForm } from '@angular/forms';
import { Project } from '../../models/project.model';
import { Component, computed, effect, input, output, viewChild } from '@angular/core';

type ProjectStatus = Project['status'];

export type ProjectFormValue = Pick<
  Project,
  'name' | 'description' | 'status' | 'startDate' | 'budget'
>;

interface ProjectFormModel {
  name: string;
  description: string;
  status: ProjectStatus | '';
  startDate: string;
  budget: number | null;
}

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [FormsModule, NgClass],
  templateUrl: './project-form.html',
})
export class ProjectForm {
  project = input<Project | null>(null);
  saving = input(false);
  errorMessage = input<string | null>(null);

  save = output<ProjectFormValue>();
  cancel = output<void>();

  isEdit = computed(() => this.project() !== null);

  private ngForm = viewChild<NgForm>('f');

  // Utilisé par unsavedChangesGuard
  isDirty(): boolean {
    return this.ngForm()?.dirty ?? false;
  }

  readonly statuses: ProjectStatus[] = ['En attente', 'En cours', 'Terminé'];

  model: ProjectFormModel = this.emptyModel();

  constructor() {
    effect(() => {
      const p = this.project();
      this.model = p ? this.fromProject(p) : this.emptyModel();
    });
  }

  // Partie 6 : rouge si invalide, vert si valide (champ touché ou modifié), gris sinon
  fieldClass(ctrl: AbstractControlDirective): string {
    const interacted = ctrl.touched || ctrl.dirty;
    if (ctrl.invalid && interacted) return 'border-red-500';
    if (ctrl.valid && interacted) return 'border-green-500';
    return 'border-gray-300';
  }

  onSubmit(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const value: ProjectFormValue = {
      name: this.model.name.trim(),
      description: this.model.description.trim(),
      status: this.model.status as ProjectStatus,
      startDate: this.model.startDate,
      budget: Number(this.model.budget),
    };

    console.log('Données du formulaire :', value);

    // Le parent ferme le formulaire une fois l'enregistrement réussi
    this.save.emit(value);
  }

  onReset(form: NgForm): void {
    const p = this.project();
    this.model = p ? this.fromProject(p) : this.emptyModel();
    form.resetForm(this.model);
  }

  private emptyModel(): ProjectFormModel {
    return { name: '', description: '', status: '', startDate: '', budget: null };
  }

  private fromProject(p: Project): ProjectFormModel {
    return {
      name: p.name,
      description: p.description,
      status: p.status,
      startDate: p.startDate,
      budget: p.budget,
    };
  }
}
