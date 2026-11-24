import { Component, computed, effect, input, output } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Project } from '../../models/project.model';

type ProjectStatus = Project['status'];

// Données validées envoyées au parent
export type ProjectFormValue = Pick<
  Project,
  'name' | 'description' | 'status' | 'startDate' | 'budget'
>;

// Valeurs en cours de saisie (un champ peut être vide)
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
  imports: [FormsModule],
  templateUrl: './project-form.html',
})
export class ProjectForm {
  // Mode modification : le parent passe un projet. Mode création : null.
  project = input<Project | null>(null);

  // Données validées, envoyées au parent
  save = output<ProjectFormValue>();
  cancel = output<void>();

  isEdit = computed(() => this.project() !== null);

  readonly statuses: ProjectStatus[] = ['En attente', 'En cours', 'Terminé'];

  // Objet synchronisé avec les champs par [(ngModel)]
  model: ProjectFormModel = this.emptyModel();

  constructor() {
    // Préremplit le formulaire quand un projet est reçu, le vide sinon
    effect(() => {
      const p = this.project();
      this.model = p ? this.fromProject(p) : this.emptyModel();
    });
  }

  onSubmit(form: NgForm): void {
    // Le formulaire doit être valide pour continuer
    if (form.invalid) {
      form.control.markAllAsTouched(); // fait apparaître toutes les erreurs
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
    this.save.emit(value);

    // Après un ajout réussi, on vide le formulaire
    if (!this.isEdit()) {
      this.onReset(form);
    }
  }

  // Réinitialise : valeurs d'origine en modification, formulaire vide en création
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
