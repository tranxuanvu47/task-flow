import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { FirestoreService } from '../../../core/services/firestore';
import { AuthService } from '../../../core/services/auth';
import { BoardMemberService } from '../../../core/services/board-member.service';
import { Board, BoardTemplate } from '../../../core/models/interfaces';
import { Observable, Subscription, take } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { BoardEditDialog } from '../../../shared/board-edit-dialog/board-edit-dialog';
import { TemplateService } from '../../../core/services/template.service';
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
  filteredBoards: Board[] = [];
  loading = true;
  boardTitle = '';
  boardDescription = '';
  showCreateDialog = false;
  selectedColorId = 'blue';

  // Template-related
  templates: BoardTemplate[] = [];
  selectedTemplateId: string | null = null;
  showTemplateSelector = true;
  creatingBoard = false;

  private sub = new Subscription();
  private userSub = new Subscription();
  private userBoardIds: Set<string> = new Set();
  private currentUserId: string = '';
  boardColors = BOARD_COLORS;

  constructor(
    private firestore: FirestoreService,
    private auth: AuthService,
    private memberService: BoardMemberService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private templateService: TemplateService,
    private router: Router
  ) {
    this.boards$ = this.firestore.getBoards();
  }

  ngOnInit() {
    this.loadTemplates();
    
    // Get current user
    this.userSub.add(
      this.auth.user$.subscribe(user => {
        if (user) {
          this.currentUserId = user.uid;
          this.loadUserBoardMemberships();
        }
      })
    );

    this.sub.add(
      this.boards$.subscribe({
        next: boards => {
          this.boards = boards;
          console.log('[BOARD-LIST] Tất cả boards từ Firestore:', boards.map(b => ({ id: b.id, title: b.title, ownerId: b.ownerId, isPublic: b.isPublic })));
          this.filterBoards();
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

  private loadUserBoardMemberships() {
    if (!this.currentUserId) return;
    
    this.memberService.getUserBoardIds(this.currentUserId).subscribe({
      next: (boardIds) => {
        this.userBoardIds = new Set(boardIds);
        this.filterBoards();
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error loading user board memberships:', err);
        this.userBoardIds = new Set();
        this.filterBoards();
        this.cdr.markForCheck();
      }
    });
  }

  private filterBoards() {
    if (!this.currentUserId) {
      this.filteredBoards = this.boards;
      return;
    }

    this.filteredBoards = this.boards.filter(board => {
      const isOwner = board.ownerId === this.currentUserId;
      const isPublic = board.isPublic === true;
      const isMember = this.userBoardIds.has(board.id!);
      console.log(`[BOARD-LIST] Filter: "${board.title}" | owner=${isOwner} | public=${isPublic} | member=${isMember} | uid=${this.currentUserId} | boardOwner=${board.ownerId}`);
      if (isOwner) return true;
      if (isPublic) return true;
      if (isMember) return true;
      return false;
    });
    console.log('[BOARD-LIST] filteredBoards count:', this.filteredBoards.length, this.filteredBoards.map(b => b.title));
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
    this.userSub.unsubscribe();
  }

  getBoardColor(board: Board) {
    const id = board.id ?? board.title;
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return this.boardColors[Math.abs(hash) % this.boardColors.length];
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
  loadTemplates() {
    this.templates = this.templateService.getTemplates();
  }

  selectTemplate(templateId: string | null) {
    this.selectedTemplateId = templateId;
    this.cdr.markForCheck();
  }

  getTemplateById(templateId: string): BoardTemplate | undefined {
    return this.templates.find(t => t.id === templateId);
  }

  openCreateDialog() {
    this.boardTitle = '';
    this.boardDescription = '';
    this.selectedColorId = 'blue';
    this.selectedTemplateId = null;
    this.showTemplateSelector = true;
    this.showCreateDialog = true;
    this.cdr.markForCheck();
  }

  closeCreateDialog() {
    this.showCreateDialog = false;
    this.boardTitle = '';
    this.boardDescription = '';
    this.selectedTemplateId = null;
    this.showTemplateSelector = true;
    this.cdr.markForCheck();
  }

  proceedToBoardName() {
    if (this.selectedTemplateId === null) {
      this.showTemplateSelector = false;
    } else {
      this.showTemplateSelector = false;
    }
    this.cdr.markForCheck();
  }

  goBackToTemplates() {
    this.showTemplateSelector = true;
    this.cdr.markForCheck();
  }

  selectColor(colorId: string) {
    this.selectedColorId = colorId;
    this.cdr.markForCheck();
  }

  async submitCreateBoard() {
    if (!this.boardTitle.trim()) return;

    this.creatingBoard = true;
    this.cdr.markForCheck();

    this.auth.user$.pipe(take(1)).subscribe({
      next: async (user) => {
        if (user) {
          try {
            let createdBoardId: string | undefined;
            if (this.selectedTemplateId) {
              // Create board from template
              const boardId = await this.templateService.createBoardFromTemplate(
                this.selectedTemplateId,
                this.boardTitle.trim(),
                this.boardDescription.trim()
              );
              createdBoardId = boardId || undefined;
              this.snackBar.open('Tạo Board từ template thành công!', 'Đóng', { duration: 3000 });
            } else {
              // Create board without template (scratch)
              const boardRef = await this.firestore.addBoard({
                title: this.boardTitle.trim(),
                description: this.boardDescription.trim(),
                ownerId: user.uid
              });
              createdBoardId = boardRef?.id;
              // Add creator as admin member
              if (createdBoardId) {
                await this.memberService.addBoardMember(
                  createdBoardId,
                  user.uid,
                  user.displayName || 'Unknown',
                  user.email || '',
                  'admin'
                );
              }
              this.snackBar.open('Tạo Board thành công!', 'Đóng', { duration: 3000 });
            }
            this.closeCreateDialog();
          } catch (error: any) {
            this.snackBar.open('Lỗi tạo Board: ' + error.message, 'Đóng', { duration: 5000 });
          } finally {
            this.creatingBoard = false;
            this.cdr.markForCheck();
          }
        }
      }
    });
  }

  // ============ EDIT BOARD (DIALOG) ============
  startEdit(board: Board) {
    const ref = this.dialog.open(BoardEditDialog, {
      width: '520px',
      maxWidth: '95vw',
      data: { board },
      panelClass: 'board-edit-dialog-panel',
    });
    ref.afterClosed().subscribe(result => {
      if (result?.success) {
        this.snackBar.open('Cập nhật Board thành công!', 'Đóng', { duration: 3000 });
      }
    });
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
}
