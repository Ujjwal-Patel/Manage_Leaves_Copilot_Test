import { Injectable } from '@angular/core';
import { InMemoryData } from './in-memory-data';

@Injectable({
  providedIn: 'root',
})
export class Seed {
  constructor(private readonly store: InMemoryData) {}

  seed(): void {
    if (this.store.users.length > 0) return; // already seeded

    const now = new Date();

    // ─── Departments ───────────────────────────────────────────────
    const deptEng = {
      id: 'dept-1',
      name: 'Engineering',
      description: 'Software engineering team',
      isActive: true,
      createdAt: now,
    };
    const deptHR = {
      id: 'dept-2',
      name: 'Human Resources',
      description: 'HR department',
      isActive: true,
      createdAt: now,
    };
    const deptFinance = {
      id: 'dept-3',
      name: 'Finance',
      description: 'Finance team',
      isActive: true,
      createdAt: now,
    };
    const deptInactive = {
      id: 'dept-4',
      name: 'Legacy Operations',
      description: 'Decommissioned department',
      isActive: false,
      createdAt: now,
    };
    [deptEng, deptHR, deptFinance, deptInactive].forEach((d) => this.store.addDepartment(d));

    // ─── Users ─────────────────────────────────────────────────────
    const userAdmin = {
      id: 'user-1',
      email: 'admin@hrflow.com',
      passwordHash: 'Admin@1234',
      role: 'hr_admin' as const,
      isActive: true,
      createdAt: now,
    };
    const userManager = {
      id: 'user-2',
      email: 'manager@hrflow.com',
      passwordHash: 'Manager@1234',
      role: 'manager' as const,
      isActive: true,
      createdAt: now,
    };
    const userEmployee = {
      id: 'user-3',
      email: 'employee@hrflow.com',
      passwordHash: 'Employee@1234',
      role: 'employee' as const,
      isActive: true,
      createdAt: now,
    };
    [userAdmin, userManager, userEmployee].forEach((u) => this.store.addUser(u));

    // ─── Employees ─────────────────────────────────────────────────
    const empAdmin: import('../shared/interfaces/employee.interface').Employee = {
      id: 'emp-1',
      userId: 'user-1',
      firstName: 'Alice',
      lastName: 'Smith',
      designation: 'HR Manager',
      departmentId: 'dept-2',
      managerId: null,
      joiningDate: '2023-01-01',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const empManager: import('../shared/interfaces/employee.interface').Employee = {
      id: 'emp-2',
      userId: 'user-2',
      firstName: 'Bob',
      lastName: 'Johnson',
      designation: 'Engineering Manager',
      departmentId: 'dept-1',
      managerId: 'emp-1',
      joiningDate: '2023-03-15',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const empEmployee: import('../shared/interfaces/employee.interface').Employee = {
      id: 'emp-3',
      userId: 'user-3',
      firstName: 'Carol',
      lastName: 'Williams',
      designation: 'Software Engineer',
      departmentId: 'dept-1',
      managerId: 'emp-2',
      joiningDate: '2024-06-01',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    [empAdmin, empManager, empEmployee].forEach((e) => this.store.addEmployee(e));

    // ─── Leave Types ───────────────────────────────────────────────
    const ltAnnual = {
      id: 'lt-1',
      name: 'Annual' as const,
      description: 'Annual paid leave',
      isPaid: true,
      isActive: true,
    };
    const ltSick = {
      id: 'lt-2',
      name: 'Sick' as const,
      description: 'Sick leave',
      isPaid: true,
      isActive: true,
    };
    const ltCasual = {
      id: 'lt-3',
      name: 'Casual' as const,
      description: 'Casual leave',
      isPaid: true,
      isActive: true,
    };
    const ltUnpaid = {
      id: 'lt-4',
      name: 'Unpaid' as const,
      description: 'Unpaid leave',
      isPaid: false,
      isActive: true,
    };
    [ltAnnual, ltSick, ltCasual, ltUnpaid].forEach((lt) => this.store.addLeaveType(lt));

    // ─── Leave Policies ────────────────────────────────────────────
    this.store.addLeavePolicy({
      id: 'lp-1',
      leaveTypeId: 'lt-1',
      allowedDaysPerYear: 20,
      carryForwardAllowed: true,
      maxCarryForwardDays: 5,
      createdAt: now,
      updatedAt: now,
    });
    this.store.addLeavePolicy({
      id: 'lp-2',
      leaveTypeId: 'lt-2',
      allowedDaysPerYear: 10,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      createdAt: now,
      updatedAt: now,
    });
    this.store.addLeavePolicy({
      id: 'lp-3',
      leaveTypeId: 'lt-3',
      allowedDaysPerYear: 5,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      createdAt: now,
      updatedAt: now,
    });
    this.store.addLeavePolicy({
      id: 'lp-4',
      leaveTypeId: 'lt-4',
      allowedDaysPerYear: 30,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      createdAt: now,
      updatedAt: now,
    });

    // ─── Leave Balances (current year) ─────────────────────────────
    const year = new Date().getFullYear();
    const employeeIds = ['emp-1', 'emp-2', 'emp-3'];
    const leaveTypeIds = [
      { id: 'lt-1', days: 20 },
      { id: 'lt-2', days: 10 },
      { id: 'lt-3', days: 5 },
      { id: 'lt-4', days: 30 },
    ];
    let balanceSeq = 1;
    for (const empId of employeeIds) {
      for (const lt of leaveTypeIds) {
        this.store.addLeaveBalance({
          id: `lb-${balanceSeq++}`,
          employeeId: empId,
          leaveTypeId: lt.id,
          year,
          totalAllocated: lt.days,
          used: 0,
          carryForward: 0,
          createdAt: now,
        });
      }
    }

    // ─── Public Holidays (current year) ────────────────────────────
    this.store.addPublicHoliday({
      id: 'ph-1',
      name: "New Year's Day",
      date: `${year}-01-01`,
      year,
      description: 'New Year celebration',
    });
    this.store.addPublicHoliday({
      id: 'ph-2',
      name: 'Independence Day',
      date: `${year}-08-15`,
      year,
      description: 'National holiday',
    });
    this.store.addPublicHoliday({
      id: 'ph-3',
      name: 'Christmas Day',
      date: `${year}-12-25`,
      year,
      description: 'Christmas celebration',
    });

    // ─── Sample Leave Requests ─────────────────────────────────────────────
    const makeReq = (
      id: string,
      employeeId: string,
      leaveTypeId: string,
      fromDate: string,
      toDate: string,
      workingDays: number,
      reason: string,
      status: 'pending' | 'approved' | 'rejected' | 'cancelled',
      daysAgo: number,
    ) => {
      const created = new Date(now);
      created.setDate(created.getDate() - daysAgo);
      this.store.addLeaveRequest({
        id,
        employeeId,
        leaveTypeId,
        fromDate,
        toDate,
        workingDays,
        reason,
        status,
        createdAt: created,
        updatedAt: created,
      });
    };

    // Carol (emp-3, employee) — various statuses
    makeReq('lr-1', 'emp-3', 'lt-1', `${year}-01-06`, `${year}-01-10`, 5, 'Family vacation', 'approved', 110);
    makeReq('lr-2', 'emp-3', 'lt-2', `${year}-02-10`, `${year}-02-12`, 3, 'Flu and fever', 'approved', 78);
    makeReq('lr-3', 'emp-3', 'lt-3', `${year}-03-17`, `${year}-03-18`, 2, 'Personal work', 'rejected', 44);
    makeReq('lr-4', 'emp-3', 'lt-1', `${year}-04-14`, `${year}-04-15`, 2, 'Weekend trip extension', 'cancelled', 17);
    makeReq('lr-5', 'emp-3', 'lt-2', `${year}-05-05`, `${year}-05-06`, 2, 'Doctor appointment', 'pending', 2);
    makeReq('lr-6', 'emp-3', 'lt-1', `${year}-05-19`, `${year}-05-23`, 5, 'Vacation', 'pending', 1);

    // Bob (emp-2, manager) — a couple of requests
    makeReq('lr-7', 'emp-2', 'lt-1', `${year}-01-27`, `${year}-01-31`, 5, 'Annual vacation', 'approved', 93);
    makeReq('lr-8', 'emp-2', 'lt-2', `${year}-04-28`, `${year}-04-29`, 2, 'Medical leave', 'pending', 3);

    // Alice (emp-1, HR admin) — one request
    makeReq('lr-9', 'emp-1', 'lt-3', `${year}-03-03`, `${year}-03-04`, 2, 'Personal errand', 'approved', 58);

    // Update used balances for approved requests
    const addUsed = (empId: string, ltId: string, days: number) => {
      const bal = this.store.leaveBalances.find(
        (b) => b.employeeId === empId && b.leaveTypeId === ltId && b.year === year,
      );
      if (bal) this.store.updateLeaveBalance({ ...bal, used: bal.used + days });
    };
    addUsed('emp-3', 'lt-1', 5); // lr-1
    addUsed('emp-3', 'lt-2', 3); // lr-2
    addUsed('emp-2', 'lt-1', 5); // lr-7
    addUsed('emp-1', 'lt-3', 2); // lr-9

    console.log('HRFlow seed data loaded.');
    console.log('HR Admin   → admin@hrflow.com / Admin@1234');
    console.log('Manager    → manager@hrflow.com / Manager@1234');
    console.log('Employee   → employee@hrflow.com / Employee@1234');
  }
}
