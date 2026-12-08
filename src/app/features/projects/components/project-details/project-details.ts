import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe, PercentPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, filter, of, switchMap, tap } from 'rxjs';
import { Project } from '../../models/project.model';
import { TaskStatusChange } from '../../models/task.model';
import { User } from '../../../users/models/user.model';
import { TaskList } from '../task-list/task-list';
import { TaskStatusBadge } from '../../../../shared/components/task-status-badge/task-status-badge';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [RouterLink, DatePipe, CurrencyPipe, PercentPipe, TaskList, TaskStatusBadge],
  templateUrl: './project-details.html',
})
export class ProjectDetails implements OnInit {
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private recentProjects = inject(RecentProjectsService);
  private notifications = inject(NotificationService);

  // Paramètre de route :id, reçu grâce à withComponentInputBinding()
  id = input<string>();

  // undefined = chargement, null = projet introuvable
  project = signal<Project | null | undefined>(undefined);
  users = signal<User[]>([]);

  doneCount = computed(
    () => this.project()?.tasks.filter(t => t.status === 'Terminé').length ?? 0
  );

  completionRate = computed(() => {
    const total = this.project()?.tasks.length ?? 0;
    return total === 0 ? 0 : this.doneCount() / total;
  });

  constructor() {
    // Rechargement à chaque changement d'id dans l'URL
    toObservable(this.id)
      .pipe(
        filter((id): id is string => !!id),
        tap(() => this.project.set(undefined)),
        switchMap(id =>
          this.projectService.getProjectById(Number(id)).pipe(catchError(() => of(null)))
        ),
        takeUntilDestroyed()
      )
      .subscribe(project => {
        this.project.set(project);
        if (project) {
          this.recentProjects.add(project);
        }
      });
  }

  ngOnInit(): void {
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  onStatusChange(change: TaskStatusChange): void {
    this.updateTasks(tasks =>
      tasks.map(t => (t.id === change.taskId ? { ...t, status: change.status } : t))
    );
    this.notifications.show(`Statut mis à jour : ${change.status}`, 'success');
  }

  onDelete(taskId: number): void {
    this.updateTasks(tasks => tasks.filter(t => t.id !== taskId));
    this.notifications.show('Tâche supprimée', 'info');
  }

  // Mise à jour immuable du signal, puis sauvegarde sur le serveur
  private updateTasks(change: (tasks: Project['tasks']) => Project['tasks']): void {
    const current = this.project();
    if (!current) return;

    const tasks = change(current.tasks);
    this.project.set({ ...current, tasks });

    this.projectService.updateTasks(current.id, tasks).subscribe({
      error: () => this.notifications.show('Échec de la sauvegarde sur le serveur', 'error'),
    });
  }
}
