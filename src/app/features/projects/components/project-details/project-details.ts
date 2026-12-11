import {
  Component, OnInit, computed, effect, inject, input, linkedSignal, signal, untracked,
} from '@angular/core';
import { CurrencyPipe, DatePipe, PercentPipe } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Project } from '../../models/project.model';
import { Task, TaskStatusChange } from '../../models/task.model';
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
  imports: [RouterLink, RouterOutlet, DatePipe, CurrencyPipe, PercentPipe, TaskList, TaskStatusBadge],
  templateUrl: './project-details.html',
})
export class ProjectDetails implements OnInit {
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private recentProjects = inject(RecentProjectsService);
  private notifications = inject(NotificationService);

  // Fourni par le resolver (resolve: { project: projectResolver })
  project = input.required<Project>();

  // Copie locale des tâches, réinitialisée quand le resolver fournit un nouveau projet
  tasks = linkedSignal<Task[]>(() => this.project().tasks);

  users = signal<User[]>([]);

  doneCount = computed(() => this.tasks().filter(t => t.status === 'Terminé').length);

  completionRate = computed(() => {
    const total = this.tasks().length;
    return total === 0 ? 0 : this.doneCount() / total;
  });

  constructor() {
    // Alimente la barre « Récents » à chaque projet affiché
    effect(() => {
      const p = this.project();
      untracked(() => this.recentProjects.add(p));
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

  // Mise à jour immuable, puis sauvegarde sur le serveur
  private updateTasks(change: (tasks: Task[]) => Task[]): void {
    const tasks = change(this.tasks());
    this.tasks.set(tasks);

    this.projectService.updateTasks(this.project().id, tasks).subscribe({
      error: () => this.notifications.show('Échec de la sauvegarde sur le serveur', 'error'),
    });
  }
}
