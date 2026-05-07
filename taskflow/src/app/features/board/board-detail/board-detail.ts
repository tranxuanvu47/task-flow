import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { FirestoreService } from '../../../core/services/firestore';
import { AuthService } from '../../../core/services/auth';
import { Board, Task, UserProfile } from '../../../core/models/interfaces';
import { Observable, Subscription, take } from 'rxjs';
import { AsyncPipe, KeyValuePipe, NgClass, NgFor, NgIf, SlicePipe } from '@angular/common';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';

export const BOARD_COLUMNS = [
  { id: 'todo', title: 'To Do', order: 0, tone: 'todo' as const },
  { id: 'inprogress', title: 'In Progress', order: 1, tone: 'inprogress' as const },
  { id: 'review', title: 'Review', order: 2, tone: 'review' as const },
  { id: 'done', title: 'Done', order: 3, tone: 'done' as const },
];

export const WIP_LIMITS: Record<string, number | null> = {
  inprogress: 5,
  review: 3,
};

@Component({
  selector: 'app-board-detail',
  standalone: false,
  templateUrl: './board-detail.html',
  styleUrl: './board-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardDetail implements OnInit, OnDestroy {
  board: Board | null = null;
  boardId: string = '';
  columns = BOARD_COLUMNS;
  tasks: Task[] = [];
  tasksByColumn: { [key: string]: Task[] } = {};
  users: UserProfile[] = [];
  usersMap: { [uid: string]: UserProfile } = {};
  loading = true;
  currentUserId: string = '';

  showTaskDialog = false;
  taskDialogColumnId: string | null = null;
  savingTask = false;

  taskTitle = '';
  taskDescription = '';
  taskPriority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
  taskAssigneeId = '';
  editingTask: Task | null = null;

  private sub = new Subscription();
  private userSub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private firestore: FirestoreService,
    private auth: AuthService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.boardId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.boardId) {
      this.router.navigate(['/boards']);
      return;
    }

    this.sub.add(
      this.auth.user$.pipe(take(1)).subscribe(user => {
        if (user) this.currentUserId = user.uid;
      })
    );

    this.loadBoardData();

    this.sub.add(
      this.firestore.getBoard(this.boardId).subscribe(b => {
        if (b) {
          this.board = b as Board;
          this.cdr.markForCheck();
        }
      })
    );

    this.userSub.add(
      this.firestore.getUsers().subscribe(users => {
        this.users = users;
        this.usersMap = {};
        users.forEach(u => { this.usersMap[u.uid] = u; });
        this.cdr.markForCheck();
      })
    );
  }

  loadBoardData() {
    this.sub.add(
      this.firestore.getTasks(this.boardId).subscribe({
        next: tasks => {
          this.tasks = tasks;
          this.organizeTasks();
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: err => {
          console.error(err);
          this.snackBar.open('Không tải được task: ' + (err?.message ?? ''), 'Đóng', { duration: 5000 });
          this.loading = false;
          this.cdr.markForCheck();
        },
      })
    );
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
    this.userSub.unsubscribe();
  }

  organizeTasks() {
    this.tasksByColumn = {};
    this.columns.forEach(col => {
      this.tasksByColumn[col.id] = this.tasks
        .filter(t => t.columnId === col.id)
        .sort((a, b) => a.order - b.order);
    });
  }

  trackByTaskId(index: number, task: Task): string {
    return task.id ?? index.toString();
  }

  getUser(uid: string): UserProfile | undefined {
    return this.usersMap[uid];
  }

  getInitials(displayName: string): string {
    if (!displayName) return '?';
    const parts = displayName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  }

  getAvatarColor(uid: string): string {
    const colors = [
      '#0052CC', '#6554C0', '#00875A', '#FF5630', '#FFAB00',
      '#36B37E', '#00B8D9', '#403294', '#172B4D', '#BF2600',
    ];
    let hash = 0;
    for (let i = 0; i < uid.length; i++) {
      hash = uid.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length] ?? '#0052CC';
  }

  getWipLimit(columnId: string): number | null {
    return WIP_LIMITS[columnId] ?? null;
  }

  isOverWipLimit(columnId: string): boolean {
    const limit = this.getWipLimit(columnId);
    if (!limit) return false;
    const count = this.tasksByColumn[columnId]?.length ?? 0;
    return count >= limit;
  }

  openAddTask(columnId: string) {
    this.taskTitle = '';
    this.taskDescription = '';
    this.taskPriority = 'Medium';
    this.taskAssigneeId = '';
    this.editingTask = null;
    this.taskDialogColumnId = columnId;
    this.showTaskDialog = true;
    this.cdr.markForCheck();
  }

  async saveTask() {
    if (this.savingTask) return;

    const columnId = this.editingTask?.columnId ?? this.taskDialogColumnId;
    if (!columnId) {
      this.snackBar.open('Thiếu cột đích', 'Đóng', { duration: 3000 });
      return;
    }

    if (!this.taskTitle.trim()) {
      this.snackBar.open('Vui lòng nhập tên task', 'Đóng', { duration: 3000 });
      return;
    }

    this.savingTask = true;
    this.cdr.markForCheck();

    try {
      if (this.editingTask?.id) {
        await this.firestore.updateTask(this.editingTask.id, {
          title: this.taskTitle.trim(),
          description: this.taskDescription,
          priority: this.taskPriority,
          assigneeId: this.taskAssigneeId,
        });
        this.snackBar.open('Cập nhật task thành công!', 'Đóng', { duration: 3000 });
      } else {
        await this.firestore.addTask({
          boardId: this.boardId,
          columnId,
          title: this.taskTitle.trim(),
          description: this.taskDescription,
          priority: this.taskPriority,
          assigneeId: this.taskAssigneeId,
          reporterId: this.currentUserId,
          order: this.tasksByColumn[columnId]?.length || 0,
        });
        this.snackBar.open('Tạo task thành công!', 'Đóng', { duration: 3000 });
      }
      this.showTaskDialog = false;
      this.editingTask = null;
      this.taskDialogColumnId = null;
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    } finally {
      this.savingTask = false;
      this.cdr.markForCheck();
    }
  }

  editTask(task: Task) {
    this.editingTask = task;
    this.taskDialogColumnId = task.columnId;
    this.taskTitle = task.title;
    this.taskDescription = task.description || '';
    this.taskPriority = task.priority;
    this.taskAssigneeId = task.assigneeId || '';
    this.showTaskDialog = true;
    this.cdr.markForCheck();
  }

  async deleteTask(task: Task) {
    if (!task.id) return;
    const confirmed = confirm(`Bạn có chắc muốn xóa task "${task.title}" không?`);
    if (!confirmed) return;

    try {
      await this.firestore.deleteTask(task.id);
      this.snackBar.open('Xóa task thành công!', 'Đóng', { duration: 3000 });
    } catch (error: any) {
      this.snackBar.open('Lỗi xóa task: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  closeTaskDialog() {
    this.showTaskDialog = false;
    this.editingTask = null;
    this.taskDialogColumnId = null;
    this.cdr.markForCheck();
  }

  drop(event: CdkDragDrop<Task[]>) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      this.organizeTasks();
      this.cdr.detectChanges();
      this.flushOrderUpdate(event.container.id, event.container.data);
    } else {
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex
      );
      this.organizeTasks();
      this.cdr.detectChanges();
      const taskId = event.item.data.id;
      const newColumnId = event.container.id;
      this.firestore.updateTask(taskId, { columnId: newColumnId }).then(() => {
        this.flushOrderUpdate(newColumnId, event.container.data);
        this.flushOrderUpdate(event.previousContainer.id, event.previousContainer.data);
      });
    }
  }

  /** Gửi order update ngay (không debounce) — chỉ gọi khi thực sự thay đổi */
  private flushOrderUpdate(columnId: string, tasks: Task[]) {
    tasks.forEach((task, index) => {
      if (task.id && task.order !== index) {
        this.firestore.updateTask(task.id, { order: index });
      }
    });
  }

  async quickMove(task: Task, targetColumnId: string) {
    if (task.columnId === targetColumnId) return;
    if (!task.id) return;

    const oldColumnId = task.columnId;
    this.tasks = this.tasks.map(t =>
      t.id === task.id ? { ...t, columnId: targetColumnId } : t
    );
    this.organizeTasks();
    this.cdr.detectChanges();

    try {
      await this.firestore.updateTask(task.id, { columnId: targetColumnId });
      this.flushOrderUpdate(targetColumnId, this.tasksByColumn[targetColumnId] ?? []);
      if (oldColumnId) {
        this.flushOrderUpdate(oldColumnId, this.tasksByColumn[oldColumnId] ?? []);
      }
    } catch (error: any) {
      this.tasks = this.tasks.map(t =>
        t.id === task.id ? { ...t, columnId: oldColumnId } : t
      );
      this.organizeTasks();
      this.cdr.detectChanges();
      this.snackBar.open('Lỗi di chuyển: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  getPriorityIcon(priority: string): string {
    switch (priority) {
      case 'Critical': return 'warning';
      case 'High': return 'arrow_upward';
      case 'Medium': return 'horizontal_rule';
      case 'Low': return 'arrow_downward';
      default: return 'remove';
    }
  }

  getPriorityLabel(priority: string): string {
    switch (priority) {
      case 'Critical': return 'Nghiêm trọng';
      case 'High': return 'Cao';
      case 'Medium': return 'Trung bình';
      case 'Low': return 'Thấp';
      default: return priority;
    }
  }
}
