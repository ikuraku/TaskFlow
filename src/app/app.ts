import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel, NavigationEnd, NavigationError, NavigationStart,
  Router, RouterLink, RouterLinkActive, RouterOutlet,
} from '@angular/router';

import { RecentSidebar } from './shared/components/recent-sidebar/recent-sidebar';
import { ToastContainer } from './shared/components/toast-container/toast-container';
import { FavoritesService } from './core/services/favorites.service';
import { ThemeService } from './core/services/theme.service';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, RecentSidebar, ToastContainer],
  templateUrl: './app.html'
})
export class App {
  favorites = inject(FavoritesService);
  themeService = inject(ThemeService);
  auth = inject(AuthService);
  private router = inject(Router);

  navigating = signal(false);

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationStart) {
        this.navigating.set(true);
      } else if (event instanceof NavigationEnd) {
        this.navigating.set(false);
        console.log('Navigation réussie :', event.urlAfterRedirects);
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        this.navigating.set(false);
      }
    });
  }
}
