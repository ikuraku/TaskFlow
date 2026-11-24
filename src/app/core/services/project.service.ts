import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, defer, finalize, of, throwError } from 'rxjs';
import { Project } from '../../features/projects/models/project.model';
import { Task } from '../../features/projects/models/task.model';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  readonly id = Math.random().toString(36).slice(2, 8);

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/projects';

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    console.log('ProjectService créé, id =', this.id);
  }

  getProjects(): Observable<Project[]> {
    return defer(() => {
      this.loading.set(true);
      this.error.set(null);

      return this.http.get<Project[]>(this.apiUrl).pipe(
        catchError(() => {
          this.error.set('Impossible de charger les projets. Le serveur (npm run api) est-il lancé ?');
          return of([] as Project[]);
        }),
        finalize(() => this.loading.set(false))
      );
    });
  }

  getProjectById(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.apiUrl}/${id}`);
  }

  // Création : POST d'un nouveau projet
  createProject(project: Project): Observable<Project> {
    return this.http.post<Project>(this.apiUrl, project).pipe(
      catchError(err => {
        this.error.set('Échec de la création du projet.');
        return throwError(() => err);
      })
    );
  }

  // Modification : PATCH des champs modifiés (les tâches ne sont pas touchées)
  updateProject(id: number, changes: Partial<Project>): Observable<Project> {
    return this.http.patch<Project>(`${this.apiUrl}/${id}`, changes).pipe(
      catchError(err => {
        this.error.set('Échec de la modification du projet.');
        return throwError(() => err);
      })
    );
  }

  updateTasks(projectId: number, tasks: Task[]): Observable<Project> {
    return this.http.patch<Project>(`${this.apiUrl}/${projectId}`, { tasks }).pipe(
      catchError(err => {
        this.error.set('Échec de la sauvegarde sur le serveur.');
        return throwError(() => err);
      })
    );
  }
}
