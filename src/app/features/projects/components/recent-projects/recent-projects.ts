import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';

@Component({
  selector: 'app-recent-projects',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './recent-projects.html'
})
export class RecentProjects {
  recentService = inject(RecentProjectsService);
}
