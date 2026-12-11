import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, filter, finalize, map, of, switchMap } from 'rxjs';
import { TaskForm, TaskFormValue } from '../../../tasks/components/task-form/task-form';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskService } from '../../../../core/services/task.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-task-edit',
  standalone: true,
  imports: [TaskForm],
  templateUrl: './task-edit.html',
})
export class TaskEdit {
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // id : le projet (hérité du parent). taskId : la tâche (de cette route).
  id = input<string>();
  taskId = input<string>();

  // undefined = chargement, null = tâche introuvable
  task = toSignal(
    toObservable(computed(() => ({ id: this.id(), taskId: this.taskId() }))).pipe(
      filter((v): v is { id: string; taskId: string } => !!v.id && !!v.taskId),
      switchMap(v =>
        this.projectService.getProjectById(Number(v.id)).pipe(
          map(project => project.tasks.find(t => t.id === Number(v.taskId)) ?? null),
          catchError(() => of(null))
        )
      )
    )
  );

  saving = signal(false);
  error = signal<string | null>(null);

  onSave(value: TaskFormValue): void {
    const current = this.task();
    if (!current) return;

    this.saving.set(true);
    this.error.set(null);

    // Nouvel objet : la tâche reçue n'est jamais modifiée directement
    this.taskService
      .updateTask(current.id, { id: current.id, ...value })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: saved => {
          this.notifications.show(`Tâche « ${saved.title} » modifiée`, 'success');
          this.router.navigate(['/projects', Number(this.id())]); // retour au détail
        },
        error: () => this.error.set('Échec de la modification de la tâche.'),
      });
  }

  onCancel(): void {
    this.router.navigate(['/projects', Number(this.id())]);
  }
}
