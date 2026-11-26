import { Component, OnInit, computed, effect, inject, input, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Task, TaskPriority, TaskStatus } from '../../../projects/models/task.model';
import { User } from '../../../users/models/user.model';
import { UserService } from '../../../../core/services/user.service';

// Données validées envoyées au parent (sans l'identifiant, géré par le parent)
export type TaskFormValue = Omit<Task, 'id'>;

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './task-form.html',
})
export class TaskForm implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  // Mode modification : le parent passe une tâche. Mode création : null.
  task = input<Task | null>(null);

  save = output<TaskFormValue>();
  cancel = output<void>();

  isEdit = computed(() => this.task() !== null);

  // Listes des select
  readonly priorities: TaskPriority[] = ['Haute', 'Moyenne', 'Basse'];
  readonly statuses: TaskStatus[] = ['En attente', 'En cours', 'Terminé'];
  users = signal<User[]>([]);

  // Valeurs par défaut du formulaire
  private readonly defaults = {
    title: '',
    description: '',
    priority: 'Moyenne' as TaskPriority,
    status: 'En attente' as TaskStatus,
    dueDate: '',
    assigneeId: null as number | null,
  };

  // Partie 2.1 et 2.2 : FormGroup construit avec FormBuilder
  // Partie 2.3 : validateurs
  form = this.fb.nonNullable.group({
    title: [this.defaults.title, [Validators.required, Validators.minLength(3)]],
    description: [this.defaults.description, [Validators.maxLength(200)]],
    priority: [this.defaults.priority, [Validators.required]],
    status: [this.defaults.status, [Validators.required]],
    dueDate: [this.defaults.dueDate, [Validators.required]],
    assigneeId: [this.defaults.assigneeId], // facultatif
  });

  constructor() {
    // Partie 2.6 : en modification, patchValue() préremplit le formulaire
    effect(() => {
      const t = this.task();
      if (t) {
        this.form.patchValue({
          title: t.title,
          description: t.description ?? '',
          priority: t.priority,
          status: t.status,
          dueDate: t.dueDate ?? '',
          assigneeId: t.assigneeId ?? null,
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
      } else {
        this.form.reset(this.defaults);
      }
    });
  }

  ngOnInit(): void {
    // Partie 2.1 : la liste des utilisateurs vient du UserService
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  // Raccourci pour le template : f.title, f.description...
  get f() {
    return this.form.controls;
  }

  // Partie 2.4 : un champ est en erreur s'il est invalide ET touché
  isInvalid(control: AbstractControl): boolean {
    return control.invalid && control.touched;
  }

  // Partie 2.5
  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // fait apparaître toutes les erreurs
      return;
    }

    const raw = this.form.getRawValue();
    console.log('Données du formulaire :', raw);

    const value: TaskFormValue = {
      title: raw.title.trim(),
      description: raw.description.trim() || undefined,
      priority: raw.priority,
      status: raw.status,
      dueDate: raw.dueDate,
      assigneeId: raw.assigneeId ?? undefined,
    };

    this.save.emit(value);

    // Après un ajout réussi, on vide le formulaire
    if (!this.isEdit()) {
      this.onReset();
    }
  }

  // Création : formulaire vide. Modification : valeurs d'origine de la tâche.
  onReset(): void {
    const t = this.task();
    if (t) {
      this.form.patchValue({
        title: t.title,
        description: t.description ?? '',
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate ?? '',
        assigneeId: t.assigneeId ?? null,
      });
      this.form.markAsPristine();
      this.form.markAsUntouched();
    } else {
      this.form.reset(this.defaults);
    }
  }
}
