import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize, map, switchMap } from 'rxjs';
import { ProjectForm, ProjectFormValue } from '../project-form/project-form';
import { ProjectService } from '../../../../core/services/project.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-project-create',
  standalone: true,
  imports: [ProjectForm, RouterLink],
  templateUrl: './project-create.html',
})
export class ProjectCreate {
  private projectService = inject(ProjectService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  saving = signal(false);
  error = signal<string | null>(null);

  // Reçoit les données validées du formulaire
  onSave(data: ProjectFormValue): void {
    this.saving.set(true);
    this.error.set(null);

    this.projectService
      .getProjects()
      .pipe(
        // Nouvel identifiant = plus grand identifiant existant + 1
        map(list => Math.max(0, ...list.map(p => p.id)) + 1),
        switchMap(id => this.projectService.addProject({ id, ...data, tasks: [] })),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: created => {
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
