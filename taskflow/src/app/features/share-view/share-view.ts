import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ShareService } from '../../core/services/share.service';
import { Board, Task, Column } from '../../core/models/interfaces';
import { FirestoreService } from '../../core/services/firestore';
import { AuthService } from '../../core/services/auth';
import { MatSnackBar } from '@angular/material/snack-bar';
import { take } from 'rxjs/operators';

@Component({
  selector: 'app-share-view',
  standalone: false,
  templateUrl: './share-view.html',
  styleUrl: './share-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShareView implements OnInit {
  board: Board | null = null;
  boardId: string = '';
  loading = true;
  notFound = false;
  isGuest = true;
  requestingAccess = false;
  tasks: Task[] = [];
  columns: Column[] = [];
  tasksByColumn: { [key: string]: Task[] } = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private shareService: ShareService,
    private firestore: FirestoreService,
    private auth: AuthService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    const token = this.route.snapshot.paramMap.get('token');
    if (!token) {
      this.notFound = true;
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loadSharedBoard(token);
  }

  async loadSharedBoard(token: string) {
    try {
      const board = await this.shareService.getBoardByShareToken(token);
      if (!board) {
        this.notFound = true;
        this.loading = false;
        this.cdr.markForCheck();
        return;
      }

      this.board = board;
      this.boardId = board.id!;
      await this.loadBoardData();
      this.loading = false;
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading shared board:', error);
      this.notFound = true;
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  private async loadBoardData() {
    this.firestore.getTasks(this.boardId).subscribe(tasks => {
      this.tasks = tasks;
      this.organizeTasks();
      this.cdr.markForCheck();
    });

    this.firestore.getBoard(this.boardId).subscribe(b => {
      if (b) {
        this.board = b as Board;
        this.cdr.markForCheck();
      }
    });
  }

  organizeTasks() {
    this.tasksByColumn = {};
    this.columns.forEach(col => {
      if (col.id) {
        this.tasksByColumn[col.id] = this.tasks
          .filter(t => t.columnId === col.id)
          .sort((a, b) => a.order - b.order);
      }
    });
  }

  formatDueDate(value: any): string {
    if (!value) return '';
    try {
      let date: Date;
      if (value && typeof value.toDate === 'function') {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else {
        return '';
      }
      const day = ('0' + date.getDate()).slice(-2);
      const month = ('0' + (date.getMonth() + 1)).slice(-2);
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return '';
    }
  }

  isOverdue(task: Task): boolean {
    if (!task.dueDate) return false;
    const due = task.dueDate?.toDate ? task.dueDate.toDate() : new Date(task.dueDate);
    return due < new Date() && task.columnId !== 'done';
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

  getPriorityClass(priority: string): string {
    return `priority-${priority.toLowerCase()}`;
  }

  async requestAccess() {
    if (this.requestingAccess) return;
    this.requestingAccess = true;
    this.cdr.markForCheck();

    try {
      this.auth.user$.pipe(take(1)).subscribe({
        next: async (user) => {
          if (user) {
            await this.shareService.requestAccess(
              this.boardId,
              user.uid,
              user.email || '',
              user.displayName || 'Guest'
            );
            this.snackBar.open('Đã gửi yêu cầu truy cập!', 'Đóng', { duration: 3000 });
          } else {
            this.snackBar.open('Vui lòng đăng nhập để yêu cầu quyền truy cập', 'Đóng', { duration: 5000 });
          }
        }
      });
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    } finally {
      this.requestingAccess = false;
      this.cdr.markForCheck();
    }
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }

  goToBoard() {
    this.router.navigate(['/boards', this.boardId]);
  }
}
