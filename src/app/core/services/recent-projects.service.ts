import { Injectable, signal } from '@angular/core';
import { Project } from '../../features/projects/models/project.model';

export interface RecentProject {
  id: number;
  name: string;
  viewedAt: string; // date ISO de la dernière consultation
}

const STORAGE_KEY = 'taskflow.recent';
const MAX_RECENT = 5;

@Injectable({ providedIn: 'root' })
export class RecentProjectsService {
  // Derniers projets consultés, le plus récent en premier
  readonly recentProjects = signal<RecentProject[]>(this.load());

  // Appelé à l'ouverture d'un projet : sans doublon, 5 maximum
  add(project: Project): void {
    const entry: RecentProject = {
      id: project.id,
      name: project.name,
      viewedAt: new Date().toISOString(),
    };
    this.recentProjects.update(list =>
      [entry, ...list.filter(p => p.id !== project.id)].slice(0, MAX_RECENT)
    );
    this.save();
  }

  clear(): void {
    this.recentProjects.set([]);
    this.save();
  }

  private load(): RecentProject[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) return [];
      return data.slice(0, MAX_RECENT).map(p => ({
        ...p,
        viewedAt: p.viewedAt ?? new Date().toISOString(),
      }));
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.recentProjects()));
    } catch {
      // stockage indisponible : la liste reste en mémoire
    }
  }
}
