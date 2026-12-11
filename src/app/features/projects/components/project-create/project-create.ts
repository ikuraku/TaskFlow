import { Component, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize, map, switchMap } from 'rxjs';
import { ProjectForm, ProjectFormValue } from '../project-form/project-form';
import { ProjectService } from '../../../../core/services/project.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-project-create',
  standalone: true,
  imports: [ProjectForm, RouterLink],
  templateUrl: './project-create.html',
})
export class ProjectCreate implements HasUnsavedChanges {
  private projectService = inject(ProjectService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  private form = viewChild(ProjectForm);
  private done = false; // true après un enregistrement réussi : plus de confirmation

  saving = signal(false);
  error = signal<string | null>(null);

  hasUnsavedChanges(): boolean {
    return !this.done && (this.form()?.isDirty() ?? false);
  }

  onSave(data: ProjectFormValue): void {
    this.saving.set(true);
    this.error.set(null);

    this.projectService
      .getProjects()
      .pipe(
        map(list => Math.max(0, ...list.map(p => p.id)) + 1),
        switchMap(id => this.projectService.addProject({ id, ...data, tasks: [] })),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: created => {
          this.done = true;
          this.notifications.show(`Projet « ${created.name} » ajouté`, 'success');
          this.router.navigate(['/projects', created.id]);
        },
        error: () => this.error.set('Échec de la création du projet. Le serveur est-il lancé ?'),
      });
  }

  onCancel(): void {
    this.router.navigate(['/projects']);
  }
}
