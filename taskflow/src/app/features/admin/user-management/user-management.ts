import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FirestoreService } from '../../../core/services/firestore';
import { AuthService } from '../../../core/services/auth';
import { UserProfile } from '../../../core/models/interfaces';
import { Subscription } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

interface UserStats {
  total: number;
  active: number;
  inactive: number;
  admins: number;
  managers: number;
  members: number;
}

@Component({
  selector: 'app-user-management',
  standalone: false,
  templateUrl: './user-management.html',
  styleUrl: './user-management.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserManagement implements OnInit, OnDestroy {
  users: UserProfile[] = [];
  filteredUsers: UserProfile[] = [];
  loading = true;
  currentUser: UserProfile | null = null;

  // Filters
  searchQuery = '';
  roleFilter: string = '';
  statusFilter: string = '';

  // Stats
  stats: UserStats = { total: 0, active: 0, inactive: 0, admins: 0, managers: 0, members: 0 };

  // Dialog state
  showEditDialog = false;
  editingUser: UserProfile | null = null;
  editRole: string = '';
  editActive: boolean = true;
  editDisplayName: string = '';
  saving = false;

  private sub = new Subscription();

  constructor(
    private firestore: FirestoreService,
    private auth: AuthService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.sub.add(
      this.auth.user$.subscribe(user => {
        this.currentUser = user;
        this.cdr.markForCheck();
      })
    );

    this.sub.add(
      this.firestore.getUsers().subscribe({
        next: users => {
          this.users = users;
          this.applyFilters();
          this.computeStats();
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

  computeStats() {
    this.stats = {
      total: this.users.length,
      active: this.users.filter(u => u.isActive).length,
      inactive: this.users.filter(u => !u.isActive).length,
      admins: this.users.filter(u => u.role === 'admin').length,
      managers: this.users.filter(u => u.role === 'manager').length,
      members: this.users.filter(u => u.role === 'member').length,
    };
  }

  applyFilters() {
    let result = [...this.users];

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(u =>
        u.displayName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q)
      );
    }

    if (this.roleFilter) {
      result = result.filter(u => u.role === this.roleFilter);
    }

    if (this.statusFilter) {
      const active = this.statusFilter === 'active';
      result = result.filter(u => u.isActive === active);
    }

    this.filteredUsers = result;
    this.cdr.markForCheck();
  }

  onSearch() {
    this.applyFilters();
  }

  onRoleFilterChange() {
    this.applyFilters();
  }

  onStatusFilterChange() {
    this.applyFilters();
  }

  clearFilters() {
    this.searchQuery = '';
    this.roleFilter = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  // ============ AVATAR HELPERS ============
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

  isCurrentUser(uid: string): boolean {
    return this.currentUser?.uid === uid;
  }

  // ============ EDIT USER ============
  openEditDialog(user: UserProfile) {
    this.editingUser = user;
    this.editRole = user.role;
    this.editActive = user.isActive;
    this.editDisplayName = user.displayName;
    this.showEditDialog = true;
    this.cdr.markForCheck();
  }

  closeEditDialog() {
    this.showEditDialog = false;
    this.editingUser = null;
    this.cdr.markForCheck();
  }

  async saveUserEdit() {
    if (!this.editingUser?.uid || this.saving) return;

    this.saving = true;
    this.cdr.markForCheck();

    try {
      await this.firestore.updateUser(this.editingUser.uid, {
        role: this.editRole as 'admin' | 'manager' | 'member',
        isActive: this.editActive,
        displayName: this.editDisplayName.trim() || this.editingUser.displayName,
      });
      this.snackBar.open('Cập nhật người dùng thành công!', 'Đóng', { duration: 3000 });
      this.closeEditDialog();
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  async toggleUserStatus(user: UserProfile) {
    if (!user.uid || this.isCurrentUser(user.uid)) {
      this.snackBar.open('Bạn không thể tự khóa tài khoản của mình!', 'Đóng', { duration: 3000 });
      return;
    }

    const newStatus = !user.isActive;
    const action = newStatus ? 'kích hoạt' : 'vô hiệu hóa';

    const confirmed = confirm(`Bạn có chắc muốn ${action} tài khoản của "${user.displayName}" không?`);
    if (!confirmed) return;

    try {
      await this.firestore.updateUser(user.uid, { isActive: newStatus });
      this.snackBar.open(`Đã ${action} tài khoản!`, 'Đóng', { duration: 3000 });
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  async changeRole(user: UserProfile, newRole: string) {
    if (!user.uid) return;

    try {
      await this.firestore.updateUser(user.uid, {
        role: newRole as 'admin' | 'manager' | 'member',
      });
      this.snackBar.open(`Đã đổi vai trò thành "${this.getRoleLabel(newRole)}"!`, 'Đóng', { duration: 3000 });
    } catch (error: any) {
      this.snackBar.open('Lỗi: ' + error.message, 'Đóng', { duration: 5000 });
    }
  }

  getRoleLabel(role: string): string {
    switch (role) {
      case 'admin': return 'Quản trị viên';
      case 'manager': return 'Quản lý';
      case 'member': return 'Thành viên';
      default: return role;
    }
  }

  getRoleIcon(role: string): string {
    switch (role) {
      case 'admin': return 'admin_panel_settings';
      case 'manager': return 'manage_accounts';
      case 'member': return 'person';
      default: return 'person';
    }
  }

  getRoleColor(role: string): string {
    switch (role) {
      case 'admin': return '#de350b';
      case 'manager': return '#6554c0';
      case 'member': return '#0052cc';
      default: return '#6b778c';
    }
  }

  formatDate(value: any): string {
    if (!value) return '—';
    try {
      let date: Date;
      if (value && typeof value.toDate === 'function') {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else {
        return '—';
      }
      return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return '—';
    }
  }
}
