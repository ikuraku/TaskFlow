import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Project } from '../../models/project.model';
import {
  ProjectTaskDelete, ProjectTaskStatusChange, TaskFilter, TaskStatusChange,
} from '../../models/task.model';
import { User } from '../../../users/models/user.model';
import { ProjectCard } from '../project-card/project-card';
import { TaskList } from '../task-list/task-list';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [ProjectCard, TaskList],
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private recentProjects = inject(RecentProjectsService);   // Bonus
  private notifications = inject(NotificationService);      // Bonus

  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  searchTerm = signal('');
  selectedProjectId = signal<number | null>(null);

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

  selectedProject = computed(
    () => this.filteredProjects().find(p => p.id === this.selectedProjectId()) ?? null
  );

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
    console.log('ProjectList utilise ProjectService id =', this.projectService.id);
    console.log('ProjectList utilise UserService id =', this.userService.id);

    this.projectService.getProjects().subscribe(projects => this.projects.set(projects));
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  private saveTasks(projectId: number): void {
    const project = this.projects().find(p => p.id === projectId);
    if (!project) return;
    this.projectService.updateTasks(projectId, project.tasks).subscribe({
      error: () => this.notifications.show('Échec de la sauvegarde sur le serveur', 'error'), // Bonus
    });
  }

  onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  setFilter(filter: TaskFilter): void {
    this.statusFilter.set(filter);
  }

  // Bonus : on enregistre le projet seulement à l'ouverture, pas à la fermeture
  selectProject(project: Project): void {
    const isOpening = this.selectedProjectId() !== project.id;
    this.selectedProjectId.set(isOpening ? project.id : null);
    if (isOpening) {
      this.recentProjects.add(project);
    }
  }

  closeDetail(): void {
    this.selectedProjectId.set(null);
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
    this.notifications.show(`Statut mis à jour : ${change.status}`, 'success'); // Bonus
  }

  onDetailStatusChange(change: TaskStatusChange): void {
    const projectId = this.selectedProjectId();
    if (projectId === null) return;
    this.onTaskStatusChange({ projectId, ...change });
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
    this.notifications.show('Tâche supprimée', 'info'); // Bonus
  }

  onDetailDelete(taskId: number): void {
    const projectId = this.selectedProjectId();
    if (projectId === null) return;
    this.onTaskDelete({ projectId, taskId });
  }
}
