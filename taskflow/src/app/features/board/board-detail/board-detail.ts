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
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { FirestoreService } from '../../../core/services/firestore';
import { AuthService } from '../../../core/services/auth';
import { LabelService } from '../../../core/services/label.service';
import { ColumnService, DEFAULT_COLUMNS } from '../../../core/services/column.service';
import { BoardMemberService } from '../../../core/services/board-member.service';
import { Board, Task, UserProfile, Label, Column, BoardMember, BoardMemberRole } from '../../../core/models/interfaces';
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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ReviewDialog } from '../../../shared/review-dialog/review-dialog';
import { CommentService } from '../../../core/services/comment.service';
import { Comment } from '../../../core/models/interfaces';
import { TaskDialogService } from '../../../core/services/task-dialog.service';
import { MarkdownPipe } from '../../../shared/markdown.pipe';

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
  columns: Column[] = [];
  tasks: Task[] = [];
  tasksByColumn: { [key: string]: Task[] } = {};
  users: UserProfile[] = [];
  usersMap: { [uid: string]: UserProfile } = {};
  loading = true;
  currentUserId: string = '';

  private labelCache: Map<string, Label> = new Map();

  showTaskDialog = false;
  taskDialogColumnId: string | null = null;
  savingTask = false;

  taskTitle = '';
  taskDescription = '';
  taskPriority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
  taskAssigneeId = '';
  taskDueDate: Date | null = null;
  taskStartDate: Date | null = null;
  taskLabelIds: string[] = [];
  editingTask: Task | null = null;

  // Issue type and story points
  taskIssueType: 'task' | 'bug' | 'story' | 'epic' = 'task';
  taskStoryPoints: number | undefined;
  taskTimeEstimateHours = 0;
  taskTimeEstimateMinutes = 0;
  taskTimeSpentHours = 0;
  taskTimeSpentMinutes = 0;

  // Issue type filter
  issueTypeFilter: 'all' | 'task' | 'bug' | 'story' | 'epic' = 'all';

  // Backlog support
  backlogTasks: Task[] = [];
  backlogConnectedLists: string[] = [];
  activeTabIndex = 0;
  useDynamicColumns = true;

  // Label state for inline dialog
  inlineLabels: Label[] = [];
  inlinePredefinedColors: string[] = [];
  inlineShowLabelManager = false;
  inlineNewLabelName = '';
  inlineNewLabelColor = '#0052CC';
  private inlineLabelSub?: Subscription;

  // Inline dialog comments
  inlineComments: Comment[] = [];
  inlineCommentInput: string = '';
  inlineEditingCommentId: string | null = null;
  private inlineCommentsSub?: Subscription;
  currentInlineUser?: UserProfile | null;
  commentEditorHasContent = false;

  // Due date filter state
  dueDateFilter: 'all' | 'overdue' | 'today' | 'thisWeek' | 'noDate' = 'all';
  dueDateFilters: Array<{ value: 'all' | 'overdue' | 'today' | 'thisWeek' | 'noDate'; label: string }> = [
    { value: 'all', label: 'Tất cả' },
    { value: 'overdue', label: 'Quá hạn' },
    { value: 'today', label: 'Hôm nay' },
    { value: 'thisWeek', label: 'Tuần này' },
    { value: 'noDate', label: 'Không ngày' },
  ];

  // Label filter state
  selectedLabelFilters: string[] = [];

  // Filtered tasks by column (computed from filters)
  filteredTasksByColumn: { [key: string]: Task[] } = {};

  // Bulk Actions
  selectedTasks: Set<string> = new Set();
  bulkSelectMode = false;
  bulkMoveColumnId: string | null = null;
  bulkAssignUserId: string | null = null;
  bulkAddLabelId: string | null = null;
  showBulkMoveMenu = false;
  showBulkAssignMenu = false;
  showBulkLabelMenu = false;

  // ======== BOARD MEMBERS PANEL ========
  showMembersPanel = false;
  boardMembers: BoardMember[] = [];
  private membersSub?: Subscription;
  currentUserRole: BoardMemberRole | null = null;
  inviteEmail = '';
  inviteRole: BoardMemberRole = 'editor';
  inviteError = '';
  inviteLoading = false;
  editingMemberId: string | null = null;
  editingMemberRole: BoardMemberRole = 'editor';

  private sub = new Subscription();
  private userSub = new Subscription();
  private columnSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private firestore: FirestoreService,
    private auth: AuthService,
    private labelService: LabelService,
    private columnService: ColumnService,
    private memberService: BoardMemberService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private sanitizer: DomSanitizer,
    private commentService: CommentService,
    private taskDialogService: TaskDialogService
  ) {}

  ngOnInit() {
    this.boardId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.boardId) {
      this.router.navigate(['/boards']);
      return;
    }

    this.sub.add(
      this.auth.user$.subscribe(user => {
        if (user) {
          this.currentUserId = user.uid;
          this.currentInlineUser = user;
        }
      })
    );

    this.sub.add(
      this.taskDialogService.openTask$.subscribe(event => {
        if (event.boardId !== this.boardId) return;
        const task = this.tasks.find(t => t.id === event.taskId);
        if (task) {
          this.editTask(task);
        }
      })
    );

    this.loadBoardData();
    this.loadLabelsForBoard();
    this.loadColumns();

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

    // Load board members and check permissions
    this.loadBoardMembers();
  }

  loadBoardMembers() {
    this.membersSub?.unsubscribe();
    this.membersSub = this.memberService.getBoardMembers(this.boardId).subscribe({
      next: (members) => {
        this.boardMembers = members;
        this.updateCurrentUserRole();
        this.cdr.markForCheck();
      },
      error: (err) => console.error('Error loading board members:', err)
    });
  }

  private updateCurrentUserRole() {
    const member = this.boardMembers.find(m => m.userId === this.currentUserId);
    this.currentUserRole = member?.role || null;
  }

  isBoardAdmin(): boolean {
    return this.memberService.canAdmin(this.currentUserRole) || this.board?.ownerId === this.currentUserId;
  }

  canManageBoard(): boolean {
    return this.isBoardAdmin();
  }

  canEditTasks(): boolean {
    return this.memberService.canEdit(this.currentUserRole) || this.board?.ownerId === this.currentUserId;
  }

  canManageMembers(): boolean {
    return this.isBoardAdmin();
  }

  toggleMembersPanel() {
    this.showMembersPanel = !this.showMembersPanel;
  }

  async inviteMember() {
    if (!this.inviteEmail.trim()) {
      this.inviteError = 'Vui lòng nhập email';
      return;
    }
    if (!this.inviteEmail.includes('@')) {
      this.inviteError = 'Email không hợp lệ';
      return;
    }

    this.inviteLoading = true;
    this.inviteError = '';
    this.cdr.markForCheck();

    try {
      const user = await this.memberService.findUserByEmail(this.inviteEmail.trim());
      if (!user) {
        this.inviteError = 'Không tìm thấy người dùng với email này';
        this.inviteLoading = false;
        this.cdr.markForCheck();
        return;
      }

      const existing = this.boardMembers.find(m => m.userId === user.uid);
      if (existing) {
        this.inviteError = 'Người dùng này đã là thành viên';
        this.inviteLoading = false;
        this.cdr.markForCheck();
        return;
      }

      await this.memberService.addBoardMember(
        this.boardId,
        user.uid,
        user.displayName,
        user.email,
        this.inviteRole
      );

      this.snackBar.open(`Đã mời ${user.displayName} vào board!`, 'Đóng', { duration: 3000 });
      this.inviteEmail = '';
      this.inviteRole = 'editor';
      this.inviteLoading = false;
      this.cdr.markForCheck();
    } catch (error: any) {
      this.inviteError = 'Lỗi: ' + (error.message || 'Không thể mời thành viên');
      this.inviteLoading = false;
      this.cdr.markForCheck();
    }
  }

  async updateMemberRole(member: BoardMember, newRole: BoardMemberRole) {
    if (member.userId === this.currentUserId) {
      this.snackBar.open('Bạn không thể thay đổi vai trò của chính mình', 'Đóng', { duration: 3000 });
      return;
    }
    if (member.userId === this.board?.ownerId) {
      this.snackBar.open('Không thể thay đổi vai trò của chủ sở hữu board', 'Đóng', { duration: 3000 });
      return;
    }

    try {
      await this.memberService.updateMemberRole(this.boardId, member.userId, newRole);
      this.snackBar.open('Đã cập nhật vai trò!', 'Đóng', { duration: 3000 });
      this.editingMemberId = null;
      this.cdr.markForCheck();
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  async removeMember(member: BoardMember) {
    if (member.userId === this.currentUserId) {
      this.snackBar.open('Bạn không thể xóa chính mình khỏi board', 'Đóng', { duration: 3000 });
      return;
    }
    if (member.userId === this.board?.ownerId) {
      this.snackBar.open('Không thể xóa chủ sở hữu board', 'Đóng', { duration: 3000 });
      return;
    }

    const confirmed = confirm(`Bạn có chắc muốn xóa ${member.userName} khỏi board?`);
    if (!confirmed) return;

    try {
      await this.memberService.removeBoardMember(this.boardId, member.userId);
      this.snackBar.open('Đã xóa thành viên!', 'Đóng', { duration: 3000 });
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  startEditMember(member: BoardMember) {
    this.editingMemberId = member.id || null;
    this.editingMemberRole = member.role;
  }

  cancelEditMember() {
    this.editingMemberId = null;
    this.editingMemberRole = 'editor';
  }

  getMemberRoleClass(role: BoardMemberRole): string {
    const classes: Record<BoardMemberRole, string> = {
      'admin': 'role-admin',
      'editor': 'role-editor',
      'viewer': 'role-viewer'
    };
    return classes[role] || 'role-viewer';
  }

  getMemberRoleLabel(role: BoardMemberRole): string {
    const labels: Record<BoardMemberRole, string> = {
      'admin': 'Quản trị viên',
      'editor': 'Người chỉnh sửa',
      'viewer': 'Người xem'
    };
    return labels[role] || role;
  }

  isOwner(userId: string): boolean {
    return this.board?.ownerId === userId;
  }

  loadColumns() {
    this.columnSub?.unsubscribe();
    this.columnSub = this.columnService.getColumns(this.boardId).subscribe({
      next: (cols) => {
        if (cols.length === 0) {
          this.columnService.initializeDefaultColumns(this.boardId).then(() => {
            this.loadColumns();
          });
        } else {
          this.columns = cols.map(c => ({
            ...c,
            color: c.color || '#6b778c',
            icon: c.icon || 'view_kanban',
            wipLimit: c.wipLimit ?? null,
          }));
          this.updateBacklogConnectedLists();
          this.organizeTasks();
        }
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error loading columns:', err);
        this.columns = DEFAULT_COLUMNS.map((c, i) => ({
          id: BOARD_COLUMNS[i].id,
          boardId: this.boardId,
          title: c.title,
          order: c.order,
          color: c.color,
          icon: c.icon,
          wipLimit: c.wipLimit,
        }));
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  updateBacklogConnectedLists() {
    this.backlogConnectedLists = this.columns.map(c => c.id!);
  }

  getBacklogCount(): number {
    return this.backlogTasks.length;
  }

  getBacklogConnectedLists(): string[] {
    return this.backlogConnectedLists;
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
    this.loadInlineLabels();
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
    this.userSub.unsubscribe();
    this.columnSub?.unsubscribe();
    this.membersSub?.unsubscribe();
    this.inlineCommentsSub?.unsubscribe();
    this.inlineLabelSub?.unsubscribe();
  }

  loadLabelsForBoard() {
    if (!this.boardId) return;
    this.labelService.getLabels(this.boardId).subscribe(labels => {
      labels.forEach(l => this.labelCache.set(l.id!, l));
    });
  }

  loadInlineLabels() {
    this.inlinePredefinedColors = this.labelService.getPredefinedColors();
    this.inlineLabelSub?.unsubscribe();
    this.inlineLabelSub = this.labelService.getLabels(this.boardId).subscribe(labels => {
      this.inlineLabels = labels;
    });
  }

  isInlineLabelSelected(labelId: string): boolean {
    return this.taskLabelIds.includes(labelId);
  }

  toggleInlineLabel(labelId: string) {
    if (this.taskLabelIds.includes(labelId)) {
      this.taskLabelIds = this.taskLabelIds.filter(id => id !== labelId);
    } else {
      this.taskLabelIds = [...this.taskLabelIds, labelId];
    }
  }

  getInlineLabelById(labelId: string): Label | undefined {
    return this.inlineLabels.find(l => l.id === labelId);
  }

  async createInlineLabel() {
    if (!this.inlineNewLabelName.trim()) return;
    const id = await this.labelService.createLabel(
      this.boardId,
      this.inlineNewLabelName.trim(),
      this.inlineNewLabelColor
    );
    this.taskLabelIds = [...this.taskLabelIds, id];
    this.inlineNewLabelName = '';
  }

  getLabelContrastColorInline(hexColor: string): string {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#172b4d' : '#ffffff';
  }

  // ============ INLINE DIALOG COMMENTS ============
  loadInlineComments() {
    if (!this.editingTask?.id) return;
    this.inlineCommentsSub?.unsubscribe();
    const unsubscribe = this.commentService.subscribeToComments(this.editingTask.id, (comments) => {
      this.inlineComments = comments;
      this.cdr.markForCheck();
    });
    this.inlineCommentsSub = { unsubscribe } as any;
  }

  submitInlineComment() {
    const editor = document.querySelector('.inline-comment-form .inline-comment-editor') as HTMLElement;
    const content = editor?.innerHTML?.trim() || '';
    if (!content || content === '<br>') return;
    if (!this.editingTask?.id || !this.currentInlineUser?.uid) return;

    this.inlineCommentInput = '';
    this.commentEditorHasContent = false;
    if (editor) editor.innerHTML = '';
    this.cdr.detectChanges();

    this.commentService.addComment(this.editingTask.id, this.currentInlineUser.uid, content).catch(err => {
      console.error('[DEBUG] addComment error:', err);
    });
  }

  startEditInlineComment(comment: Comment) {
    this.inlineEditingCommentId = comment.id!;
    this.inlineCommentInput = comment.content;
    setTimeout(() => {
      const editor = document.querySelector('.inline-comment-edit-form .inline-comment-editor') as HTMLElement;
      if (editor) editor.innerHTML = comment.content;
    });
  }

  saveEditInlineComment() {
    const editor = document.querySelector('.inline-comment-edit-form .inline-comment-editor') as HTMLElement;
    const content = editor?.innerHTML || this.inlineCommentInput;
    if (!content.trim() || !this.inlineEditingCommentId) return;
    this.commentService.updateComment(this.inlineEditingCommentId, content).then(() => {
      this.inlineEditingCommentId = null;
      this.inlineCommentInput = '';
    });
  }

  cancelEditInlineComment() {
    this.inlineEditingCommentId = null;
    this.inlineCommentInput = '';
  }

  deleteInlineComment(commentId: string) {
    if (!confirm('Xóa bình luận này?')) return;
    this.commentService.deleteComment(commentId);
  }

  getInlineAuthorName(authorId: string): string {
    const user = this.usersMap[authorId];
    return user?.displayName || 'Người dùng';
  }

  getInlineCurrentUserName(): string {
    return this.currentInlineUser?.displayName || 'Tôi';
  }

  getInlineRelativeTime(timestamp: any): string {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày trước`;
    return date.toLocaleDateString('vi-VN');
  }

  // ============ COMMENT RICH EDITOR ============
  formatCommentDoc(command: string) {
    document.execCommand(command, false, undefined);
  }

  changeCommentFontSize(event: Event) {
    const select = event.target as HTMLSelectElement;
    const size = select.value;
    document.execCommand('fontSize', false, '7');
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const fontElements = range.commonAncestorContainer.parentElement?.closest('font') as HTMLElement | null;
    if (fontElements) {
      fontElements.removeAttribute('size');
      fontElements.style.fontSize = this.getCommentFontSizePx(size);
    }
  }

  private getCommentFontSizePx(value: string): string {
    const map: Record<string, string> = { '3': '12px', '4': '14px', '5': '18px', '6': '24px' };
    return map[value] ?? '14px';
  }

  insertCommentLink() {
    const url = prompt('Nhập URL:', 'https://');
    if (url) document.execCommand('createLink', false, url);
  }

  insertCommentImage() {
    const url = prompt('Nhập URL ảnh:', 'https://');
    if (url) document.execCommand('insertImage', false, url);
  }

  onCommentEditorInput(event: Event) {
    const target = event.target as HTMLElement;
    this.inlineCommentInput = target.innerHTML;
    this.commentEditorHasContent = target.innerHTML.trim().length > 0;
  }

  onCommentEditorBlur(event: Event) {
    const target = event.target as HTMLElement;
    this.inlineCommentInput = target.innerHTML;
    this.commentEditorHasContent = target.innerHTML.trim().length > 0;
  }

  onCommentPaste(event: ClipboardEvent) {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
  }

  clearCommentEditor() {
    const editor = document.querySelector('.inline-comment-editor') as HTMLElement;
    if (editor) editor.innerHTML = '';
    this.inlineCommentInput = '';
    this.commentEditorHasContent = false;
  }

  onEditCommentEditorBlur(event: Event) {
    const target = event.target as HTMLElement;
    this.inlineCommentInput = target.innerHTML;
  }

  isOverdue(task: Task): boolean {
    if (!task.dueDate) return false;
    const due = task.dueDate?.toDate ? task.dueDate.toDate() : new Date(task.dueDate);
    return due < new Date() && task.columnId !== 'done';
  }

  isDueSoon(task: Task): boolean {
    if (!task.dueDate || task.columnId === 'done') return false;
    const due = task.dueDate?.toDate ? task.dueDate.toDate() : new Date(task.dueDate);
    const now = new Date();
    const diff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 3;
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

  getLabelColor(labelId: string): string {
    return this.labelCache.get(labelId)?.color || '#ccc';
  }

  getLabelName(labelId: string): string {
    return this.labelCache.get(labelId)?.name || '';
  }

  // ============ DUE DATE FILTERING ============
  getTaskDueDateStatus(task: Task): 'overdue' | 'today' | 'thisWeek' | 'noDate' | 'future' {
    if (!task.dueDate) return 'noDate';
    const due = task.dueDate?.toDate ? task.dueDate.toDate() : new Date(task.dueDate);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (task.columnId === 'done') {
      return 'future';
    }
    if (due < todayStart) return 'overdue';
    if (due >= todayStart && due < todayEnd) return 'today';
    if (due >= todayStart && due < weekEnd) return 'thisWeek';
    return 'future';
  }

  matchesDueDateFilter(task: Task): boolean {
    switch (this.dueDateFilter) {
      case 'all':
        return true;
      case 'overdue':
        return this.getTaskDueDateStatus(task) === 'overdue';
      case 'today':
        return this.getTaskDueDateStatus(task) === 'today';
      case 'thisWeek':
        return this.getTaskDueDateStatus(task) === 'thisWeek';
      case 'noDate':
        return this.getTaskDueDateStatus(task) === 'noDate';
      default:
        return true;
    }
  }

  // ============ LABEL FILTERING ============
  toggleLabelFilter(labelId: string) {
    if (this.selectedLabelFilters.includes(labelId)) {
      this.selectedLabelFilters = this.selectedLabelFilters.filter(id => id !== labelId);
    } else {
      this.selectedLabelFilters = [...this.selectedLabelFilters, labelId];
    }
  }

  isLabelFilterActive(labelId: string): boolean {
    return this.selectedLabelFilters.includes(labelId);
  }

  hasActiveLabelFilters(): boolean {
    return this.selectedLabelFilters.length > 0;
  }

  clearLabelFilters() {
    this.selectedLabelFilters = [];
  }

  matchesLabelFilters(task: Task): boolean {
    if (this.selectedLabelFilters.length === 0) return true;
    if (!task.labelIds || task.labelIds.length === 0) return false;
    return this.selectedLabelFilters.some(labelId => task.labelIds!.includes(labelId));
  }

  getDueDateFilterLabel(): string {
    const filter = this.dueDateFilters.find(f => f.value === this.dueDateFilter);
    return filter?.label || 'Tất cả';
  }

  getFilteredTasksCount(columnId: string): number {
    const filtered = this.filteredTasksByColumn[columnId] || [];
    return filtered.length;
  }

  hasActiveFilters(): boolean {
    return this.dueDateFilter !== 'all' || this.selectedLabelFilters.length > 0;
  }

  clearAllFilters() {
    this.dueDateFilter = 'all';
    this.selectedLabelFilters = [];
  }

  getDueDateFilterCount(filterValue: string): number {
    if (filterValue === 'all') return this.tasks.length;
    return this.tasks.filter(t => {
      if (filterValue === 'overdue') return this.getTaskDueDateStatus(t) === 'overdue';
      if (filterValue === 'today') return this.getTaskDueDateStatus(t) === 'today';
      if (filterValue === 'thisWeek') return this.getTaskDueDateStatus(t) === 'thisWeek';
      if (filterValue === 'noDate') return this.getTaskDueDateStatus(t) === 'noDate';
      return false;
    }).length;
  }

  organizeTasks() {
    this.tasksByColumn = {};
    
    // First, organize backlog tasks (tasks without a valid column)
    this.backlogTasks = this.tasks
      .filter(t => {
        if (!t.columnId) return true;
        const colExists = this.columns.some(c => c.id === t.columnId);
        return !colExists;
      })
      .sort((a, b) => a.order - b.order);

    // Then organize tasks by column
    this.columns.forEach(col => {
      this.tasksByColumn[col.id!] = this.tasks
        .filter(t => t.columnId === col.id)
        .sort((a, b) => a.order - b.order);
    });
    
    this.applyFilters();
  }

  getColumnIcon(column: Column): string {
    return column.icon || 'view_kanban';
  }

  getColumnColor(column: Column): string {
    return column.color || '#6b778c';
  }

  getColumnWipLimit(columnId: string): number | null {
    const col = this.columns.find(c => c.id === columnId);
    return col?.wipLimit ?? null;
  }

  getColumnTone(columnId: string): string {
    const col = this.columns.find(c => c.id === columnId);
    if (!col) return 'todo';
    
    // Map known column types to tones
    const titleLower = col.title.toLowerCase();
    if (titleLower.includes('progress') || titleLower.includes('doing')) return 'inprogress';
    if (titleLower.includes('review')) return 'review';
    if (titleLower.includes('done') || titleLower.includes('complete')) return 'done';
    return 'todo';
  }

  applyFilters() {
    this.filteredTasksByColumn = {};
    this.columns.forEach(col => {
      if (!col.id) return;
      const tasks = this.tasksByColumn[col.id] || [];
      this.filteredTasksByColumn[col.id] = tasks.filter((t: Task) =>
        this.matchesDueDateFilter(t) && this.matchesLabelFilters(t) && this.matchesIssueTypeFilter(t)
      );
    });
    this.cdr.markForCheck();
  }

  matchesIssueTypeFilter(task: Task): boolean {
    if (this.issueTypeFilter === 'all') return true;
    const taskType = (task as any).issueType || 'task';
    return taskType === this.issueTypeFilter;
  }

  setIssueTypeFilter(value: 'all' | 'task' | 'bug' | 'story' | 'epic') {
    this.issueTypeFilter = value;
    this.applyFilters();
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
    if (!this.canEditTasks()) {
      this.snackBar.open('Bạn không có quyền tạo task trên board này', 'Đóng', { duration: 3000 });
      return;
    }
    this.taskTitle = '';
    this.taskDescription = '';
    this.taskPriority = 'Medium';
    this.taskAssigneeId = '';
    this.taskDueDate = null;
    this.taskStartDate = null;
    this.taskLabelIds = [];
    this.taskIssueType = 'task';
    this.taskStoryPoints = undefined;
    this.taskTimeEstimateHours = 0;
    this.taskTimeEstimateMinutes = 0;
    this.taskTimeSpentHours = 0;
    this.taskTimeSpentMinutes = 0;
    this.editingTask = null;
    this.taskDialogColumnId = columnId;
    this.showTaskDialog = true;
    this.loadInlineLabels();
    this.cdr.markForCheck();
  }

  openAddBacklogTask() {
    this.taskTitle = '';
    this.taskDescription = '';
    this.taskPriority = 'Medium';
    this.taskAssigneeId = '';
    this.taskDueDate = null;
    this.taskStartDate = null;
    this.taskLabelIds = [];
    this.taskIssueType = 'task';
    this.taskStoryPoints = undefined;
    this.taskTimeEstimateHours = 0;
    this.taskTimeEstimateMinutes = 0;
    this.taskTimeSpentHours = 0;
    this.taskTimeSpentMinutes = 0;
    this.editingTask = null;
    this.taskDialogColumnId = 'backlog';
    this.showTaskDialog = true;
    this.loadInlineLabels();
    this.cdr.markForCheck();
  }

  getColumnTitleById(columnId: string): string {
    if (columnId === 'backlog') return 'Backlog';
    const col = this.columns.find(c => c.id === columnId);
    return col?.title || columnId;
  }

  async saveTask() {
    if (this.savingTask) return;

    // Sync description from editor DOM in case user never blurred
    const editorEl = document.querySelector('.description-editor') as HTMLElement;
    if (editorEl) this.taskDescription = editorEl.innerHTML;

    const columnId = this.editingTask?.columnId ?? this.taskDialogColumnId;
    if (!columnId) {
      this.snackBar.open('Thiếu cột đích', 'Đóng', { duration: 3000 });
      return;
    }

    // Handle backlog task creation
    if (columnId === 'backlog') {
      if (!this.taskTitle.trim()) {
        this.snackBar.open('Vui lòng nhập tên task', 'Đóng', { duration: 3000 });
        return;
      }

      this.savingTask = true;
      this.cdr.markForCheck();

      try {
        await this.firestore.addTask({
          boardId: this.boardId,
          columnId: '', // Backlog tasks have empty columnId
          title: this.taskTitle.trim(),
          description: this.taskDescription,
          priority: this.taskPriority,
          assigneeId: this.taskAssigneeId,
          reporterId: this.currentUserId,
          order: this.backlogTasks.length || 0,
          dueDate: this.taskDueDate || undefined,
          startDate: this.taskStartDate || undefined,
          labelIds: this.taskLabelIds,
          issueType: this.taskIssueType,
          storyPoints: this.taskStoryPoints || undefined,
          timeEstimate: ((this.taskTimeEstimateHours * 60) + this.taskTimeEstimateMinutes) || undefined,
          timeSpent: ((this.taskTimeSpentHours * 60) + this.taskTimeSpentMinutes) || undefined,
        });

        this.snackBar.open('Tạo task thành công!', 'Đóng', { duration: 3000 });
        this.showTaskDialog = false;
        this.editingTask = null;
        this.taskDialogColumnId = null;
      } catch (error: any) {
        this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
      } finally {
        this.savingTask = false;
        this.cdr.markForCheck();
      }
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
          dueDate: this.taskDueDate || undefined,
          startDate: this.taskStartDate || undefined,
          labelIds: this.taskLabelIds,
          issueType: this.taskIssueType,
          storyPoints: this.taskStoryPoints || undefined,
          timeEstimate: ((this.taskTimeEstimateHours * 60) + this.taskTimeEstimateMinutes) || undefined,
          timeSpent: ((this.taskTimeSpentHours * 60) + this.taskTimeSpentMinutes) || undefined,
        });
        this.snackBar.open('Cập nhật task thành công!', 'Đóng', { duration: 3000 });
      } else {
        const taskRef = await this.firestore.addTask({
          boardId: this.boardId,
          columnId,
          title: this.taskTitle.trim(),
          description: this.taskDescription,
          priority: this.taskPriority,
          assigneeId: this.taskAssigneeId,
          reporterId: this.currentUserId,
          order: this.tasksByColumn[columnId]?.length || 0,
          dueDate: this.taskDueDate || undefined,
          startDate: this.taskStartDate || undefined,
          labelIds: this.taskLabelIds,
          issueType: this.taskIssueType,
          storyPoints: this.taskStoryPoints || undefined,
          timeEstimate: ((this.taskTimeEstimateHours * 60) + this.taskTimeEstimateMinutes) || undefined,
          timeSpent: ((this.taskTimeSpentHours * 60) + this.taskTimeSpentMinutes) || undefined,
        });

        if (this.taskAssigneeId) {
          const isSelf = this.taskAssigneeId === this.currentUserId;
          const notification = {
            userId: this.taskAssigneeId,
            taskId: taskRef?.id,
            message: isSelf
              ? `Bạn vừa tạo task mới: "${this.taskTitle.trim()}"`
              : `Bạn vừa được giao task mới: "${this.taskTitle.trim()}"`,
            isRead: false,
            createdAt: new Date()
          };
          console.log('[DEBUG] Creating notification:', notification);
          await this.firestore.addNotification(notification);
          console.log('[DEBUG] Notification created successfully');
        }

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
    this.taskDueDate = task.dueDate ? (task.dueDate?.toDate ? task.dueDate.toDate() : new Date(task.dueDate)) : null;
    this.taskStartDate = task.startDate ? (task.startDate?.toDate ? task.startDate.toDate() : new Date(task.startDate)) : null;
    this.taskLabelIds = task.labelIds || [];

    // Issue Type
    this.taskIssueType = task.issueType || 'task';

    // Story Points
    this.taskStoryPoints = task.storyPoints ?? undefined;

    // Time tracking
    const est = task.timeEstimate || 0;
    this.taskTimeEstimateHours = Math.floor(est / 60);
    this.taskTimeEstimateMinutes = est % 60;

    const spent = task.timeSpent || 0;
    this.taskTimeSpentHours = Math.floor(spent / 60);
    this.taskTimeSpentMinutes = spent % 60;

    this.inlineCommentInput = '';
    this.inlineEditingCommentId = null;
    this.showTaskDialog = true;
    this.loadInlineLabels();
    this.loadInlineComments();
    this.cdr.markForCheck();
  }

  async deleteTask(task: Task) {
    if (!task.id) return;
    if (!this.canEditTasks()) {
      this.snackBar.open('Bạn không có quyền xóa task trên board này', 'Đóng', { duration: 3000 });
      return;
    }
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
    this.inlineCommentsSub?.unsubscribe();
    this.inlineCommentInput = '';
    this.inlineEditingCommentId = null;
    this.cdr.markForCheck();
  }

  canDragTask(task: Task): boolean {
    if (task.columnId === 'review') {
      return task.assigneeId === this.currentUserId;
    }
    return task.reporterId === this.currentUserId || task.assigneeId === this.currentUserId;
  }

  isReviewAssignee(task: Task): boolean {
    return task.columnId === 'review' && task.assigneeId === this.currentUserId;
  }

  drop(event: CdkDragDrop<Task[]>) {
    const task = event.item.data as Task;
    if (!this.canDragTask(task)) {
      this.snackBar.open('Bạn không có quyền di chuyển task này', 'Đóng', { duration: 3000 });
      return;
    }
    const newColumnId = event.container.id;

    // Handle backlog drops
    if (newColumnId === 'backlog') {
      if (event.previousContainer === event.container) {
        // Reorder within backlog
        moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
        this.backlogTasks = [...event.container.data];
        this.flushBacklogOrderUpdate();
      } else {
        // Move from column to backlog
        transferArrayItem(
          event.previousContainer.data,
          event.container.data,
          event.previousIndex,
          event.currentIndex
        );
        const taskId = event.item.data.id;
        this.firestore.updateTask(taskId, { columnId: '' }).then(() => {
          this.flushBacklogOrderUpdate();
        });
      }
      this.organizeTasks();
      this.cdr.detectChanges();
      return;
    }

    if (newColumnId === 'review') {
      event.container.data.splice(event.currentIndex, 0, event.item.data);
      this.openReviewDialog(task, event.previousContainer.id);
      return;
    }

    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      this.organizeTasks();
      this.cdr.detectChanges();
      this.flushOrderUpdate(event.container.id, event.container.data);
    } else {
      // Moving from backlog to column
      if (event.previousContainer.id === 'backlog') {
        const taskId = event.item.data.id;
        const targetTasks = event.container.data;
        targetTasks.splice(event.currentIndex, 0, event.item.data);
        
        this.firestore.updateTask(taskId, { columnId: newColumnId }).then(() => {
          this.flushOrderUpdate(newColumnId, targetTasks);
          this.flushBacklogOrderUpdate();
        });
      } else {
        transferArrayItem(
          event.previousContainer.data,
          event.container.data,
          event.previousIndex,
          event.currentIndex
        );
        const taskId = event.item.data.id;
        this.firestore.updateTask(taskId, { columnId: newColumnId }).then(() => {
          this.flushOrderUpdate(newColumnId, event.container.data);
          this.flushOrderUpdate(event.previousContainer.id, event.previousContainer.data);
        });
      }
      this.organizeTasks();
      this.cdr.detectChanges();
    }
  }

  private flushBacklogOrderUpdate() {
    this.backlogTasks.forEach((task, index) => {
      if (task.id && task.order !== index) {
        this.firestore.updateTask(task.id, { order: index });
      }
    });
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
    if (!this.canDragTask(task)) {
      this.snackBar.open('Bạn không có quyền di chuyển task này', 'Đóng', { duration: 3000 });
      return;
    }

    if (targetColumnId === 'review') {
      this.openReviewDialog(task, task.columnId);
      return;
    }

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

  // ============ ISSUE TYPE ============
  storyPointsOptions = [1, 2, 3, 5, 8, 13, 21];

  getIssueTypeIcon(type?: string): string {
    const icons: Record<string, string> = {
      'task': 'task_alt',
      'bug': 'bug_report',
      'story': 'auto_stories',
      'epic': 'rocket_launch'
    };
    return icons[type || 'task'] || 'task_alt';
  }

  getIssueTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      'task': 'Task',
      'bug': 'Bug',
      'story': 'Story',
      'epic': 'Epic'
    };
    return labels[type] || 'Task';
  }

  getIssueTypeClass(type?: string): string {
    return `issue-${type || 'task'}`;
  }

  // ============ STORY POINTS ============
  adjustStoryPoints(delta: number) {
    const current = this.taskStoryPoints || 0;
    const newValue = Math.max(0, current + delta);
    this.taskStoryPoints = newValue;
  }

  getStoryPointsClass(): string {
    const points = this.taskStoryPoints || 0;
    if (points <= 2) return 'sp-small';
    if (points <= 5) return 'sp-medium';
    if (points <= 8) return 'sp-large';
    return 'sp-xlarge';
  }

  // ============ TIME TRACKING SUMMARY ============
  getTotalStoryPoints(): number {
    return this.tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
  }

  getTotalTimeEstimateMinutes(): number {
    return this.tasks.reduce((sum, t) => sum + (t.timeEstimate || 0), 0);
  }

  getTotalTimeSpentMinutes(): number {
    return this.tasks.reduce((sum, t) => sum + (t.timeSpent || 0), 0);
  }

  formatMinutesToHours(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  }

  // ============ FILTERED TASKS ============
  getFilteredTasksByColumn(columnId: string): Task[] {
    const tasks = this.filteredTasksByColumn[columnId] || [];
    return tasks;
  }

  // ============ RICH EDITOR ============
  formatDoc(command: string, value?: string) {
    document.execCommand(command, false, (value ?? null) as any);
  }

  changeFontSize(event: Event) {
    const select = event.target as HTMLSelectElement;
    const size = select.value;
    document.execCommand('fontSize', false, '7');
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const fontElements = range.commonAncestorContainer.parentElement?.closest('font') as HTMLElement | null;
    if (fontElements) {
      fontElements.removeAttribute('size');
      fontElements.style.fontSize = this.getFontSizePx(size);
    }
  }

  private getFontSizePx(value: string): string {
    const map: Record<string, string> = {
      '3': '12px', '4': '14px', '5': '18px', '6': '24px'
    };
    return map[value] ?? '14px';
  }

  insertLink() {
    const url = prompt('Nhập URL:', 'https://');
    if (url) {
      document.execCommand('createLink', false, url);
    }
  }

  insertImage() {
    const url = prompt('Nhập URL ảnh:', 'https://');
    if (url) {
      document.execCommand('insertImage', false, url);
    }
  }

  insertVideo() {
    const url = prompt('Nhập URL video (YouTube/Vimeo):', 'https://');
    if (!url) return;

    let embedUrl = url;
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
    if (ytMatch) {
      embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}`;
      this.insertVideoEmbed(embedUrl);
      return;
    }

    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
      this.insertVideoEmbed(embedUrl);
      return;
    }

    this.insertVideoEmbed(embedUrl);
  }

  private insertVideoEmbed(url: string) {
    const html = `<div class="video-embed"><iframe src="${url}" frameborder="0" allowfullscreen style="width:100%;height:315px;border-radius:8px;"></iframe></div><p></p>`;
    document.execCommand('insertHTML', false, html);
  }

  onEditorInput(event: Event) {
    // NOTE: We intentionally do NOT update this.taskDescription here.
    // Setting the binding causes Angular to re-render [innerHTML] which
    // resets the cursor position. taskDescription is synced on blur/save.
  }

  onEditorBlur(event: Event) {
    const target = event.target as HTMLElement;
    this.taskDescription = target.innerHTML;
  }

  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
  }

  sanitizeHtml(html: string): SafeHtml {
    if (!html) return '';
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  stripHtml(html: string): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
  }

  openReviewDialog(task: Task, fromColumnId: string) {
    const ref = this.dialog.open(ReviewDialog, {
      width: '600px',
      maxWidth: '95vw',
      data: { task, users: this.users, currentUserId: this.currentUserId },
      panelClass: 'review-dialog-panel',
    });

    ref.afterClosed().subscribe(result => {
      if (!result) {
        this.organizeTasks();
        this.cdr.markForCheck();
        return;
      }
      this.loadBoardData();
      this.snackBar.open('Đã gửi task sang Review!', 'Đóng', { duration: 3000 });
    });
  }

  // ============ BULK ACTIONS ============
  toggleBulkSelectMode() {
    this.bulkSelectMode = !this.bulkSelectMode;
    if (!this.bulkSelectMode) {
      this.clearSelection();
    }
    this.cdr.markForCheck();
  }

  toggleTaskSelection(taskId: string) {
    if (this.selectedTasks.has(taskId)) {
      this.selectedTasks.delete(taskId);
    } else {
      this.selectedTasks.add(taskId);
    }
    this.cdr.markForCheck();
  }

  isTaskSelected(taskId: string): boolean {
    return this.selectedTasks.has(taskId);
  }

  selectAllInColumn(columnId: string) {
    const tasks = this.tasksByColumn[columnId] || [];
    tasks.forEach(task => {
      if (task.id) {
        this.selectedTasks.add(task.id);
      }
    });
    this.cdr.markForCheck();
  }

  selectAllTasks() {
    this.tasks.forEach(task => {
      if (task.id) {
        this.selectedTasks.add(task.id);
      }
    });
    this.cdr.markForCheck();
  }

  clearSelection() {
    this.selectedTasks.clear();
    this.bulkMoveColumnId = null;
    this.bulkAssignUserId = null;
    this.bulkAddLabelId = null;
    this.cdr.markForCheck();
  }

  getSelectedCount(): number {
    return this.selectedTasks.size;
  }

  hasSelection(): boolean {
    return this.selectedTasks.size > 0;
  }

  async bulkMoveTasks(targetColumnId: string) {
    if (!this.hasSelection()) return;

    const updates: Promise<void>[] = [];
    this.selectedTasks.forEach(taskId => {
      updates.push(this.firestore.updateTask(taskId, { columnId: targetColumnId }));
    });

    try {
      await Promise.all(updates);
      this.snackBar.open(`Đã di chuyển ${this.selectedTasks.size} task(s)`, 'Đóng', { duration: 3000 });
      this.clearSelection();
      this.organizeTasks();
      this.cdr.markForCheck();
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  async bulkAssignTasks(userId: string) {
    if (!this.hasSelection()) return;

    const updates: Promise<void>[] = [];
    this.selectedTasks.forEach(taskId => {
      updates.push(this.firestore.updateTask(taskId, { assigneeId: userId }));
    });

    try {
      await Promise.all(updates);
      this.snackBar.open(`Đã giao ${this.selectedTasks.size} task(s) cho người dùng`, 'Đóng', { duration: 3000 });
      this.clearSelection();
      this.loadBoardData();
      this.cdr.markForCheck();
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  async bulkAddLabel(labelId: string) {
    if (!this.hasSelection()) return;

    const updates: Promise<void>[] = [];
    this.selectedTasks.forEach(taskId => {
      const task = this.tasks.find(t => t.id === taskId);
      if (task) {
        const currentLabelIds = task.labelIds || [];
        if (!currentLabelIds.includes(labelId)) {
          updates.push(this.firestore.updateTask(taskId, {
            labelIds: [...currentLabelIds, labelId]
          }));
        }
      }
    });

    try {
      await Promise.all(updates);
      this.snackBar.open(`Đã thêm nhãn cho ${this.selectedTasks.size} task(s)`, 'Đóng', { duration: 3000 });
      this.clearSelection();
      this.loadBoardData();
      this.cdr.markForCheck();
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  async bulkDeleteTasks() {
    if (!this.hasSelection()) return;

    const count = this.selectedTasks.size;
    const confirmed = confirm(`Bạn có chắc muốn xóa ${count} task(s) đã chọn? Hành động này không thể hoàn tác.`);
    if (!confirmed) return;

    const deletes: Promise<void>[] = [];
    this.selectedTasks.forEach(taskId => {
      deletes.push(this.firestore.deleteTask(taskId));
    });

    try {
      await Promise.all(deletes);
      this.snackBar.open(`Đã xóa ${count} task(s)`, 'Đóng', { duration: 3000 });
      this.clearSelection();
      this.loadBoardData();
      this.cdr.markForCheck();
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }
}
