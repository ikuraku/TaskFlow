import { Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, map, switchMap } from 'rxjs';
import { TaskForm, TaskFormValue } from '../../../tasks/components/task-form/task-form';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskService } from '../../../../core/services/task.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-task-create',
  standalone: true,
  imports: [TaskForm],
  templateUrl: './task-create.html',
})
export class TaskCreate {
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // Identifiant du projet, hérité de la route parent projects/:id
  id = input<string>();

  saving = signal(false);
  error = signal<string | null>(null);

  onSave(value: TaskFormValue): void {
    const projectId = Number(this.id());
    if (!projectId) return;

    this.saving.set(true);
    this.error.set(null);

    this.projectService
      .getProjects()
      .pipe(
        // Les identifiants de tâches sont uniques dans tous les projets
        map(projects => Math.max(0, ...projects.flatMap(p => p.tasks.map(t => t.id))) + 1),
        switchMap(nextId => this.taskService.addTask(projectId, { id: nextId, ...value })),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: task => {
          this.notifications.show(`Tâche « ${task.title} » ajoutée`, 'success');
          this.router.navigate(['/projects', projectId]); // retour au détail du projet
        },
        error: () => this.error.set("Échec de l'ajout de la tâche. Le serveur est-il lancé ?"),
      });
  }

  onCancel(): void {
    this.router.navigate(['/projects', Number(this.id())]);
  }
}
