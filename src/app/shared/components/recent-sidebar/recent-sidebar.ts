import { Component, inject } from '@angular/core';
import { RecentProjectsService } from '../../../core/services/recent-projects.service';

@Component({
  selector: 'app-recent-sidebar',
  standalone: true,
  templateUrl: './recent-sidebar.html',
})
export class RecentSidebar {
  recentService = inject(RecentProjectsService);
}
