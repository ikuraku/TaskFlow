import { Component, computed, inject, input, output } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe, KeyValuePipe, PercentPipe, UpperCasePipe } from '@angular/common';
import { Project } from '../../models/project.model';
import {
  ProjectTaskDelete, ProjectTaskEdit, ProjectTaskStatusChange, TaskFilter, TaskStatusChange,
} from '../../models/task.model';
import { User } from '../../../users/models/user.model';
import { TaskList } from '../task-list/task-list';
import { HighlightDirective } from '../../../../shared/directives/highlight.directive';
import { FavoritesService } from '../../../../core/services/favorites.service';

@Component({
  selector: 'app-project-card',
  standalone: true,
  imports: [
    UpperCasePipe, DatePipe, CurrencyPipe, PercentPipe, DecimalPipe, KeyValuePipe,
    HighlightDirective, TaskList,
  ],
  templateUrl: './project-card.html',
})
export class ProjectCard {
  favorites = inject(FavoritesService);

  project = input.required<Project>();
  users = input<User[]>([]);
  statusFilter = input<TaskFilter>('Toutes');

  readonly previewLimit = 3;

  selected = output<Project>();
  taskStatusChange = output<ProjectTaskStatusChange>();
  taskDelete = output<ProjectTaskDelete>();
  // Partie 4 : demandes d'ajout et de modification
  taskAdd = output<Project>();
  projectEdit = output<Project>();
  taskEdit = output<ProjectTaskEdit>();

  doneCount = computed(() => this.project().tasks.filter(t => t.status === 'Terminé').length);

  completionRate = computed(() => {
    const total = this.project().tasks.length;
    return total === 0 ? 0 : this.doneCount() / total;
  });

  averageCost = computed(() => {
    const total = this.project().tasks.length;
    return total === 0 ? 0 : this.project().budget / total;
  });

  tasksByPriority = computed(() => {
    const counts: Record<string, number> = {};
    for (const task of this.project().tasks) {
      counts[task.priority] = (counts[task.priority] ?? 0) + 1;
    }
    return counts;
  });

  filteredCount = computed(() => {
    const filter = this.statusFilter();
    return filter === 'Toutes'
      ? this.project().tasks.length
      : this.project().tasks.filter(t => t.status === filter).length;
  });

  onSelect(): void {
    this.selected.emit(this.project());
  }

  onToggleFavorite(event: Event): void {
    event.stopPropagation();
    this.favorites.toggle(this.project().id);
  }

  onAddTask(event: Event): void {
    event.stopPropagation();
    this.taskAdd.emit(this.project());
  }

  onEditProject(event: Event): void {
    event.stopPropagation();
    this.projectEdit.emit(this.project());
  }

  onTaskEdit(taskId: number): void {
    this.taskEdit.emit({ projectId: this.project().id, taskId });
  }

  onTaskStatusChange(change: TaskStatusChange): void {
    this.taskStatusChange.emit({ projectId: this.project().id, ...change });
  }

  onTaskDelete(taskId: number): void {
    this.taskDelete.emit({ projectId: this.project().id, taskId });
  }
}
