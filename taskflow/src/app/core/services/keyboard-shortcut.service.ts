import { Injectable, OnDestroy } from '@angular/core';
import { Subject, fromEvent } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

export interface Shortcut {
  key: string;
  description: string;
  category: 'navigation' | 'actions' | 'general';
  action: string;
}

@Injectable({ providedIn: 'root' })
export class KeyboardShortcutService implements OnDestroy {
  private destroy$ = new Subject<void>();
  private registeredShortcuts = new Map<string, (event: KeyboardEvent) => void>();
  private shortcutSubject = new Subject<{ key: string; event: KeyboardEvent }>();

  shortcuts$ = this.shortcutSubject.asObservable();

  private shortcuts: Shortcut[] = [
    { key: 'c', description: 'Tạo task mới', category: 'actions', action: 'create-task' },
    { key: '/', description: 'Tập trung thanh tìm kiếm', category: 'navigation', action: 'focus-search' },
    { key: 'j', description: 'Di chuyển đến task tiếp theo', category: 'navigation', action: 'next-task' },
    { key: 'k', description: 'Di chuyển đến task trước đó', category: 'navigation', action: 'prev-task' },
    { key: 'e', description: 'Sửa task đang chọn', category: 'actions', action: 'edit-task' },
    { key: '?', description: 'Mở trợ giúp phím tắt', category: 'general', action: 'show-help' },
    { key: 'Escape', description: 'Đóng hộp thoại', category: 'general', action: 'close-dialog' },
  ];

  constructor() {
    this.initKeyboardListener();
  }

  private initKeyboardListener() {
    fromEvent<KeyboardEvent>(document, 'keydown')
      .pipe(takeUntil(this.destroy$))
      .subscribe((event) => {
        const key = this.normalizeKey(event);
        
        // Don't trigger shortcuts when typing in input fields (except Escape)
        const target = event.target as HTMLElement;
        const isInputField = target.tagName === 'INPUT' || 
                            target.tagName === 'TEXTAREA' || 
                            target.isContentEditable ||
                            target.closest('[contenteditable="true"]');

        if (isInputField && key !== 'Escape') {
          return;
        }

        // Dispatch shortcut event
        this.shortcutSubject.next({ key, event });

        // Execute registered callback
        const callback = this.registeredShortcuts.get(key);
        if (callback) {
          event.preventDefault();
          callback(event);
        }
      });
  }

  private normalizeKey(event: KeyboardEvent): string {
    const key = event.key;
    
    // Handle special keys
    if (key === ' ') return 'Space';
    if (key === 'ArrowUp') return 'Up';
    if (key === 'ArrowDown') return 'Down';
    if (key === 'ArrowLeft') return 'Left';
    if (key === 'ArrowRight') return 'Right';
    
    return key;
  }

  registerShortcut(key: string, callback: (event: KeyboardEvent) => void) {
    this.registeredShortcuts.set(key, callback);
  }

  unregisterShortcut(key: string) {
    this.registeredShortcuts.delete(key);
  }

  getShortcuts(): Shortcut[] {
    return this.shortcuts;
  }

  getShortcutsByCategory(category: Shortcut['category']): Shortcut[] {
    return this.shortcuts.filter(s => s.category === category);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    this.registeredShortcuts.clear();
  }
}
