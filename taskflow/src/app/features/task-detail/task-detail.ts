import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FirestoreService } from '../../core/services/firestore';
import { AuthService } from '../../core/services/auth';
import { CommentService } from '../../core/services/comment.service';
import { LabelService } from '../../core/services/label.service';
import { ActivityService } from '../../core/services/activity.service';
import { Board, Task, UserProfile, Label, Comment, ActivityLog } from '../../core/models/interfaces';

@Component({
  selector: 'app-task-detail',
  standalone: false,
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetail implements OnInit, OnDestroy {
  boardId: string = '';
  taskId: string = '';
  task: Task | null = null;
  board: Board | null = null;
  currentUser?: UserProfile | null;
  currentUserId: string = '';

  users: UserProfile[] = [];
  usersMap: { [uid: string]: UserProfile } = {};

  comments: Comment[] = [];
  activities: ActivityLog[] = [];
  labels: Label[] = [];

  activeTab = 'details';
  activeTabIndex = 0;

  // Edit mode
  isEditing = false;
  editTitle = '';
  editDescription = '';
  editPriority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
  editAssigneeId = '';
  editDueDate: Date | null = null;
  editStartDate: Date | null = null;
  editLabelIds: string[] = [];

  // Comment input
  commentInput = '';
  editingCommentId: string | null = null;

  predefinedColors: string[] = [];

  loading = true;
  saving = false;

  private sub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private firestore: FirestoreService,
    private auth: AuthService,
    private commentService: CommentService,
    private labelService: LabelService,
    private activityService: ActivityService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.boardId = this.route.snapshot.paramMap.get('boardId') || '';
    this.taskId = this.route.snapshot.paramMap.get('taskId') || '';

    if (!this.boardId || !this.taskId) {
      this.router.navigate(['/boards']);
      return;
    }

    this.predefinedColors = this.labelService.getPredefinedColors();

    this.sub.add(
      this.auth.user$.subscribe(user => {
        if (user) {
          this.currentUser = user;
          this.currentUserId = user.uid;
        }
      })
    );

    this.sub.add(
      this.firestore.getUsers().subscribe(users => {
        this.users = users;
        this.usersMap = {};
        users.forEach(u => { this.usersMap[u.uid] = u; });
      })
    );

    this.loadTask();
    this.loadLabels();
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  loadTask() {
    this.loading = true;
    this.cdr.markForCheck();

    this.sub.add(
      this.firestore.getTask(this.taskId).subscribe({
        next: (task) => {
          if (!task) {
            this.snackBar.open('Task không tìm thấy', 'Đóng', { duration: 3000 });
            this.router.navigate(['/boards', this.boardId]);
            return;
          }
          this.task = task;
          this.loading = false;
          this.loadComments();
          this.loadActivities();
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Error loading task:', err);
          this.snackBar.open('Lỗi tải task', 'Đóng', { duration: 3000 });
          this.loading = false;
          this.cdr.markForCheck();
        }
      })
    );

    this.sub.add(
      this.firestore.getBoard(this.boardId).subscribe(board => {
        this.board = board || null;
        this.cdr.markForCheck();
      })
    );
  }

  loadComments() {
    this.sub.add(
      this.commentService.getComments(this.taskId).subscribe(comments => {
        this.comments = comments;
        this.cdr.markForCheck();
      })
    );
  }

  loadActivities() {
    this.sub.add(
      this.activityService.getActivitiesForTask(this.taskId).subscribe({
        next: (activities) => {
          this.activities = activities;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Error loading activities:', err);
        }
      })
    );
  }

  loadLabels() {
    this.sub.add(
      this.labelService.getLabels(this.boardId).subscribe(labels => {
        this.labels = labels;
      })
    );
  }

  startEditing() {
    if (!this.task) return;
    this.editTitle = this.task.title;
    this.editDescription = this.task.description || '';
    this.editPriority = this.task.priority;
    this.editAssigneeId = this.task.assigneeId || '';
    this.editDueDate = this.task.dueDate ? (this.task.dueDate?.toDate ? this.task.dueDate.toDate() : new Date(this.task.dueDate)) : null;
    this.editStartDate = this.task.startDate ? (this.task.startDate?.toDate ? this.task.startDate.toDate() : new Date(this.task.startDate)) : null;
    this.editLabelIds = this.task.labelIds || [];
    this.isEditing = true;
    this.cdr.markForCheck();
  }

  cancelEditing() {
    this.isEditing = false;
    this.cdr.markForCheck();
  }

  async saveTask() {
    if (!this.task?.id || !this.editTitle.trim()) return;

    this.saving = true;
    this.cdr.markForCheck();

    try {
      const oldAssigneeId = this.task.assigneeId;
      await this.firestore.updateTask(this.task.id, {
        title: this.editTitle.trim(),
        description: this.editDescription,
        priority: this.editPriority,
        assigneeId: this.editAssigneeId,
        dueDate: this.editDueDate || undefined,
        startDate: this.editStartDate || undefined,
        labelIds: this.editLabelIds,
      });

      if (this.editAssigneeId && this.editAssigneeId !== oldAssigneeId) {
        await this.firestore.addNotification({
          userId: this.editAssigneeId,
          taskId: this.task.id,
          message: `Bạn vừa được giao task: "${this.editTitle.trim()}"`,
          isRead: false,
          createdAt: new Date()
        });
      }

      this.isEditing = false;
      this.snackBar.open('Cập nhật thành công!', 'Đóng', { duration: 3000 });
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  // Comments
  submitComment() {
    if (!this.commentInput.trim() || !this.currentUser) return;
    this.commentService.addComment(this.taskId, this.currentUser.uid, this.commentInput.trim()).then(() => {
      this.commentInput = '';
      this.cdr.markForCheck();
    });
  }

  startEditComment(comment: Comment) {
    this.editingCommentId = comment.id!;
    this.commentInput = comment.content;
  }

  saveEditComment() {
    if (!this.editingCommentId || !this.commentInput.trim()) return;
    this.commentService.updateComment(this.editingCommentId, this.commentInput.trim()).then(() => {
      this.editingCommentId = null;
      this.commentInput = '';
      this.cdr.markForCheck();
    });
  }

  cancelEditComment() {
    this.editingCommentId = null;
    this.commentInput = '';
  }

  deleteComment(commentId: string) {
    if (!confirm('Xóa bình luận này?')) return;
    this.commentService.deleteComment(commentId);
  }

  // Labels
  toggleLabel(labelId: string) {
    if (this.editLabelIds.includes(labelId)) {
      this.editLabelIds = this.editLabelIds.filter(id => id !== labelId);
    } else {
      this.editLabelIds = [...this.editLabelIds, labelId];
    }
  }

  isLabelSelected(labelId: string): boolean {
    return this.editLabelIds.includes(labelId);
  }

  getLabelContrastColor(hexColor: string): string {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#172b4d' : '#ffffff';
  }

  // Navigation
  goBack() {
    this.router.navigate(['/boards', this.boardId]);
  }

  // Rich editor
  formatDoc(command: string) {
    document.execCommand(command, false, undefined);
  }

  onEditorInput(event: Event) {
    const target = event.target as HTMLElement;
    this.editDescription = target.innerHTML;
  }

  sanitizeHtml(html: string): SafeHtml {
    if (!html) return '';
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  stripHtml(html: string): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '').trim();
  }

  // Helpers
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

  getInitials(displayName: string): string {
    if (!displayName) return '?';
    const parts = displayName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  }

  getUserName(uid: string): string {
    return this.usersMap[uid]?.displayName || 'Người dùng';
  }

  formatDate(value: any): string {
    if (!value) return '';
    try {
      const date = value?.toDate ? value.toDate() : new Date(value);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  formatShortDate(value: any): string {
    if (!value) return '';
    try {
      const date = value?.toDate ? value.toDate() : new Date(value);
      return date.toLocaleDateString('vi-VN');
    } catch {
      return '';
    }
  }

  getRelativeTime(timestamp: any): string {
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

  getPriorityIcon(priority: string): string {
    switch (priority) {
      case 'Critical': return 'warning';
      case 'High': return 'arrow_upward';
      case 'Medium': return 'horizontal_rule';
      case 'Low': return 'arrow_downward';
      default: return 'remove';
    }
  }

  getIssueTypeIcon(type?: string): string {
    const icons: Record<string, string> = {
      'task': 'task_alt',
      'bug': 'bug_report',
      'story': 'auto_stories',
      'epic': 'rocket_launch'
    };
    return icons[type || 'task'] || 'task_alt';
  }

  getActivityIcon(action: string): string {
    const iconMap: Record<string, string> = {
      'created': 'add_circle',
      'updated': 'edit',
      'deleted': 'delete',
      'moved': 'swap_horiz',
      'commented': 'comment',
      'assigned': 'person_add',
    };
    return iconMap[action] || 'info';
  }

  getActivityIconColor(action: string): string {
    const colorMap: Record<string, string> = {
      'created': '#00875A',
      'updated': '#0052CC',
      'deleted': '#DE350B',
      'moved': '#FFAB00',
      'commented': '#6554C0',
      'assigned': '#00B8D9',
    };
    return colorMap[action] || '#6b778c';
  }

  isOverdue(): boolean {
    if (!this.task?.dueDate) return false;
    const due = this.task.dueDate?.toDate ? this.task.dueDate.toDate() : new Date(this.task.dueDate);
    return due < new Date() && this.task.columnId !== 'done';
  }

  getCurrentUserName(): string {
    return this.currentUser?.displayName || 'Tôi';
  }

  getAuthorName(authorId: string): string {
    return this.usersMap[authorId]?.displayName || 'Người dùng';
  }

  getLabelColor(labelId: string): string {
    const label = this.labels.find(l => l.id === labelId);
    return label?.color || '#ccc';
  }

  getLabelName(labelId: string): string {
    const label = this.labels.find(l => l.id === labelId);
    return label?.name || '';
  }
}
