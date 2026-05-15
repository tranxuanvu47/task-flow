import { Component, Inject, OnInit, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Task, UserProfile, AppNotification, Comment, Label, ActivityLog } from '../../core/models/interfaces';
import { FirestoreService } from '../../core/services/firestore';
import { AuthService } from '../../core/services/auth';
import { CommentService } from '../../core/services/comment.service';
import { LabelService } from '../../core/services/label.service';
import { ActivityService } from '../../core/services/activity.service';
import { Observable, Subscription } from 'rxjs';
import { Timestamp } from 'firebase/firestore';

@Component({
  selector: 'app-task-dialog',
  standalone: false,
  templateUrl: './task-dialog.html',
  styleUrl: './task-dialog.scss',
})
export class TaskDialog implements OnInit, OnDestroy {
  task: Task;
  users$: Observable<UserProfile[]>;
  allUsers: UserProfile[] = [];
  currentUser?: UserProfile | null;
  reporterName: string = '';

  // Story Points
  storyPointsOptions = [1, 2, 3, 5, 8, 13, 21];

  // Time tracking (in minutes)
  timeEstimateHours: number = 0;
  timeEstimateMinutes: number = 0;
  timeSpentHours: number = 0;
  timeSpentMinutes: number = 0;

  // Comments
  comments: Comment[] = [];
  private commentsSub?: Subscription;
  commentInput: string = '';
  editingCommentId: string | null = null;

  // Labels
  labels: Label[] = [];
  selectedLabelIds: string[] = [];
  predefinedColors: string[] = [];
  showLabelManager = false;
  newLabelName = '';
  newLabelColor = '#0052CC';
  private labelsSub?: Subscription;

  // Activity Timeline
  activities: ActivityLog[] = [];
  private activitiesSub?: Subscription;
  showActivityTimeline = false;
  private originalTask: Task;

  // Markdown Preview
  showMarkdownPreview = false;

  constructor(
    public dialogRef: MatDialogRef<TaskDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { task: Task, boardId: string },
    private firestore: FirestoreService,
    private auth: AuthService,
    private commentService: CommentService,
    private labelService: LabelService,
    private activityService: ActivityService
  ) {
    this.task = { ...data.task };
    this.originalTask = { ...data.task };
    this.users$ = this.firestore.getUsers();
  }

