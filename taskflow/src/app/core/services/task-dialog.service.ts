import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface OpenTaskEvent {
  taskId: string;
  boardId: string;
}

@Injectable({
  providedIn: 'root',
})
export class TaskDialogService {
  private openTaskSource = new Subject<OpenTaskEvent>();
  openTask$ = this.openTaskSource.asObservable();

  openTask(event: OpenTaskEvent) {
    this.openTaskSource.next(event);
  }
}
