import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { Employee } from '../../../shared/interfaces/employee.interface';
import { LeaveBalance } from '../../../shared/interfaces/leave-balance.interface';
import { LeaveType } from '../../../shared/interfaces/leave-type.interface';
import { InMemoryData } from '../../../store/in-memory-data';
import { LeaveRequestService } from '../leave-request';

@Component({
  selector: 'app-apply-leave',
  imports: [
    ReactiveFormsModule,
    RouterModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
    MatIconModule,
    MatDividerModule,
  ],
  templateUrl: './apply-leave.html',
  styleUrl: './apply-leave.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplyLeave implements OnInit {
  private readonly auth = inject(Auth);
  private readonly store = inject(InMemoryData);
  private readonly leaveRequestService = inject(LeaveRequestService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);

  readonly isHrAdmin = this.auth.isHrAdmin;
  readonly currentUser = this.auth.user;

  readonly leaveTypes = signal<LeaveType[]>([]);
  readonly employees = signal<Employee[]>([]);

  /** null = not yet selected, LeaveBalance = found, 'missing' = no record for this type */
  readonly selectedBalance = signal<LeaveBalance | 'missing' | null>(null);
  readonly workingDays = signal<number>(0);

  readonly form = this.fb.group({
    employeeId: [''],
    leaveTypeId: ['', Validators.required],
    fromDate: [null as Date | null, Validators.required],
    toDate: [null as Date | null, Validators.required],
    reason: ['', Validators.required],
  });

  /** Disables Saturday (6) and Sunday (0) in both datepickers */
  readonly weekdayFilter = (d: Date | null): boolean => {
    const day = (d ?? new Date()).getDay();
    return day !== 0 && day !== 6;
  };

  readonly canSubmit = computed(() => {
    const balance = this.selectedBalance();
    return (
      this.form.valid &&
      this.workingDays() > 0 &&
      balance !== null &&
      balance !== 'missing'
    );
  });

  get usagePercent(): number {
    const b = this.balanceRecord;
    if (!b || b.totalAllocated === 0) return 0;
    return Math.min(100, Math.round((b.used / b.totalAllocated) * 100));
  }

  get balanceRecord(): LeaveBalance | null {
    const b = this.selectedBalance();
    if (!b || b === 'missing') return null;
    return b;
  }

  get balanceRemaining(): number {
    const b = this.balanceRecord;
    if (!b) return 0;
    return b.totalAllocated + b.carryForward - b.used;
  }

  ngOnInit(): void {
    this.leaveTypes.set(this.leaveRequestService.getLeaveTypes());

    if (this.isHrAdmin()) {
      this.employees.set(this.leaveRequestService.getActiveEmployees());
      this.form.get('employeeId')!.setValue(this.currentUser()!.employeeId);
    }

    this.form.get('leaveTypeId')!.valueChanges.subscribe(() => this.refreshBalance());
    this.form.get('fromDate')!.valueChanges.subscribe(() => this.refreshDays());
    this.form.get('toDate')!.valueChanges.subscribe(() => this.refreshDays());

    if (this.isHrAdmin()) {
      this.form.get('employeeId')!.valueChanges.subscribe(() => this.refreshBalance());
    }
  }

  private targetEmployeeId(): string {
    if (this.isHrAdmin()) {
      return (
        this.form.get('employeeId')!.value || this.currentUser()!.employeeId
      );
    }
    return this.currentUser()!.employeeId;
  }

  private refreshBalance(): void {
    const leaveTypeId = this.form.get('leaveTypeId')!.value;
    if (!leaveTypeId) {
      this.selectedBalance.set(null);
      return;
    }
    const balance = this.leaveRequestService.getBalance(
      this.targetEmployeeId(),
      leaveTypeId,
    );
    this.selectedBalance.set(balance ?? 'missing');
  }

  private refreshDays(): void {
    const from = this.form.get('fromDate')!.value as Date | null;
    const to = this.form.get('toDate')!.value as Date | null;
    if (!from || !to || from > to) {
      this.workingDays.set(0);
      return;
    }
    this.workingDays.set(this.leaveRequestService.calcWorkingDays(from, to));
  }

  onSubmit(): void {
    if (!this.canSubmit() || this.submitting()) return;

    this.submitting.set(true);
    this.submitError.set(null);

    const v = this.form.getRawValue();
    const fromDate = (v.fromDate as Date).toISOString().split('T')[0];
    const toDate = (v.toDate as Date).toISOString().split('T')[0];

    const result = this.leaveRequestService.createRequest({
      employeeId: this.targetEmployeeId(),
      leaveTypeId: v.leaveTypeId!,
      fromDate,
      toDate,
      workingDays: this.workingDays(),
      reason: v.reason!,
      status: 'pending',
    });

    this.submitting.set(false);

    if (result.success) {
      this.snackBar.open(
        `Leave request submitted for ${result.data.workingDays} working day(s). Status: Pending.`,
        'Dismiss',
        { duration: 4000, panelClass: ['snack-success'] },
      );
      this.router.navigate(['/leave-requests/my-leaves']);
    } else {
      this.submitError.set(result.error);
    }
  }
}
