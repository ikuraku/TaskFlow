import { Component, OnInit, computed, effect, inject, input, output, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Task, TaskPriority, TaskStatus } from '../../../projects/models/task.model';
import { User } from '../../../users/models/user.model';
import { UserService } from '../../../../core/services/user.service';
import {
  doneNeedsDueDate, dueDateNotPast, notBlank,
} from '../../../../shared/validators/task.validators';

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

  task = input<Task | null>(null);
  saving = input(false);
  errorMessage = input<string | null>(null);

  save = output<TaskFormValue>();
  cancel = output<void>();

  isEdit = computed(() => this.task() !== null);

  readonly priorities: TaskPriority[] = ['Haute', 'Moyenne', 'Basse'];
  readonly statuses: TaskStatus[] = ['En attente', 'En cours', 'Terminé'];
  users = signal<User[]>([]);

  private readonly defaults = {
    title: '',
    description: '',
    priority: 'Moyenne' as TaskPriority,
    status: 'En attente' as TaskStatus,
    dueDate: '',
    assigneeId: null as number | null,
  };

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
      assigneeId: [this.defaults.assigneeId],
    },
    // 3.3 : validation de groupe
    { validators: [doneNeedsDueDate] }
  );

  constructor() {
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
    this.userService.getUsers().subscribe(users => this.users.set(users));
  }

  get f() {
    return this.form.controls;
  }

  isInvalid(control: AbstractControl): boolean {
    return control.invalid && control.touched;
  }

  // Partie 6 : rouge si invalide, vert si valide (champ touché), gris sinon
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

    // Le parent ferme le formulaire une fois l'enregistrement réussi
    this.save.emit(value);
  }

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
