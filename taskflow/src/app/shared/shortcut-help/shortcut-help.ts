import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Shortcut } from '../../core/services/keyboard-shortcut.service';

@Component({
  selector: 'app-shortcut-help',
  standalone: false,
  templateUrl: './shortcut-help.html',
  styleUrl: './shortcut-help.scss',
})
export class ShortcutHelpDialog {
  shortcuts: Shortcut[];

  constructor(
    public dialogRef: MatDialogRef<ShortcutHelpDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { shortcuts: Shortcut[] }
  ) {
    this.shortcuts = data.shortcuts;
  }

  getNavigationShortcuts(): Shortcut[] {
    return this.shortcuts.filter(s => s.category === 'navigation');
  }

  getActionShortcuts(): Shortcut[] {
    return this.shortcuts.filter(s => s.category === 'actions');
  }

  getGeneralShortcuts(): Shortcut[] {
    return this.shortcuts.filter(s => s.category === 'general');
  }

  close() {
    this.dialogRef.close();
  }
}
