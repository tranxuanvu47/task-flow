import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Board } from '../../core/models/interfaces';
import { FirestoreService } from '../../core/services/firestore';

export interface BoardEditDialogData {
  board: Board;
}

@Component({
  selector: 'app-board-edit-dialog',
  standalone: false,
  templateUrl: './board-edit-dialog.html',
  styleUrl: './board-edit-dialog.scss',
})
export class BoardEditDialog implements OnInit {
  board!: Board;
  title: string = '';
  description: string = '';
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<BoardEditDialog>,
    @Inject(MAT_DIALOG_DATA) public data: BoardEditDialogData,
    private firestore: FirestoreService
  ) {
    this.board = { ...data.board };
    this.title = data.board.title;
    this.description = data.board.description || '';
  }

  ngOnInit() {}

  async save() {
    if (this.saving || !this.title.trim() || !this.board.id) return;

    this.saving = true;
    try {
      await this.firestore.updateBoard(this.board.id, {
        title: this.title.trim(),
        description: this.description.trim(),
      });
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
