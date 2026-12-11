import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-4xl p-6">
      <h1 class="mb-6 text-3xl font-bold text-gray-900">Administration</h1>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <a routerLink="/admin/projects"
           class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md">
          <h2 class="text-lg font-bold text-indigo-700">Gérer les projets</h2>
          <p class="mt-1 text-sm text-gray-600">Vue d'ensemble de tous les projets.</p>
        </a>

        <a routerLink="/admin/users"
           class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md">
          <h2 class="text-lg font-bold text-indigo-700">Gérer les utilisateurs</h2>
          <p class="mt-1 text-sm text-gray-600">Liste de tous les utilisateurs.</p>
        </a>
      </div>
    </section>
  `,
})
export class AdminDashboard {}
