import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Project } from '../../models/project.model';
import { ProjectTaskDelete, ProjectTaskStatusChange, TaskFilter } from '../../models/task.model';
import { User } from '../../../users/models/user.model';
import { ProjectCard } from '../project-card/project-card';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [ProjectCard, RouterLink],
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private notifications = inject(NotificationService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loading = this.projectService.loading;
  error = this.projectService.error;

  // Query param ?q=... reçu directement dans un input()
  q = input<string | undefined>(undefined);
  searchTerm = computed(() => this.q() ?? '');

  projects = signal<Project[]>([]);
  users = signal<User[]>([]);

  statusFilter = signal<TaskFilter>('Toutes');
  readonly filterOptions: { value: TaskFilter; label: string }[] = [
    { value: 'Toutes', label: 'Toutes' },
    { value: 'En cours', label: 'En cours' },
    { value: 'Terminé', label: 'Terminées' },
  ];

  filteredProjects = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.projects();
    return this.projects().filter(
      p => p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)
    );
  });

  totalTasks = computed(() =>
    this.filteredProjects().reduce((sum, p) => sum + p.tasks.length, 0)
  );

  doneTasks = computed(() =>
    this.filteredProjects().reduce(
      (sum, p) => sum + p.tasks.filter(t => t.status === 'Terminé').length,
      0
    )
  );

  ngOnInit(): void {
    this.projectService.getProjects().subscribe(projects => this.projects.set(projects));
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  // La recherche est écrite dans l'URL : /projects?q=site
  onSearch(event: Event): void {
    this.setQuery((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.setQuery('');
  }

  private setQuery(value: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: value.trim() ? value : null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  setFilter(filter: TaskFilter): void {
    this.statusFilter.set(filter);
  }

  private saveTasks(projectId: number): void {
    const project = this.projects().find(p => p.id === projectId);
    if (!project) return;
    this.projectService.updateTasks(projectId, project.tasks).subscribe({
      error: () => this.notifications.show('Échec de la sauvegarde sur le serveur', 'error'),
    });
  }

  onTaskStatusChange(change: ProjectTaskStatusChange): void {
    this.projects.update(projects =>
      projects.map(project =>
        project.id !== change.projectId
          ? project
          : {
            ...project,
            tasks: project.tasks.map(task =>
              task.id === change.taskId ? { ...task, status: change.status } : task
            ),
          }
      )
    );
    this.saveTasks(change.projectId);
    this.notifications.show(`Statut mis à jour : ${change.status}`, 'success');
  }

  onTaskDelete(change: ProjectTaskDelete): void {
    this.projects.update(projects =>
      projects.map(project =>
        project.id !== change.projectId
          ? project
          : { ...project, tasks: project.tasks.filter(task => task.id !== change.taskId) }
      )
    );
    this.saveTasks(change.projectId);
    this.notifications.show('Tâche supprimée', 'info');
  }
}
