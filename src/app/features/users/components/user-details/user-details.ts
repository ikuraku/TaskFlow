import { Component, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, filter, forkJoin, of, switchMap } from 'rxjs';
import { UserCard } from '../user-card/user-card';
import { UserService } from '../../../../core/services/user.service';
import { ProjectService } from '../../../../core/services/project.service';

@Component({
  selector: 'app-user-details',
  standalone: true,
  imports: [RouterLink, UserCard],
  templateUrl: './user-details.html',
})
export class UserDetails {
  private userService = inject(UserService);
  private projectService = inject(ProjectService);

  id = input<string>();

  // undefined = chargement, null = utilisateur introuvable
  data = toSignal(
    toObservable(this.id).pipe(
      filter((id): id is string => !!id),
      switchMap(id =>
        forkJoin({
          user: this.userService.getUserById(Number(id)),
          projects: this.projectService.getProjects(),
        }).pipe(catchError(() => of(null)))
      )
    )
  );
}
