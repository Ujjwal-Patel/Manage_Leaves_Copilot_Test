import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  confirmColor?: 'primary' | 'warn' | 'accent';
  showCommentField?: boolean;
  commentLabel?: string;
  commentRequired?: boolean;
}

export interface ConfirmDialogResult {
  confirmed: boolean;
  comment?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p class="dialog-message">{{ data.message }}</p>
      @if (data.showCommentField) {
        <mat-form-field class="comment-field" appearance="outline">
          <mat-label>{{ data.commentLabel ?? 'Comments' }}</mat-label>
          <textarea
            matInput
            [formControl]="commentCtrl"
            rows="3"
            placeholder="Add a note (optional)"></textarea>
        </mat-form-field>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button (click)="close(false)">Cancel</button>
      <button
        mat-flat-button
        [color]="data.confirmColor ?? 'primary'"
        [disabled]="data.commentRequired && !commentCtrl.value?.trim()"
        (click)="close(true)">
        {{ data.confirmLabel ?? 'Confirm' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dialog-message {
        color: var(--mat-sys-on-surface-variant);
        margin-bottom: 0;
      }
      .comment-field {
        width: 100%;
        margin-top: 16px;
      }
      mat-dialog-actions {
        gap: 8px;
        padding-bottom: 16px;
      }
    `,
  ],
})
export class ConfirmDialog {
  readonly data: ConfirmDialogData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ConfirmDialog>);

  readonly commentCtrl = new FormControl('');

  close(confirmed: boolean): void {
    const result: ConfirmDialogResult = {
      confirmed,
      comment: confirmed ? (this.commentCtrl.value ?? '') : undefined,
    };
    this.dialogRef.close(result);
  }
}
