import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Sprint } from '../../core/models/interfaces';

@Component({
  selector: 'app-sprint-dialog',
  standalone: false,
  templateUrl: './sprint-dialog.html',
  styleUrl: './sprint-dialog.scss',
})
export class SprintDialog implements OnInit {
  sprint: Partial<Sprint>;
  isEditing: boolean;
  minDate = new Date();

  constructor(
    public dialogRef: MatDialogRef<SprintDialog>,
    @Inject(MAT_DIALOG_DATA) public data: { sprint?: Sprint; boardId: string }
  ) {
    this.isEditing = !!data.sprint;
    this.sprint = data.sprint
      ? { ...data.sprint }
      : {
          boardId: data.boardId,
          name: '',
          goal: '',
          startDate: null,
          endDate: null,
          status: 'planning',
          taskIds: [],
        };
  }

  ngOnInit() {}

  formatDate(date: any): string {
    if (!date) return '';
    const d = date?.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('vi-VN');
  }

  save() {
    if (!this.sprint.name?.trim()) {
      return;
    }
    this.dialogRef.close(this.sprint);
  }

  cancel() {
    this.dialogRef.close(null);
  }
}
