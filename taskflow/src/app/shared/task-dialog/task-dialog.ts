import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Task, UserProfile, AppNotification } from '../../core/models/interfaces';
import { FirestoreService } from '../../core/services/firestore';
import { AuthService } from '../../core/services/auth';
import { Observable } from 'rxjs';
import { Timestamp } from 'firebase/firestore';

@Component({
  selector: 'app-task-dialog',
  standalone: false,
  templateUrl: './task-dialog.html',
  styleUrl: './task-dialog.scss',
})
export class TaskDialog implements OnInit {
  task: Task;
  users$: Observable<UserProfile[]>;
  allUsers: UserProfile[] = [];
  currentUser?: UserProfile | null;
  reporterName: string = '';

  constructor(
    public dialogRef: MatDialogRef<TaskDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { task: Task, boardId: string },
    private firestore: FirestoreService,
    private auth: AuthService
  ) {
    this.task = { ...data.task };
    this.users$ = this.firestore.getUsers();
  }

  ngOnInit() {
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

  async save() {
    const oldAssigneeId = this.data.task.assigneeId;
    await this.firestore.updateTask(this.task.id!, this.task);

    if (this.task.assigneeId && this.task.assigneeId !== oldAssigneeId) {
      const notification: AppNotification = {
        userId: this.task.assigneeId,
        taskId: this.task.id,
        message: `Bạn vừa được giao task mới: ${this.task.title}`,
        isRead: false,
        createdAt: new Date()
      };
      await this.firestore.addNotification(notification);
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
}
