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

  // 5.1 : POST d'un nouveau projet
  addProject(project: Project): Observable<Project> {
    return this.http.post<Project>(this.apiUrl, project).pipe(
      catchError(err => {
        console.error('addProject a échoué', err);
        return throwError(() => err);
      })
    );
  }

  // 5.1 : PATCH d'un projet existant
  updateProject(id: number, project: Project): Observable<Project> {
    return this.http.patch<Project>(`${this.apiUrl}/${id}`, project).pipe(
      catchError(err => {
        console.error('updateProject a échoué', err);
        return throwError(() => err);
      })
    );
  }

  // Changement de statut et suppression de tâches
  updateTasks(projectId: number, tasks: Task[]): Observable<Project> {
    return this.http.patch<Project>(`${this.apiUrl}/${projectId}`, { tasks }).pipe(
      catchError(err => {
        this.error.set('Échec de la sauvegarde sur le serveur.');
        return throwError(() => err);
      })
    );
  }
}
