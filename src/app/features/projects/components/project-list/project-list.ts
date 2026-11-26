import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Project } from '../../models/project.model';
import {
  ProjectTaskDelete, ProjectTaskStatusChange, TaskFilter, TaskStatusChange,
} from '../../models/task.model';
import { User } from '../../../users/models/user.model';
import { ProjectCard } from '../project-card/project-card';
import { TaskList } from '../task-list/task-list';
import { ProjectForm, ProjectFormValue } from '../project-form/project-form';
import { TaskForm, TaskFormValue } from '../../../tasks/components/task-form/task-form';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [ProjectCard, TaskList, ProjectForm, TaskForm],
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  private projectService = inject(ProjectService);
  private userService = inject(UserService);
  private recentProjects = inject(RecentProjectsService);
  private notifications = inject(NotificationService);

  loading = this.projectService.loading;
  error = this.projectService.error;

  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  searchTerm = signal('');
  selectedProjectId = signal<number | null>(null);

  // Formulaire de projet (TP6 partie 1)
  formOpen = signal(false);
  editingId = signal<number | null>(null);

  editingProject = computed(() => {
    const id = this.editingId();
    return id === null ? null : this.projects().find(p => p.id === id) ?? null;
  });

  // Formulaire de tâche (TP6 partie 2) : dans le panneau de détail du projet
  taskFormOpen = signal(false);
  editingTaskId = signal<number | null>(null);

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

  // Tâche en cours de modification dans le projet sélectionné
  editingTask = computed(() => {
    const id = this.editingTaskId();
    if (id === null) return null;
    return this.selectedProject()?.tasks.find(t => t.id === id) ?? null;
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
    console.log('ProjectList utilise ProjectService id =', this.projectService.id);
    console.log('ProjectList utilise UserService id =', this.userService.id);

    this.projectService.getProjects().subscribe(projects => this.projects.set(projects));
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  // ===== Formulaire de projet =====

  openCreate(): void {
    this.editingId.set(null);
    this.formOpen.set(true);
  }

  openEdit(project: Project): void {
    this.editingId.set(project.id);
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  onFormSave(data: ProjectFormValue): void {
    const editingId = this.editingId();

    if (editingId === null) {
      const id = Math.max(0, ...this.projects().map(p => p.id)) + 1;
      const newProject: Project = { id, ...data, tasks: [] };

      this.projectService.createProject(newProject).subscribe({
        next: created => {
          this.projects.update(list => [...list, created]);
          this.notifications.show(`Projet « ${created.name} » ajouté`, 'success');
          this.closeForm();
        },
        error: () => this.notifications.show('Échec de la création du projet', 'error'),
      });
    } else {
      this.projectService.updateProject(editingId, data).subscribe({
        next: () => {
          this.projects.update(list =>
            list.map(p => (p.id === editingId ? { ...p, ...data } : p))
          );
          this.notifications.show(`Projet « ${data.name} » modifié`, 'success');
          this.closeForm();
        },
        error: () => this.notifications.show('Échec de la modification du projet', 'error'),
      });
    }
  }

  // ===== Formulaire de tâche : ajout et modification =====

  openTaskCreate(): void {
    this.editingTaskId.set(null);
    this.taskFormOpen.set(true);
  }

  openTaskEdit(taskId: number): void {
    this.editingTaskId.set(taskId);
    this.taskFormOpen.set(true);
  }

  closeTaskForm(): void {
    this.taskFormOpen.set(false);
    this.editingTaskId.set(null);
  }

  // Reçoit les données validées du TaskForm
  onTaskFormSave(value: TaskFormValue): void {
    const projectId = this.selectedProjectId();
    if (projectId === null) return;

    const editingTaskId = this.editingTaskId();

    if (editingTaskId === null) {
      // Les identifiants de tâches sont uniques dans TOUS les projets
      const nextId =
        Math.max(0, ...this.projects().flatMap(p => p.tasks.map(t => t.id))) + 1;

      this.projects.update(projects =>
        projects.map(project =>
          project.id !== projectId
            ? project
            : { ...project, tasks: [...project.tasks, { id: nextId, ...value }] }
        )
      );
      this.notifications.show(`Tâche « ${value.title} » ajoutée`, 'success');
    } else {
      this.projects.update(projects =>
        projects.map(project =>
          project.id !== projectId
            ? project
            : {
              ...project,
              tasks: project.tasks.map(task =>
                task.id === editingTaskId ? { ...task, ...value } : task
              ),
            }
        )
      );
      this.notifications.show(`Tâche « ${value.title} » modifiée`, 'success');
    }

    this.saveTasks(projectId);
    this.closeTaskForm();
  }

  // ===== Recherche, filtre, sélection =====

  private saveTasks(projectId: number): void {
    const project = this.projects().find(p => p.id === projectId);
    if (!project) return;
    this.projectService.updateTasks(projectId, project.tasks).subscribe({
      error: () => this.notifications.show('Échec de la sauvegarde sur le serveur', 'error'),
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

  selectProject(project: Project): void {
    const isOpening = this.selectedProjectId() !== project.id;
    this.selectedProjectId.set(isOpening ? project.id : null);
    this.closeTaskForm(); // le formulaire de tâche appartient au projet affiché
    if (isOpening) {
      this.recentProjects.add(project);
    }
  }

  closeDetail(): void {
    this.selectedProjectId.set(null);
    this.closeTaskForm();
  }

  // ===== Tâches =====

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
    this.notifications.show('Tâche supprimée', 'info');
  }

  onDetailDelete(taskId: number): void {
    const projectId = this.selectedProjectId();
    if (projectId === null) return;
    this.onTaskDelete({ projectId, taskId });
  }
}
