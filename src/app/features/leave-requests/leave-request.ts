import { Injectable } from '@angular/core';
import { LeaveApproval } from '../../shared/interfaces/leave-approval.interface';
import { LeaveBalance } from '../../shared/interfaces/leave-balance.interface';
import { LeaveRequest, LeaveRequestStatus } from '../../shared/interfaces/leave-request.interface';
import { LeaveType } from '../../shared/interfaces/leave-type.interface';
import { Employee } from '../../shared/interfaces/employee.interface';
import { InMemoryData } from '../../store/in-memory-data';

export interface MyLeavesFilters {
  year?: number;
  status?: LeaveRequestStatus | '';
  leaveTypeId?: string;
}

export interface TeamLeavesFilters {
  employeeId?: string;
  departmentId?: string;
}

export interface EnrichedLeaveRequest extends LeaveRequest {
  leaveTypeName: string;
  employeeFirstName: string;
  employeeLastName: string;
  employeeDepartmentId: string;
}

export interface EnrichedApproval extends LeaveApproval {
  approverName: string;
}


@Injectable({
  providedIn: 'root',
})
export class LeaveRequestService {
  constructor(private readonly store: InMemoryData) {}

  getLeaveTypes(): LeaveType[] {
    return this.store.leaveTypes.filter((lt) => lt.isActive);
  }

  getActiveEmployees(): Employee[] {
    return this.store.employees.filter((e) => e.isActive);
  }

  getBalance(employeeId: string, leaveTypeId: string): LeaveBalance | null {
    const year = new Date().getFullYear();
    return (
      this.store.leaveBalances.find(
        (b) =>
          b.employeeId === employeeId &&
          b.leaveTypeId === leaveTypeId &&
          b.year === year,
      ) ?? null
    );
  }

  createRequest(
    data: Omit<LeaveRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): { success: true; data: LeaveRequest } | { success: false; error: string } {
    try {
      if (!data.leaveTypeId) {
        return { success: false, error: 'Please select a leave type before submitting.' };
      }
      if (!data.fromDate || !data.toDate) {
        return { success: false, error: 'Please select valid start and end dates.' };
      }
      if (data.workingDays <= 0) {
        return { success: false, error: 'Selected date range contains no working days.' };
      }

      const balance = this.getBalance(data.employeeId, data.leaveTypeId);
      if (!balance) {
        return {
          success: false,
          error: 'No leave balance record found for this leave type. Contact HR to allocate balance.',
        };
      }

      const remaining = balance.totalAllocated + balance.carryForward - balance.used;
      if (data.workingDays > remaining) {
        return {
          success: false,
          error: `Insufficient balance. You requested ${data.workingDays} day(s) but only ${remaining} day(s) are available.`,
        };
      }

      const now = new Date();
      const request: LeaveRequest = {
        id: this.store.generateId(),
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      this.store.addLeaveRequest(request);
      return { success: true, data: request };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.',
      };
    }
  }