  ngOnInit() {
    console.log('[DEBUG] TaskDialog ngOnInit called');
    console.log('[DEBUG] task.assigneeId:', this.task.assigneeId);
    console.log('[DEBUG] task.priority:', this.task.priority);
    this.auth.user$.subscribe(user => {
      this.currentUser = user;
    });

    this.firestore.getUsers().subscribe(users => {
      this.allUsers = users;
      if (this.task.reporterId) {
        const reporter = users.find(u => u.uid === this.task.reporterId);
        if (reporter) {
          this.reporterName = reporter.displayName;
        }
      }
    });

    // Initialize issue type if not set
    if (!this.task.issueType) {
      this.task.issueType = 'task';
    }

    // Initialize time tracking fields
    if (this.task.timeEstimate) {
      this.timeEstimateHours = Math.floor(this.task.timeEstimate / 60);
      this.timeEstimateMinutes = this.task.timeEstimate % 60;
    }
    if (this.task.timeSpent) {
      this.timeSpentHours = Math.floor(this.task.timeSpent / 60);
      this.timeSpentMinutes = this.task.timeSpent % 60;
    }

    this.loadComments();
    this.loadLabels();
    this.loadActivities();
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

  getInitials(displayName: string): string {
    if (!displayName) return '?';
    const parts = displayName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  }

  getUserName(uid: string): string {
    const user = this.allUsers.find(u => u.uid === uid);
    return user?.displayName ?? '?';
  }

  getAssigneeName(): string {
    console.log('[DEBUG] getAssigneeName called, assigneeId:', this.task.assigneeId);
    const name = this.getUserName(this.task.assigneeId ?? '');
    console.log('[DEBUG] getAssigneeName result:', name);
    return name;
  }

  getPriorityIcon(priority: string): string {
    console.log('[DEBUG] getPriorityIcon called, priority:', priority);
    const map: Record<string, string> = {
      'Low': 'arrow_downward',
      'Medium': 'remove',
      'High': 'arrow_upward',
      'Critical': 'warning',
    };
    return map[priority] ?? 'remove';
  }

  getPriorityClass(priority: string): string {
    console.log('[DEBUG] getPriorityClass called, priority:', priority, '-> result:', this.getPriorityClassRaw(priority));
    return this.getPriorityClassRaw(priority);
  }

  private getPriorityClassRaw(priority: string): string {
    const map: Record<string, string> = {
      'Low': 'priority-low',
      'Medium': 'priority-medium',
      'High': 'priority-high',
      'Critical': 'priority-critical',
    };
    return map[priority] ?? 'priority-medium';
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

  formatShortDate(value: any): string {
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

  async save() {
    // Sync description from editor DOM in case user never blurred
    const editorEl = document.querySelector('.task-dialog-content .description-editor') as HTMLElement;
    if (editorEl) this.task.description = editorEl.innerHTML;

    const oldAssigneeId = this.originalTask.assigneeId;
    const oldColumnId = this.originalTask.columnId;
    const oldPriority = this.originalTask.priority;

    await this.firestore.updateTask(this.task.id!, {
      ...this.task,
      labelIds: this.selectedLabelIds,
    });

    if (this.task.assigneeId && this.task.assigneeId !== oldAssigneeId) {
      const notification: AppNotification = {
        userId: this.task.assigneeId,
        taskId: this.task.id,
        message: `Bạn vừa được giao task mới: ${this.task.title}`,
        isRead: false,
        createdAt: new Date()
      };
      console.log('[DEBUG] Creating notification (update):', notification);
      await this.firestore.addNotification(notification);
      console.log('[DEBUG] Notification created (update) successfully');

      if (this.currentUser) {
        await this.activityService.logTaskAssigned(
          this.task.id!,
          this.task.boardId,
          this.currentUser.uid,
          this.currentUser.displayName,
          oldAssigneeId ?? null,
          this.task.assigneeId
        );
      }
    }

    if (this.task.columnId !== oldColumnId && this.currentUser) {
      await this.activityService.logTaskMoved(
        this.task.id!,
        this.task.boardId,
        this.currentUser.uid,
        this.currentUser.displayName,
        oldColumnId,
        this.task.columnId
      );
    }

    if (this.task.priority !== oldPriority && this.currentUser) {
      await this.activityService.logTaskUpdated(
        this.task.id!,
        this.task.boardId,
        this.currentUser.uid,
        this.currentUser.displayName,
        'priority',
        oldPriority,
        this.task.priority
      );
    }

    this.dialogRef.close(this.task);
  }

  async delete() {
    if (!this.task.id) return;
    const confirmed = confirm(`Bạn có chắc muốn xóa task "${this.task.title}" không?`);
    if (!confirmed) return;

    try {
      await this.firestore.deleteTask(this.task.id);
      this.dialogRef.close({ deleted: true });
    } catch (error: any) {
      alert('Lỗi xóa task: ' + error.message);
    }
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
    // NOTE: We intentionally do NOT update this.task.description here.
    // Setting the binding causes Angular to re-render [innerHTML] which
    // resets the cursor position. Description is synced on blur/save.
  }

  onEditorBlur(event: Event) {
    const target = event.target as HTMLElement;
    this.task.description = target.innerHTML;
  }

  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
  }

  // ============ COMMENTS ============
  loadComments() {
    if (!this.task?.id) return;
    this.commentsSub = this.commentService.getComments(this.task.id).subscribe(comments => {
      this.comments = comments;
    });
  }

  submitComment() {
    if (!this.commentInput.trim() || !this.task?.id || !this.currentUser?.uid) return;
    const taskId = this.task.id;
    const boardId = this.task.boardId;
    this.commentService.addComment(taskId, this.currentUser.uid, this.commentInput.trim()).then(async () => {
      if (this.currentUser) {
        await this.activityService.logCommentAdded(
          taskId,
          boardId,
          this.currentUser.uid,
          this.currentUser.displayName
        );
      }
      this.commentInput = '';
    });
  }

  startEditComment(comment: Comment) {
    this.editingCommentId = comment.id!;
  }

  saveEditComment(comment: Comment) {
    if (!this.commentInput.trim()) return;
    this.commentService.updateComment(comment.id!, this.commentInput.trim()).then(() => {
      this.editingCommentId = null;
      this.commentInput = '';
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

  getCurrentUserName(): string {
    return this.currentUser?.displayName || 'Tôi';
  }

  getAuthorName(authorId: string): string {
    const user = this.allUsers.find(u => u.uid === authorId);
    return user?.displayName || 'Người dùng';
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

  // ============ LABELS ============
  loadLabels() {
    if (!this.task?.boardId) return;
    this.predefinedColors = this.labelService.getPredefinedColors();
    this.labelsSub = this.labelService.getLabels(this.task.boardId).subscribe(labels => {
      this.labels = labels;
    });
    this.selectedLabelIds = this.task.labelIds || [];
  }

  isLabelSelected(labelId: string): boolean {
    return this.selectedLabelIds.includes(labelId);
  }

  toggleLabel(labelId: string) {
    if (this.selectedLabelIds.includes(labelId)) {
      this.selectedLabelIds = this.selectedLabelIds.filter(id => id !== labelId);
    } else {
      this.selectedLabelIds = [...this.selectedLabelIds, labelId];
    }
  }

  async saveLabelsToTask() {
    if (!this.task?.id) return;
    await this.firestore.updateTask(this.task.id, { labelIds: this.selectedLabelIds });
  }

  async createNewLabel() {
    if (!this.newLabelName.trim() || !this.task?.boardId) return;
    const id = await this.labelService.createLabel(
      this.task.boardId,
      this.newLabelName.trim(),
      this.newLabelColor
    );
    this.selectedLabelIds = [...this.selectedLabelIds, id];
    this.newLabelName = '';
    this.saveLabelsToTask();
  }

  getLabelById(labelId: string): Label | undefined {
    return this.labels.find(l => l.id === labelId);
  }

  getLabelContrastColor(hexColor: string): string {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#172b4d' : '#ffffff';
  }

  // ============ ACTIVITY TIMELINE ============
  loadActivities() {
    if (!this.task?.id) return;
    this.activitiesSub = this.activityService.getActivitiesForTask(this.task.id).subscribe({
      next: (activities) => { this.activities = activities; },
      error: (err) => { console.error('Error loading activities:', err); }
    });
  }

  toggleActivityTimeline() {
    this.showActivityTimeline = !this.showActivityTimeline;
  }

  toggleMarkdownPreview() {
    this.showMarkdownPreview = !this.showMarkdownPreview;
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

  getActivityDescription(activity: ActivityLog): string {
    switch (activity.action) {
      case 'created':
        return 'đã tạo task';
      case 'updated':
        return `đã cập nhật ${this.getFieldLabel(activity.field)}`;
      case 'deleted':
        return 'đã xóa task';
      case 'moved':
        return `đã chuyển từ "${this.getColumnLabel(activity.oldValue)}" sang "${this.getColumnLabel(activity.newValue)}"`;
      case 'commented':
        return 'đã bình luận';
      case 'assigned':
        return `đã giao cho ${this.getUserName(activity.newValue ?? '')}`;
      default:
        return activity.action;
    }
  }

  getFieldLabel(field: string | null): string {
    if (!field) return '';
    const labels: Record<string, string> = {
      'priority': 'độ ưu tiên',
      'title': 'tiêu đề',
      'description': 'mô tả',
      'assignee': 'người thực hiện',
      'column': 'cột',
      'dueDate': 'ngày hết hạn',
    };
    return labels[field] || field;
  }

  getColumnLabel(columnId: string | null): string {
    if (!columnId) return '';
    const labels: Record<string, string> = {
      'todo': 'To Do',
      'inprogress': 'In Progress',
      'review': 'Review',
      'done': 'Done',
    };
    return labels[columnId] || columnId;
  }

  getActivityChangeText(activity: ActivityLog): string {
    if (activity.action === 'updated' && activity.field && activity.oldValue !== null && activity.newValue !== null) {
      return `${activity.oldValue} → ${activity.newValue}`;
    }
    return '';
  }

  // ============ STORY POINTS ============
  adjustStoryPoints(delta: number) {
    const current = this.task.storyPoints || 0;
    const newValue = Math.max(0, current + delta);
    this.task.storyPoints = newValue;
  }

  getStoryPointsClass(): string {
    const points = this.task.storyPoints || 0;
    if (points <= 2) return 'sp-small';
    if (points <= 5) return 'sp-medium';
    if (points <= 8) return 'sp-large';
    return 'sp-xlarge';
  }

  // ============ TIME TRACKING ============
  updateTimeEstimate() {
    this.task.timeEstimate = (this.timeEstimateHours * 60) + this.timeEstimateMinutes;
  }

  updateTimeSpent() {
    this.task.timeSpent = (this.timeSpentHours * 60) + this.timeSpentMinutes;
  }

  formatMinutesToHoursMinutes(minutes: number): { hours: number; mins: number } {
    return {
      hours: Math.floor(minutes / 60),
      mins: minutes % 60
    };
  }

  ngOnDestroy() {
    this.commentsSub?.unsubscribe();
    this.labelsSub?.unsubscribe();
    this.activitiesSub?.unsubscribe();
  }
}
