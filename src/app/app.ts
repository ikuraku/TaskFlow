import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { RecentSidebar } from './shared/components/recent-sidebar/recent-sidebar';
import { ToastContainer } from './shared/components/toast-container/toast-container';
import { FavoritesService } from './core/services/favorites.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, RecentSidebar, ToastContainer],
  templateUrl: './app.html'
})
export class App {
  favorites = inject(FavoritesService);
  themeService = inject(ThemeService);
}
