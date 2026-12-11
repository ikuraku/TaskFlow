import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { Project } from '../../features/projects/models/project.model';
import { Task } from '../../features/projects/models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/projects';

  // Dans db.json, les tâches sont DANS les projets : il n'existe pas de route /tasks.
  // On lit le projet, on ajoute la tâche à son tableau `tasks`, puis on enregistre.
  addTask(projectId: number, task: Task): Observable<Task> {
    return this.http.get<Project>(`${this.apiUrl}/${projectId}`).pipe(
      switchMap(project =>
        this.http.patch<Project>(`${this.apiUrl}/${projectId}`, {
          tasks: [...project.tasks, task],
        })
      ),
      map(() => task),
      catchError(err => {
        console.error('addTask a échoué', err);
        return throwError(() => err);
      })
    );
  }

  // Retrouve le projet qui contient la tâche, la remplace, puis enregistre
  // (les identifiants de tâches sont uniques dans tous les projets)
  updateTask(id: number, task: Task): Observable<Task> {
    return this.http.get<Project[]>(this.apiUrl).pipe(
      map(projects => projects.find(p => p.tasks.some(t => t.id === id))),
      switchMap(project => {
        if (!project) {
          return throwError(() => new Error(`Tâche ${id} introuvable`));
        }
        const tasks = project.tasks.map(t => (t.id === id ? task : t));
        return this.http.patch<Project>(`${this.apiUrl}/${project.id}`, { tasks });
      }),
      map(() => task),
      catchError(err => {
        console.error('updateTask a échoué', err);
        return throwError(() => err);
      })
    );
  }
}
