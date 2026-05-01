import { DatePipe, Location, TitleCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { InMemoryData } from '../../../store/in-memory-data';
import {
  EnrichedApproval,
  EnrichedLeaveRequest,
  LeaveRequestService,
} from '../leave-request';

@Component({
  selector: 'app-leave-detail',
  imports: [
    DatePipe,
    TitleCasePipe,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  templateUrl: './leave-detail.html',
  styleUrl: './leave-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(LeaveRequestService);
  private readonly store = inject(InMemoryData);
  private readonly location = inject(Location);
  readonly auth = inject(Auth);

  readonly request = signal<EnrichedLeaveRequest | null>(null);
  readonly approvals = signal<EnrichedApproval[]>([]);
  readonly departmentName = signal<string>('');
  readonly notFound = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    const req = this.service.getRequestById(id);
    if (!req) {
      this.notFound.set(true);
      return;
    }
    this.request.set(req);
    this.approvals.set(this.service.getApprovalHistory(id));
    const dept = this.store.departments.find((d) => d.id === req.employeeDepartmentId);
    this.departmentName.set(dept?.name ?? req.employeeDepartmentId);
  }

  goBack(): void {
    this.location.back();
  }
}
