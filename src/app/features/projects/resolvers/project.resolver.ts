import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Project } from '../models/project.model';
import { ProjectService } from '../../../core/services/project.service';

// Charge le projet AVANT l'affichage de projects/:id.
// S'il n'existe pas, redirige vers la page 404.
export const projectResolver: ResolveFn<Project | RedirectCommand> = route => {
  const projectService = inject(ProjectService);
  const router = inject(Router);
  const id = Number(route.paramMap.get('id'));

  return projectService.getProjectById(id).pipe(
    catchError(() => of(new RedirectCommand(router.parseUrl('/404'))))
  );
};
