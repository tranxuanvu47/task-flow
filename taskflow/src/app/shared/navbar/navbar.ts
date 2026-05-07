import { Component, Input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth';
import { UserProfile } from '../../core/models/interfaces';
import { DisplayNameDialog } from '../display-name-dialog/display-name-dialog';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  @Input() user!: UserProfile;

  constructor(
    private auth: AuthService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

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
