import { Component, input, output } from '@angular/core';

export type AppView = 'task' | 'user';

@Component({
  selector: 'app-view-toggle',
  standalone: true,
  templateUrl: './view-toggle.html',
})
export class ViewToggle {
  currentView = input<AppView>('task');
  viewChange = output<AppView>();

  select(view: AppView): void {
    this.viewChange.emit(view);
  }
}
