import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FirestoreService } from '../../../core/services/firestore';
import { AuthService } from '../../../core/services/auth';
import { Board } from '../../../core/models/interfaces';
import { Observable, Subscription, take } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Timestamp } from 'firebase/firestore';

export const BOARD_COLORS = [
  { id: 'blue',    bg: 'linear-gradient(135deg, #0052CC, #0747A6)', accent: '#0052CC' },
  { id: 'purple',  bg: 'linear-gradient(135deg, #6554C0, #403294)', accent: '#6554C0' },
  { id: 'green',   bg: 'linear-gradient(135deg, #00875A, #006644)', accent: '#00875A' },
  { id: 'orange',  bg: 'linear-gradient(135deg, #FF8B00, #FF7008)', accent: '#FF8B00' },
  { id: 'red',     bg: 'linear-gradient(135deg, #DE350B, #BF2600)', accent: '#DE350B' },
  { id: 'teal',    bg: 'linear-gradient(135deg, #00B8D9, #006B99)', accent: '#00B8D9' },
];

@Component({
  selector: 'app-board-list',
  standalone: false,
  templateUrl: './board-list.html',
  styleUrl: './board-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardList implements OnInit, OnDestroy {
  boards$: Observable<Board[]>;
  boards: Board[] = [];
  loading = true;
  boardTitle = '';
  boardDescription = '';
  showCreateDialog = false;
  editTitle = '';
  editDescription = '';
  editingBoardId: string | null = null;
  selectedColorId = 'blue';

  private sub = new Subscription();
  boardColors = BOARD_COLORS;

  constructor(
    private firestore: FirestoreService,
    private auth: AuthService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {
    this.boards$ = this.firestore.getBoards();
  }

  ngOnInit() {
    this.sub.add(
      this.boards$.subscribe({
        next: boards => {
          this.boards = boards;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.loading = false;
          this.cdr.markForCheck();
        }
      })
    );
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  getBoardColor(index: number) {
    return this.boardColors[index % this.boardColors.length];
  }

  formatDate(value: any): string {
    if (!value) return '';
    try {
      let date: Date;
      if (value && typeof value.toDate === 'function') {
        date = value.toDate();
      } else if (value instanceof Timestamp) {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else {
        return '';
      }
      return date.toLocaleDateString('vi-VN') + ' ' +
             date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  getRelativeTime(value: any): string {
    if (!value) return '';
    try {
      let date: Date;
      if (value && typeof value.toDate === 'function') {
        date = value.toDate();
      } else if (value instanceof Timestamp) {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else {
        return '';
      }
      const now = new Date();
      const diff = now.getTime() - date.getTime();
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      if (minutes < 1) return 'Vừa xong';
      if (minutes < 60) return `${minutes} phút trước`;
      if (hours < 24) return `${hours} giờ trước`;
      if (days < 7) return `${days} ngày trước`;
      return this.formatDate(value);
    } catch {
      return '';
    }
  }

  // ============ CREATE BOARD ============
  openCreateDialog() {
    this.boardTitle = '';
    this.boardDescription = '';
    this.selectedColorId = 'blue';
    this.showCreateDialog = true;
    this.cdr.markForCheck();
  }

  closeCreateDialog() {
    this.showCreateDialog = false;
    this.boardTitle = '';
    this.boardDescription = '';
    this.cdr.markForCheck();
  }

  selectColor(colorId: string) {
    this.selectedColorId = colorId;
    this.cdr.markForCheck();
  }

  submitCreateBoard() {
    if (!this.boardTitle.trim()) return;

    this.auth.user$.pipe(take(1)).subscribe({
      next: async (user) => {
        if (user) {
          try {
            await this.firestore.addBoard({
              title: this.boardTitle.trim(),
              description: this.boardDescription.trim(),
              ownerId: user.uid
            });
            this.snackBar.open('Tạo Board thành công!', 'Đóng', { duration: 3000 });
            this.closeCreateDialog();
          } catch (error: any) {
            this.snackBar.open('Lỗi tạo Board: ' + error.message, 'Đóng', { duration: 5000 });
          }
        }
      }
    });
  }

  // ============ EDIT BOARD ============
  async editBoard(board: Board) {
    if (!board.id || !this.editTitle.trim()) return;
    try {
      await this.firestore.updateBoard(board.id, {
        title: this.editTitle.trim(),
        description: this.editDescription.trim()
      });
      this.snackBar.open('Cập nhật Board thành công!', 'Đóng', { duration: 3000 });
      this.cancelEdit();
    } catch (error: any) {
      this.snackBar.open('Lỗi cập nhật: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  async deleteBoard(board: Board) {
    if (!board.id) return;
    const confirmed = confirm(`Bạn có chắc muốn xóa board "${board.title}" không? Hành động này không thể hoàn tác.`);
    if (!confirmed) return;

    try {
      await this.firestore.deleteBoard(board.id);
      this.snackBar.open('Xóa Board thành công!', 'Đóng', { duration: 3000 });
    } catch (error: any) {
      this.snackBar.open('Lỗi xóa Board: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  startEdit(board: Board) {
    this.editingBoardId = board.id || null;
    this.editTitle = board.title;
    this.editDescription = board.description || '';
    this.cdr.markForCheck();
  }

  cancelEdit() {
    this.editingBoardId = null;
    this.editTitle = '';
    this.editDescription = '';
    this.cdr.markForCheck();
  }
}
