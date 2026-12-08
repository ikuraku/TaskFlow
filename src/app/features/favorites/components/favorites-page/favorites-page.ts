import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Project } from '../../../projects/models/project.model';
import { ProjectService } from '../../../../core/services/project.service';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { TaskStatusBadge } from '../../../../shared/components/task-status-badge/task-status-badge';

@Component({
  selector: 'app-favorites-page',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, TaskStatusBadge],
  templateUrl: './favorites-page.html',
})
export class FavoritesPage implements OnInit {
  private projectService = inject(ProjectService);
  favorites = inject(FavoritesService);

  projects = signal<Project[]>([]);

  // Se met à jour tout seul quand on retire un favori
  favoriteProjects = computed(() =>
    this.projects().filter(p => this.favorites.isFavorite(p.id))
  );

  ngOnInit(): void {
    this.projectService.getProjects().subscribe(projects => this.projects.set(projects));
  }
}
