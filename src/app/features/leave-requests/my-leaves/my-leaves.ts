import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import {
  ConfirmDialog,
  ConfirmDialogResult,
} from '../../../shared/confirm-dialog/confirm-dialog';
import { Department } from '../../../shared/interfaces/department.interface';
import { Employee } from '../../../shared/interfaces/employee.interface';
import { LeaveType } from '../../../shared/interfaces/leave-type.interface';
import { InMemoryData } from '../../../store/in-memory-data';
import {
  EnrichedLeaveRequest,
  LeaveRequestService,
  MyLeavesFilters,
  TeamLeavesFilters,
} from '../leave-request';

interface MyLeaveFiltersForm {
  year: FormControl<number | null>;
  status: FormControl<string | null>;
  leaveTypeId: FormControl<string | null>;
}

interface TeamFiltersForm {
  employeeId: FormControl<string | null>;
  departmentId: FormControl<string | null>;
}

@Component({
  selector: 'app-my-leaves',
  imports: [
    RouterModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    DatePipe,
  ],
  templateUrl: './my-leaves.html',
  styleUrl: './my-leaves.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyLeaves implements OnInit, AfterViewInit {
  private readonly auth = inject(Auth);
  private readonly service = inject(LeaveRequestService);
  private readonly store = inject(InMemoryData);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('myPaginator') myPaginator!: MatPaginator;
  @ViewChild('mySort') mySort!: MatSort;
  @ViewChild('teamPaginator') teamPaginator!: MatPaginator;
  @ViewChild('teamSort') teamSort!: MatSort;

  readonly user = this.auth.user;
  readonly isHR = this.auth.isHrAdmin;
  readonly isManager = this.auth.isManager;
  readonly isManagerOrHR = computed(() => this.isHR() || this.isManager());

  activeTab = signal(0);

  // ── My Leaves Filters ─────────────────────────────────────────────────────
  readonly myFiltersForm = new FormGroup<MyLeaveFiltersForm>({
    year: new FormControl(new Date().getFullYear()),
    status: new FormControl(''),
    leaveTypeId: new FormControl(''),
  });

  // ── Team Filters ──────────────────────────────────────────────────────────
  readonly teamFiltersForm = new FormGroup<TeamFiltersForm>({
    employeeId: new FormControl(''),
    departmentId: new FormControl(''),
  });

  // ── Tables ────────────────────────────────────────────────────────────────
  readonly myDs = new MatTableDataSource<EnrichedLeaveRequest>([]);
  readonly teamDs = new MatTableDataSource<EnrichedLeaveRequest>([]);

  readonly myColumns = ['leaveType', 'fromDate', 'toDate', 'workingDays', 'status', 'appliedOn', 'actions'];
  readonly teamColumns = ['employee', 'department', 'leaveType', 'fromDate', 'toDate', 'workingDays', 'reason', 'appliedOn', 'actions'];

  // ── Reference data ────────────────────────────────────────────────────────
  leaveTypes: LeaveType[] = [];
  availableYears: number[] = [];
  employees: Employee[] = [];
  departments: Department[] = [];

  ngOnInit(): void {
    this.leaveTypes = this.service.getLeaveTypes();
    this.availableYears = this.service.getAvailableYears();
    this.employees = this.store.employees.filter((e) => e.isActive);
    this.departments = this.store.departments.filter((d) => d.isActive);

    // Restore from query params
    const qp = this.route.snapshot.queryParamMap;
    const tab = Number(qp.get('tab') ?? 0);
    this.activeTab.set(tab);

    const year = qp.get('year') ? Number(qp.get('year')) : new Date().getFullYear();
    this.myFiltersForm.patchValue({
      year,
      status: qp.get('status') ?? '',
      leaveTypeId: qp.get('leaveTypeId') ?? '',
    });

    if (this.isHR()) {
      this.teamFiltersForm.patchValue({
        employeeId: qp.get('employeeId') ?? '',
        departmentId: qp.get('departmentId') ?? '',
      });
    }

    this.refreshMyLeaves();
    this.refreshTeamLeaves();

    // React to filter changes
    this.myFiltersForm.valueChanges.subscribe(() => {
      this.refreshMyLeaves();
      this.syncQueryParams();
    });

    this.teamFiltersForm.valueChanges.subscribe(() => {
      this.refreshTeamLeaves();
      this.syncQueryParams();
    });
  }

  ngAfterViewInit(): void {
    this.myDs.paginator = this.myPaginator;
    this.myDs.sort = this.mySort;
    this.teamDs.paginator = this.teamPaginator;
    this.teamDs.sort = this.teamSort;
    this.cdr.detectChanges();
  }

  onTabChange(index: number): void {
    this.activeTab.set(index);
    this.syncQueryParams();
  }

  resetMyFilters(): void {
    this.myFiltersForm.patchValue({ year: new Date().getFullYear(), status: '', leaveTypeId: '' });
  }

  resetTeamFilters(): void {
    this.teamFiltersForm.patchValue({ employeeId: '', departmentId: '' });
  }

  // ── Data refresh ───────────────────────────────────────────────────────────
  private refreshMyLeaves(): void {
    const v = this.myFiltersForm.value;
    const filters: MyLeavesFilters = {
      year: v.year ?? undefined,
      status: (v.status as any) ?? '',
      leaveTypeId: v.leaveTypeId ?? '',
    };
    const empId = this.user()?.employeeId ?? '';
    this.myDs.data = this.service.getMyRequests(empId, filters);
    this.cdr.markForCheck();
  }

  private refreshTeamLeaves(): void {
    if (!this.isManagerOrHR()) return;
    const v = this.teamFiltersForm.value;
    const filters: TeamLeavesFilters = {
      employeeId: v.employeeId ?? '',
      departmentId: v.departmentId ?? '',
    };
    const empId = this.user()?.employeeId ?? '';
    this.teamDs.data = this.service.getPendingTeamRequests(empId, this.isHR(), filters);
    this.cdr.markForCheck();
  }

  private syncQueryParams(): void {
    const v = this.myFiltersForm.value;
    const tv = this.teamFiltersForm.value;
    const queryParams: Record<string, string | number | null> = {
      tab: this.activeTab(),
      year: v.year ?? null,
      status: v.status || null,
      leaveTypeId: v.leaveTypeId || null,
    };
    if (this.isHR()) {
      queryParams['employeeId'] = tv.employeeId || null;
      queryParams['departmentId'] = tv.departmentId || null;
    }
    this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  cancelLeave(row: EnrichedLeaveRequest): void {
    const isPending = row.status === 'pending';
    this.dialog
      .open(ConfirmDialog, {
        width: '420px',
        data: {
          title: 'Cancel Leave Request',
          message: isPending
            ? 'Are you sure you want to cancel this pending leave request?'
            : `This leave was already approved. Cancelling it will notify your manager. Proceed?`,
          confirmLabel: 'Yes, Cancel Leave',
          confirmColor: 'warn',
          showCommentField: !isPending,
          commentLabel: 'Reason for cancellation',
        },
      })
      .afterClosed()
      .subscribe((result: ConfirmDialogResult | undefined) => {
        if (!result?.confirmed) return;
        const res = this.service.cancelRequest(row.id);
        if (res.success) {
          this.refreshMyLeaves();
        }
      });
  }

  approveLeave(row: EnrichedLeaveRequest): void {
    this.dialog
      .open(ConfirmDialog, {
        width: '420px',
        data: {
          title: 'Approve Leave Request',
          message: `Approve ${row.employeeFirstName} ${row.employeeLastName}'s ${row.leaveTypeName} leave (${row.workingDays} day${row.workingDays > 1 ? 's' : ''})?`,
          confirmLabel: 'Approve',
          confirmColor: 'primary',
          showCommentField: true,
          commentLabel: 'Approval comments (optional)',
        },
      })
      .afterClosed()
      .subscribe((result: ConfirmDialogResult | undefined) => {
        if (!result?.confirmed) return;
        const approverEmpId = this.user()?.employeeId ?? '';
        this.service.approveRequest(row.id, approverEmpId, result.comment ?? '');
        this.refreshTeamLeaves();
      });
  }

  rejectLeave(row: EnrichedLeaveRequest): void {
    this.dialog
      .open(ConfirmDialog, {
        width: '420px',
        data: {
          title: 'Reject Leave Request',
          message: `Reject ${row.employeeFirstName} ${row.employeeLastName}'s ${row.leaveTypeName} leave request?`,
          confirmLabel: 'Reject',
          confirmColor: 'warn',
          showCommentField: true,
          commentLabel: 'Reason for rejection',
          commentRequired: true,
        },
      })
      .afterClosed()
      .subscribe((result: ConfirmDialogResult | undefined) => {
        if (!result?.confirmed) return;
        const approverEmpId = this.user()?.employeeId ?? '';
        this.service.rejectRequest(row.id, approverEmpId, result.comment ?? '');
        this.refreshTeamLeaves();
      });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  canCancel(row: EnrichedLeaveRequest): boolean {
    return row.status === 'pending' || row.status === 'approved';
  }

  getDeptName(deptId: string): string {
    return this.departments.find((d) => d.id === deptId)?.name ?? deptId;
  }

  getEmpName(empId: string): string {
    const e = this.employees.find((x) => x.id === empId);
    return e ? `${e.firstName} ${e.lastName}` : empId;
  }
}

