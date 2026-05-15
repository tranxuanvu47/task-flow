import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from './core/services/auth';
import { FirestoreService } from './core/services/firestore';
import { VoiceNotificationService } from './core/services/voice';
import { KeyboardShortcutService } from './core/services/keyboard-shortcut.service';
import { TaskDialogService } from './core/services/task-dialog.service';
import { ShortcutHelpDialog } from './shared/shortcut-help/shortcut-help';
import { switchMap, filter } from 'rxjs/operators';
import { Subject, fromEvent } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.scss'
})
export class App implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService,
    private firestore: FirestoreService,
    private voice: VoiceNotificationService,
    private keyboardService: KeyboardShortcutService,
    private dialog: MatDialog,
    private taskDialogService: TaskDialogService
  ) {}

  ngOnInit() {
    // Listen for notifications
    this.auth.user$.pipe(
      filter(user => !!user),
      switchMap(user => this.firestore.getNotifications(user!.uid))
    ).subscribe({
      next: notis => {
        console.log('[DEBUG] Notifications loaded:', notis.length, notis);
        const unread = notis.filter(n => !n.isRead);
        if (unread.length > 0) {
          this.voice.play();
        }
      },
      error: err => console.error('[DEBUG] Notifications error:', err)
    });

    // Register keyboard shortcuts
    this.registerKeyboardShortcuts();
  }

  private registerKeyboardShortcuts() {
    // Search shortcut (Ctrl+K / Cmd+K)
    fromEvent<KeyboardEvent>(document, 'keydown')
      .pipe(takeUntil(this.destroy$))
      .subscribe((event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
          event.preventDefault();
          this.openSearchDialog();
        }
      });

    // Create task shortcut (C key)
    this.keyboardService.registerShortcut('c', (event) => {
      const currentUrl = window.location.pathname;
      if (currentUrl.includes('/boards/')) {
        // On a board page, open the task dialog
        // This is handled by the board-detail component
        console.log('[Keyboard] Create task shortcut triggered');
      }
    });

    // Focus search bar (/)
    this.keyboardService.registerShortcut('/', (event) => {
      const searchInput = document.querySelector('.search-input') as HTMLInputElement;
      if (searchInput) {
        searchInput.focus();
      }
    });

    // Edit task (E key)
    this.keyboardService.registerShortcut('e', (event) => {
      console.log('[Keyboard] Edit task shortcut triggered');
    });

    // Show help (?)
    this.keyboardService.registerShortcut('?', (event) => {
      this.openShortcutHelp();
    });

    // Escape key
    this.keyboardService.registerShortcut('Escape', (event) => {
      // Close any open dialogs
      const dialogs = document.querySelectorAll('.cdk-overlay-container');
      if (dialogs.length > 0) {
        // The Material dialog will handle this automatically
      }
    });
  }

  openShortcutHelp() {
    this.dialog.open(ShortcutHelpDialog, {
      width: '560px',
      maxWidth: '95vw',
      data: {
        shortcuts: this.keyboardService.getShortcuts()
      },
      panelClass: 'shortcut-help-panel'
    });
  }

  openSearchDialog() {
    import('./shared/search-dialog/search-dialog').then(({ SearchDialog }) => {
      this.dialog.open(SearchDialog, {
        width: '640px',
        maxWidth: '95vw',
        panelClass: 'search-dialog-panel',
      });
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
