import { Component, Input, HostListener, OnInit, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/services/auth';
import { FirestoreService } from '../../core/services/firestore';
import { ThemeService } from '../../core/services/theme.service';
import { I18nService } from '../../core/services/i18n.service';
import { UserProfile, AppNotification } from '../../core/models/interfaces';
import { TaskDialogService } from '../../core/services/task-dialog.service';
import { DisplayNameDialog } from '../display-name-dialog/display-name-dialog';
import { SearchDialog } from '../search-dialog/search-dialog';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar implements OnInit, OnDestroy {
  @Input() user!: UserProfile;

  notifications: AppNotification[] = [];
  private notifSub?: Subscription;
  showNotificationPanel = false;

  // Pagination state
  notifPageSize = 10;
  notifHasMore = false;
  private currentNotifCount = 0;

  constructor(
    private auth: AuthService,
    private firestore: FirestoreService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private router: Router,
    private taskDialogService: TaskDialogService,
    public themeService: ThemeService,
    public i18n: I18nService
  ) {}

  ngOnInit() {
    this.loadNotifications();
  }

  toggleTheme() {
    this.themeService.toggle();
  }

  setLanguage(lang: 'en' | 'vi') {
    this.i18n.setLanguage(lang);
  }

  ngOnDestroy() {
    this.notifSub?.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.notification-wrapper')) {
      this.showNotificationPanel = false;
    }
  }

  openSearchDialog() {
    this.dialog.open(SearchDialog, {
      width: '640px',
      maxWidth: '95vw',
      panelClass: 'search-dialog-panel',
    });
  }

  loadNotifications(reset = false) {
    if (!this.user?.uid) return;
    console.log('[DEBUG] loadNotifications for user:', this.user.uid);
    this.notifSub?.unsubscribe();

    if (reset) {
      this.notifications = [];
      this.currentNotifCount = 0;
    }

    const loadCount = this.notifPageSize + 1;
    this.notifSub = this.firestore.getNotifications(this.user.uid, loadCount).subscribe({
      next: (notifs) => {
        this.notifHasMore = notifs.length > this.notifPageSize;
        if (this.notifHasMore) {
          this.notifications = notifs.slice(0, this.notifPageSize);
        } else {
          this.notifications = notifs;
        }
        this.currentNotifCount = this.notifications.length;
        console.log('[DEBUG] Navbar notifications:', this.notifications.length, this.notifications);
      },
      error: (err) => console.error('[DEBUG] Navbar notifications error:', err)
    });
  }

  loadMoreNotifications() {
    if (!this.notifHasMore || !this.user?.uid) return;
    this.notifSub?.unsubscribe();

    const loadCount = this.notifPageSize + 1;
    this.notifSub = this.firestore.getNotifications(this.user.uid, this.currentNotifCount + this.notifPageSize + 1).subscribe({
      next: (notifs) => {
        this.notifHasMore = notifs.length > this.currentNotifCount + this.notifPageSize;
        this.notifications = notifs.slice(0, this.currentNotifCount + this.notifPageSize);
        this.currentNotifCount = this.notifications.length;
      },
      error: (err) => console.error('[DEBUG] Load more notifications error:', err)
    });
  }

  get unreadCount(): number {
    return this.notifications.filter((n) => !n.isRead).length;
  }

  toggleNotificationPanel() {
    this.showNotificationPanel = !this.showNotificationPanel;
  }

  markAsRead(notification: AppNotification) {
    this.firestore.markNotificationRead(notification.id!);
  }

  async onNotificationClick(notification: AppNotification, event: Event) {
    event.stopPropagation();

    this.showNotificationPanel = false;
    this.firestore.markNotificationRead(notification.id!);

    if (!notification.taskId) return;

    this.firestore.getTask(notification.taskId).subscribe(async (task) => {
      if (!task) {
        this.snackBar.open('Task không tìm thấy', 'Đóng', { duration: 3000 });
        return;
      }
      this.taskDialogService.openTask({ taskId: task.id!, boardId: task.boardId! });
      if (this.router.url !== `/boards/${task.boardId}`) {
        await this.router.navigate(['/boards', task.boardId]);
      }
    });
  }

  markAllAsRead() {
    if (!this.user?.uid) return;
    this.firestore.markAllNotificationsRead(this.user.uid);
  }

  deleteNotification(notification: AppNotification, event: Event) {
    event.stopPropagation();
    if (!notification.id) return;
    this.firestore.deleteNotification(notification.id);
  }

  getNotifIcon(notification: AppNotification): string {
    if (notification.message?.toLowerCase().includes('review')) return 'rate_review';
    if (notification.message?.toLowerCase().includes('assigned') || notification.message?.toLowerCase().includes('được giao')) return 'person_add';
    if (notification.message?.toLowerCase().includes('comment') || notification.message?.toLowerCase().includes('bình luận')) return 'comment';
    return 'notifications';
  }

  getRelativeTime(timestamp: any): string {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'vừa xong';
    if (minutes < 60) return `${minutes} phút`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày`;
    return date.toLocaleDateString('vi-VN');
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

  openDisplayNameDialog() {
    this.dialog
      .open(DisplayNameDialog, {
        width: '360px',
        data: { name: this.user.displayName },
      })
      .afterClosed()
      .subscribe((name) => {
        if (!name) return;
        this.auth
          .updateDisplayName(name)
          .then(() => {
            this.snackBar.open('Đã cập nhật tên hiển thị', 'Đóng', { duration: 3000 });
          })
          .catch((e: Error) => {
            this.snackBar.open('Lỗi: ' + e.message, 'Đóng', { duration: 5000 });
          });
      });
  }

  logout() {
    this.auth.logout();
  }
}
