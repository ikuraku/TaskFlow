import { Component, inject } from '@angular/core';

import { ViewToggle }
  from './shared/components/view-toggle/view-toggle';

import { ProjectList }
  from './features/projects/components/project-list/project-list';

import { UserList }
  from './features/users/components/user-list/user-list';

import { RecentSidebar }
  from './shared/components/recent-sidebar/recent-sidebar';

import { ToastContainer }
  from './shared/components/toast-container/toast-container';

import { FavoritesService }
  from './core/services/favorites.service';

import { ThemeService }
  from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    ViewToggle,
    ProjectList,
    UserList,
    RecentSidebar,
    ToastContainer
  ],
  templateUrl: './app.html'
})
export class App {

  favorites = inject(FavoritesService);
  themeService = inject(ThemeService);

  currentView: 'task' | 'user' = 'task';

  changeView(view: 'task' | 'user'): void {
    this.currentView = view;
  }
}
