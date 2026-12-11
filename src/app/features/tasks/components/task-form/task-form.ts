import { Component, OnInit, computed, effect, inject, input, output, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Task, TaskPriority, TaskStatus } from '../../../projects/models/task.model';
import { User } from '../../../users/models/user.model';
import { UserService } from '../../../../core/services/user.service';
import {
  doneNeedsDueDate, dueDateNotPast, notBlank,
} from '../../../../shared/validators/task.validators';

// Données validées envoyées au parent (sans l'identifiant, géré par le parent)
export type TaskFormValue = Omit<Task, 'id'>;

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule, NgClass],
  templateUrl: './task-form.html',
})
export class TaskForm implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  // Mode modification : le parent passe une tâche. Mode création : null.
  task = input<Task | null>(null);
  saving = input(false);
  errorMessage = input<string | null>(null);

  save = output<TaskFormValue>();
  cancel = output<void>();

  isEdit = computed(() => this.task() !== null);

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

  // FormGroup construit avec FormBuilder
  form = this.fb.nonNullable.group(
    {
      title: [this.defaults.title, [Validators.required, Validators.minLength(3), notBlank()]],
      description: [this.defaults.description, [Validators.maxLength(200)]],
      priority: [this.defaults.priority, [Validators.required]],
      status: [this.defaults.status, [Validators.required]],
      dueDate: [
        this.defaults.dueDate,
        [Validators.required, dueDateNotPast(() => this.task()?.dueDate)],
      ],
      assigneeId: [this.defaults.assigneeId], // facultatif
    },
    // Validation de groupe
    { validators: [doneNeedsDueDate] }
  );

  constructor() {
    // En modification, patchValue() préremplit le formulaire
    effect(() => {
      const t = this.task();
      if (t) {
        this.fillFrom(t);
      } else {
        this.form.reset(this.defaults);
      }
    });
  }

  ngOnInit(): void {
    // La liste des utilisateurs vient du UserService
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  // Raccourci pour le template : f.title, f.description...
  get f() {
    return this.form.controls;
  }

  isInvalid(control: AbstractControl): boolean {
    return control.invalid && control.touched;
  }

  // Rouge si invalide, vert si valide (champ touché), gris sinon
  fieldClass(control: AbstractControl): string {
    if (control.invalid && control.touched) return 'border-red-500';
    if (control.valid && control.touched) return 'border-green-500';
    return 'border-gray-300';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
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

    // Le parent (la page) enregistre, puis revient au détail du projet
    this.save.emit(value);
  }

  // Création : formulaire vide. Modification : valeurs d'origine de la tâche.
  onReset(): void {
    const t = this.task();
    if (t) {
      this.fillFrom(t);
    } else {
      this.form.reset(this.defaults);
    }
  }

  private fillFrom(t: Task): void {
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
  }
}
