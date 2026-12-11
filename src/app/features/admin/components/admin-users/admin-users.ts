import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { User } from '../../../users/models/user.model';
import { UserService } from '../../../../core/services/user.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-4xl p-6">
      <a routerLink="/admin" class="text-sm text-indigo-600 hover:underline">← Administration</a>
      <h1 class="mb-4 mt-2 text-2xl font-bold text-gray-900">Utilisateurs ({{ users().length }})</h1>

      <ul class="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white shadow-sm">
        @for (u of users(); track u.id) {
          <li class="flex items-center justify-between p-3 text-sm">
            <span class="font-medium">{{ u.name }}</span>
            <span class="text-gray-500">#{{ u.id }}</span>
          </li>
        }
      </ul>
    </section>
  `,
})
export class AdminUsers {
  users = toSignal(inject(UserService).getUsers(), { initialValue: [] as User[] });
}
