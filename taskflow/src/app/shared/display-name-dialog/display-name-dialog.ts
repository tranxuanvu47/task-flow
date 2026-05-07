import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-display-name-dialog',
  standalone: false,
  templateUrl: './display-name-dialog.html',
  styleUrl: './display-name-dialog.scss',
})
export class DisplayNameDialog {
  name: string;

  constructor(
    @Inject(MAT_DIALOG_DATA) data: { name: string },
    private dialogRef: MatDialogRef<DisplayNameDialog>
  ) {
    this.name = data.name || '';
  }

  cancel() {
    this.dialogRef.close();
  }

  save() {
    const trimmed = this.name.trim();
    if (trimmed) this.dialogRef.close(trimmed);
  }
}
