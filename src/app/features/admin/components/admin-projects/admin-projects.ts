import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Project } from '../../../projects/models/project.model';
import { ProjectService } from '../../../../core/services/project.service';

@Component({
  selector: 'app-admin-projects',
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  template: `
    <section class="mx-auto max-w-4xl p-6">
      <a routerLink="/admin" class="text-sm text-indigo-600 hover:underline">← Administration</a>
      <h1 class="mb-4 mt-2 text-2xl font-bold text-gray-900">Projets ({{ projects().length }})</h1>

      <div class="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table class="w-full text-left text-sm">
          <thead class="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th class="p-3">Id</th>
              <th class="p-3">Nom</th>
              <th class="p-3">Statut</th>
              <th class="p-3">Budget</th>
              <th class="p-3">Tâches</th>
            </tr>
          </thead>
          <tbody>
            @for (p of projects(); track p.id) {
              <tr class="border-t border-gray-100">
                <td class="p-3">{{ p.id }}</td>
                <td class="p-3 font-medium">
                  <a [routerLink]="['/projects', p.id]" class="hover:underline">{{ p.name }}</a>
                </td>
                <td class="p-3">{{ p.status }}</td>
                <td class="p-3">{{ p.budget | currency:'TND':'code':'1.2-2' }}</td>
                <td class="p-3">{{ p.tasks.length }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AdminProjects {
  projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });
}
