import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { Project } from '../../models/project.model';
import {
  ProjectTaskDelete, ProjectTaskEdit, ProjectTaskStatusChange, Task, TaskFilter, TaskStatusChange,
} from '../../models/task.model';
import { User } from '../../../users/models/user.model';
import { ProjectCard } from '../project-card/project-card';
import { TaskList } from '../task-list/task-list';
import { ProjectForm, ProjectFormValue } from '../project-form/project-form';
import { TaskForm, TaskFormValue } from '../../../tasks/components/task-form/task-form';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskService } from '../../../../core/services/task.service';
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
  private taskService = inject(TaskService);
  private userService = inject(UserService);
  private recentProjects = inject(RecentProjectsService);
  private notifications = inject(NotificationService);

  loading = this.projectService.loading;
  error = this.projectService.error;

  projects = signal<Project[]>([]);
  users = signal<User[]>([]);
  searchTerm = signal('');
  selectedProjectId = signal<number | null>(null);

  // Partie 6 : état d'enregistrement et message d'erreur des formulaires
  saving = signal(false);
  formError = signal<string | null>(null);

  // Formulaire de projet
  formOpen = signal(false);
  editingId = signal<number | null>(null);

  editingProject = computed(() => {
    const id = this.editingId();
    return id === null ? null : this.projects().find(p => p.id === id) ?? null;
  });

  // Formulaire de tâche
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

  // ===== Projet : création et modification =====

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.formOpen.set(true);
  }

  openEdit(project: Project): void {
    this.editingId.set(project.id);
    this.formError.set(null);
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.formError.set(null);
  }

  onFormSave(data: ProjectFormValue): void {
    const editingId = this.editingId();
    this.saving.set(true);
    this.formError.set(null);

    if (editingId === null) {
      // Création : identifiant = plus grand identifiant + 1
      const id = Math.max(0, ...this.projects().map(p => p.id)) + 1;
      const newProject: Project = { id, ...data, tasks: [] };

      this.projectService
        .addProject(newProject)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: created => {
            this.projects.update(list => [...list, created]);
            this.notifications.show(`Projet « ${created.name} » ajouté`, 'success');
            this.closeForm();
          },
          error: () => {
            this.formError.set('Échec de la création du projet. Le serveur est-il lancé ?');
            this.notifications.show('Échec de la création du projet', 'error');
          },
        });
    } else {
      const current = this.projects().find(p => p.id === editingId);
      if (!current) {
        this.saving.set(false);
        return;
      }
      // Nouvel objet : l'original reçu en entrée n'est jamais modifié
      const updated: Project = { ...current, ...data };

      this.projectService
        .updateProject(editingId, updated)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: saved => {
            this.projects.update(list => list.map(p => (p.id === editingId ? saved : p)));
            this.notifications.show(`Projet « ${saved.name} » modifié`, 'success');
            this.closeForm();
          },
          error: () => {
            this.formError.set('Échec de la modification du projet.');
            this.notifications.show('Échec de la modification du projet', 'error');
          },
        });
    }
  }

  // ===== Tâche : ajout et modification =====

  openTaskCreate(): void {
    this.editingTaskId.set(null);
    this.formError.set(null);
    this.taskFormOpen.set(true);
  }

  openTaskEdit(taskId: number): void {
    this.editingTaskId.set(taskId);
    this.formError.set(null);
    this.taskFormOpen.set(true);
  }

  closeTaskForm(): void {
    this.taskFormOpen.set(false);
    this.editingTaskId.set(null);
    this.formError.set(null);
  }

  // Bouton « Ajouter une tâche » de la carte : on sélectionne ce projet, puis on ouvre le formulaire
  onCardAddTask(project: Project): void {
    this.selectedProjectId.set(project.id);
    this.recentProjects.add(project);
    this.openTaskCreate();
    this.scrollToDetail();
  }

  // Bouton « Modifier » d'une tâche affichée dans une carte
  onCardEditTask(edit: ProjectTaskEdit): void {
    const project = this.projects().find(p => p.id === edit.projectId);
    if (!project) return;
    this.selectedProjectId.set(project.id);
    this.recentProjects.add(project);
    this.openTaskEdit(edit.taskId);
    this.scrollToDetail();
  }

  onTaskFormSave(value: TaskFormValue): void {
    const projectId = this.selectedProjectId();
    if (projectId === null) return;

    const editingTaskId = this.editingTaskId();
    this.saving.set(true);
    this.formError.set(null);

    if (editingTaskId === null) {
      // Les identifiants de tâches sont uniques dans tous les projets
      const nextId = Math.max(0, ...this.projects().flatMap(p => p.tasks.map(t => t.id))) + 1;
      const task: Task = { id: nextId, ...value };

      this.taskService
        .addTask(projectId, task)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: created => {
            this.projects.update(projects =>
              projects.map(p =>
                p.id !== projectId ? p : { ...p, tasks: [...p.tasks, created] }
              )
            );
            this.notifications.show(`Tâche « ${created.title} » ajoutée`, 'success');
            this.closeTaskForm();
          },
          error: () => {
            this.formError.set("Échec de l'ajout de la tâche.");
            this.notifications.show("Échec de l'ajout de la tâche", 'error');
          },
        });
    } else {
      const task: Task = { id: editingTaskId, ...value };

      this.taskService
        .updateTask(editingTaskId, task)
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: saved => {
            this.projects.update(projects =>
              projects.map(p =>
                p.id !== projectId
                  ? p
                  : { ...p, tasks: p.tasks.map(t => (t.id === saved.id ? saved : t)) }
              )
            );
            this.notifications.show(`Tâche « ${saved.title} » modifiée`, 'success');
            this.closeTaskForm();
          },
          error: () => {
            this.formError.set('Échec de la modification de la tâche.');
            this.notifications.show('Échec de la modification de la tâche', 'error');
          },
        });
    }
  }

  // Fait défiler la page jusqu'au panneau de détail, où s'affiche le formulaire de tâche
  private scrollToDetail(): void {
    setTimeout(() =>
      document.getElementById('project-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    );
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
    this.closeTaskForm();
    if (isOpening) {
      this.recentProjects.add(project);
    }
  }

  closeDetail(): void {
    this.selectedProjectId.set(null);
    this.closeTaskForm();
  }

  // ===== Statut et suppression de tâches =====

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
