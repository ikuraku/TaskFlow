import { Component, inject, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, filter, finalize, of, switchMap } from 'rxjs';
import { Project } from '../../models/project.model';
import { ProjectForm, ProjectFormValue } from '../project-form/project-form';
import { ProjectService } from '../../../../core/services/project.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-project-edit',
  standalone: true,
  imports: [ProjectForm, RouterLink],
  templateUrl: './project-edit.html',
})
export class ProjectEdit implements HasUnsavedChanges {
  private projectService = inject(ProjectService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  id = input<string>();

  private form = viewChild(ProjectForm);
  private done = false;

  // undefined = chargement, null = introuvable
  project = toSignal(
    toObservable(this.id).pipe(
      filter((id): id is string => !!id),
      switchMap(id =>
        this.projectService.getProjectById(Number(id)).pipe(catchError(() => of(null)))
      )
    )
  );

  saving = signal(false);
  error = signal<string | null>(null);

  hasUnsavedChanges(): boolean {
    return !this.done && (this.form()?.isDirty() ?? false);
  }

  onSave(data: ProjectFormValue): void {
    const current = this.project();
    if (!current) return;

    this.saving.set(true);
    this.error.set(null);

    // Nouvel objet : le projet reçu n'est jamais modifié directement
    const updated: Project = { ...current, ...data };

    this.projectService
      .updateProject(current.id, updated)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: saved => {
          this.done = true;
          this.notifications.show(`Projet « ${saved.name} » modifié`, 'success');
          this.router.navigate(['/projects', saved.id]);
        },
        error: () => this.error.set('Échec de la modification du projet.'),
      });
  }

  onCancel(): void {
    const current = this.project();
    this.router.navigate(current ? ['/projects', current.id] : ['/projects']);
  }
}