  calcWorkingDays(from: Date, to: Date): number {
    let count = 0;
    const cur = new Date(from);
    cur.setHours(0, 0, 0, 0);
    const end = new Date(to);
    end.setHours(0, 0, 0, 0);
    while (cur <= end) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) count++;
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }

  // ── My Leaves ──────────────────────────────────────────────────────────────
  getMyRequests(employeeId: string, filters: MyLeavesFilters = {}): EnrichedLeaveRequest[] {
    const ltMap = new Map(this.store.leaveTypes.map((lt) => [lt.id, lt.name]));
    return this.store.leaveRequests
      .filter((r) => {
        if (r.employeeId !== employeeId) return false;
        if (filters.year && new Date(r.fromDate).getFullYear() !== filters.year) return false;
        if (filters.status && r.status !== filters.status) return false;
        if (filters.leaveTypeId && r.leaveTypeId !== filters.leaveTypeId) return false;
        return true;
      })
      .map((r) => {
        const emp = this.store.employees.find((e) => e.id === r.employeeId);
        return {
          ...r,
          leaveTypeName: ltMap.get(r.leaveTypeId) ?? r.leaveTypeId,
          employeeFirstName: emp?.firstName ?? '',
          employeeLastName: emp?.lastName ?? '',
          employeeDepartmentId: emp?.departmentId ?? '',
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // ── Team / Approval Queue ──────────────────────────────────────────────────
  getPendingTeamRequests(
    currentEmployeeId: string,
    isHR: boolean,
    filters: TeamLeavesFilters = {},
  ): EnrichedLeaveRequest[] {
    const ltMap = new Map(this.store.leaveTypes.map((lt) => [lt.id, lt.name]));

    // Determine which employee IDs this approver can see
    let eligibleEmployeeIds: Set<string>;
    if (isHR) {
      eligibleEmployeeIds = new Set(this.store.employees.map((e) => e.id));
    } else {
      // Manager sees only their direct reports
      const directReports = this.store.employees.filter(
        (e) => e.managerId === currentEmployeeId && e.isActive,
      );
      eligibleEmployeeIds = new Set(directReports.map((e) => e.id));
    }

    return this.store.leaveRequests
      .filter((r) => {
        if (r.status !== 'pending') return false;
        if (!eligibleEmployeeIds.has(r.employeeId)) return false;
        if (filters.employeeId && r.employeeId !== filters.employeeId) return false;
        if (filters.departmentId) {
          const emp = this.store.employees.find((e) => e.id === r.employeeId);
          if (emp?.departmentId !== filters.departmentId) return false;
        }
        return true;
      })
      .map((r) => {
        const emp = this.store.employees.find((e) => e.id === r.employeeId);
        return {
          ...r,
          leaveTypeName: ltMap.get(r.leaveTypeId) ?? r.leaveTypeId,
          employeeFirstName: emp?.firstName ?? '',
          employeeLastName: emp?.lastName ?? '',
          employeeDepartmentId: emp?.departmentId ?? '',
        };
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  cancelRequest(requestId: string): { success: boolean; error?: string } {
    const r = this.store.leaveRequests.find((x) => x.id === requestId);
    if (!r) return { success: false, error: 'Request not found.' };
    if (r.status === 'cancelled') return { success: false, error: 'Already cancelled.' };
    if (r.status === 'rejected') return { success: false, error: 'Rejected requests cannot be cancelled.' };
    this.store.updateLeaveRequest({ ...r, status: 'cancelled', updatedAt: new Date() });
    return { success: true };
  }

  approveRequest(
    requestId: string,
    approverEmployeeId: string,
    comments: string,
  ): { success: boolean; error?: string } {
    const r = this.store.leaveRequests.find((x) => x.id === requestId);
    if (!r) return { success: false, error: 'Request not found.' };
    if (r.status !== 'pending') return { success: false, error: 'Only pending requests can be approved.' };
    this.store.updateLeaveRequest({ ...r, status: 'approved', updatedAt: new Date() });
    const approval: LeaveApproval = {
      id: this.store.generateId(),
      leaveRequestId: requestId,
      approverEmployeeId,
      action: 'approved',
      comments,
      actionDate: new Date(),
    };
    this.store.addLeaveApproval(approval);
    // Deduct from balance
    const year = new Date(r.fromDate).getFullYear();
    const bal = this.store.leaveBalances.find(
      (b) => b.employeeId === r.employeeId && b.leaveTypeId === r.leaveTypeId && b.year === year,
    );
    if (bal) {
      this.store.updateLeaveBalance({ ...bal, used: bal.used + r.workingDays });
    }
    return { success: true };
  }

  rejectRequest(
    requestId: string,
    approverEmployeeId: string,
    comments: string,
  ): { success: boolean; error?: string } {
    const r = this.store.leaveRequests.find((x) => x.id === requestId);
    if (!r) return { success: false, error: 'Request not found.' };
    if (r.status !== 'pending') return { success: false, error: 'Only pending requests can be rejected.' };
    this.store.updateLeaveRequest({ ...r, status: 'rejected', updatedAt: new Date() });
    const approval: LeaveApproval = {
      id: this.store.generateId(),
      leaveRequestId: requestId,
      approverEmployeeId,
      action: 'rejected',
      comments,
      actionDate: new Date(),
    };
    this.store.addLeaveApproval(approval);
    return { success: true };
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  getAvailableYears(): number[] {
    const years = new Set(
      this.store.leaveRequests.map((r) => new Date(r.fromDate).getFullYear()),
    );
    const cur = new Date().getFullYear();
    years.add(cur);
    return Array.from(years).sort((a, b) => b - a);
  }

  // ── Detail helpers ─────────────────────────────────────────────────────────
  getRequestById(id: string): EnrichedLeaveRequest | null {
    const r = this.store.leaveRequests.find((x) => x.id === id);
    if (!r) return null;
    const emp = this.store.employees.find((e) => e.id === r.employeeId);
    const ltName = this.store.leaveTypes.find((lt) => lt.id === r.leaveTypeId)?.name ?? r.leaveTypeId;
    return {
      ...r,
      leaveTypeName: ltName,
      employeeFirstName: emp?.firstName ?? '',
      employeeLastName: emp?.lastName ?? '',
      employeeDepartmentId: emp?.departmentId ?? '',
    };
  }

  getApprovalHistory(requestId: string): EnrichedApproval[] {
    return this.store.leaveApprovals
      .filter((a) => a.leaveRequestId === requestId)
      .map((a) => {
        const emp = this.store.employees.find((e) => e.id === a.approverEmployeeId);
        const approverName = emp ? `${emp.firstName} ${emp.lastName}` : a.approverEmployeeId;
        return { ...a, approverName };
      })
      .sort((a, b) => new Date(a.actionDate).getTime() - new Date(b.actionDate).getTime());
  }
}
