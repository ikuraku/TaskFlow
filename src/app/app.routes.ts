import { Routes } from '@angular/router';
import { ProjectList } from './features/projects/components/project-list/project-list';
import { ProjectCreate } from './features/projects/components/project-create/project-create';
import { ProjectDetails } from './features/projects/components/project-details/project-details';
import { ProjectEdit } from './features/projects/components/project-edit/project-edit';
import { UserList } from './features/users/components/user-list/user-list';
import { UserDetails } from './features/users/components/user-details/user-details';
import { FavoritesPage } from './features/favorites/components/favorites-page/favorites-page';

export const routes: Routes = [
  { path: '', redirectTo: 'projects', pathMatch: 'full' },
  { path: 'projects', component: ProjectList },
  { path: 'projects/new', component: ProjectCreate },
  { path: 'projects/:id', component: ProjectDetails },
  { path: 'projects/:id/edit', component: ProjectEdit },
  { path: 'users', component: UserList },
  { path: 'users/:id', component: UserDetails },
  { path: 'favorites', component: FavoritesPage },
];
