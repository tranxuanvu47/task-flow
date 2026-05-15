import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Task, UserProfile, AppNotification } from '../../core/models/interfaces';
import { FirestoreService } from '../../core/services/firestore';
import { AuthService } from '../../core/services/auth';
import { Observable } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

export interface ReviewDialogData {
  task: Task;
  users: UserProfile[];
  currentUserId: string;
}

@Component({
  selector: 'app-review-dialog',
  standalone: false,
  templateUrl: './review-dialog.html',
  styleUrl: './review-dialog.scss',
})
export class ReviewDialog implements OnInit {
  task!: Task;
  users: UserProfile[] = [];
  currentUserId: string = '';
  reviewNote: string = '';
  reviewerId: string = '';
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<ReviewDialog>,
    @Inject(MAT_DIALOG_DATA) public data: ReviewDialogData,
    private firestore: FirestoreService,
    private auth: AuthService
  ) {
    this.task = { ...data.task };
    this.users = data.users.filter(u => u.uid !== data.currentUserId);
    this.currentUserId = data.currentUserId;
    this.reviewNote = data.task.reviewNote || '';
    this.reviewerId = data.task.reviewerId || '';
  }

  ngOnInit() {}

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
    if (url) document.execCommand('createLink', false, url);
  }

  insertImage() {
    const url = prompt('Nhập URL ảnh:', 'https://');
    if (url) document.execCommand('insertImage', false, url);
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
    // NOTE: We intentionally do NOT update this.reviewNote here.
    // Setting the binding causes Angular to re-render [innerHTML] which
    // resets the cursor position. Description is synced on blur/submit.
  }

  onEditorBlur(event: Event) {
    const target = event.target as HTMLElement;
    this.reviewNote = target.innerHTML;
  }

  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
  }

  async submitReview() {
    if (this.saving) return;

    // Sync description from editor DOM in case user never blurred
    const editorEl = document.querySelector('.review-dialog-wrapper .description-editor') as HTMLElement;
    if (editorEl) this.reviewNote = editorEl.innerHTML;

    if (!this.reviewNote || this.reviewNote === '<br>' || this.reviewNote === '<p><br></p>') {
      alert('Vui lòng nhập mô tả các mục đã làm trước khi gửi review.');
      return;
    }

    if (!this.reviewerId) {
      alert('Vui lòng chọn người review.');
      return;
    }

    this.saving = true;

    try {
      await this.firestore.updateTask(this.task.id!, {
        columnId: 'review',
        reviewNote: this.reviewNote,
        reviewerId: this.reviewerId,
        assigneeId: this.reviewerId,
      });

      const notification: AppNotification = {
        userId: this.reviewerId,
        taskId: this.task.id,
        message: `Task "${this.task.title}" cần được review.`,
        isRead: false,
        createdAt: new Date()
      };
      await this.firestore.addNotification(notification);

      this.dialogRef.close({ success: true });
    } catch (error: any) {
      alert('Lỗi: ' + error.message);
      this.saving = false;
    }
  }

  cancel() {
    this.dialogRef.close(null);
  }
}
