const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { leaveRequests, leaveBalances, leaveTypes, publicHolidays, users } = require('../store');
const { authMiddleware } = require('../middleware/auth');
const { calculateWorkingDays } = require('../utils/workingDays');

const router = express.Router();

// Helper: get enriched request (add user/leave type names)
function enrichRequest(req) {
  const employee = users.find((u) => u.id === req.employeeId);
  const leaveType = leaveTypes.find((lt) => lt.id === req.leaveTypeId);
  const reviewedByUser = req.reviewedBy ? users.find((u) => u.id === req.reviewedBy) : null;
  const submittedByUser = req.submittedBy ? users.find((u) => u.id === req.submittedBy) : null;
  return {
    ...req,
    employeeName: employee ? employee.name : 'Unknown',
    employeeDepartment: employee ? employee.department : 'Unknown',
    leaveTypeName: leaveType ? leaveType.name : 'Unknown',
    reviewedByName: reviewedByUser ? reviewedByUser.name : null,
    submittedByName: submittedByUser ? submittedByUser.name : null,
  };
}

// POST /api/leave-requests — submit a leave request
router.post('/', authMiddleware, (req, res) => {
  const currentUser = req.user;
  const { leaveTypeId, startDate, endDate, reason, employeeId } = req.body;

  // Determine who the leave is for
  let targetEmployeeId = currentUser.id;
  if (employeeId) {
    if (currentUser.role !== 'hr_admin') {
      return res.status(403).json({ message: 'Only HR admin can submit on behalf of others' });
    }
    const targetUser = users.find((u) => u.id === employeeId);
    if (!targetUser) return res.status(404).json({ message: 'Employee not found' });
    targetEmployeeId = employeeId;
  }

  // Validations
  if (!leaveTypeId || !startDate || !endDate || !reason) {
    return res.status(400).json({ message: 'leaveTypeId, startDate, endDate, and reason are required' });
  }
  const lt = leaveTypes.find((t) => t.id === leaveTypeId);
  if (!lt) return res.status(400).json({ message: 'Invalid leaveTypeId' });

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return res.status(400).json({ message: 'Invalid date format' });
  }
  if (start > end) {
    return res.status(400).json({ message: 'startDate must be before or equal to endDate' });
  }

  const workingDays = calculateWorkingDays(startDate, endDate, publicHolidays);
  if (workingDays <= 0) {
    return res.status(400).json({ message: 'No working days in the selected date range' });
  }

  // Check balance (for non-unpaid leave types)
  const balance = leaveBalances.find(
    (b) => b.userId === targetEmployeeId && b.leaveTypeId === leaveTypeId
  );
  if (balance) {
    const remaining = balance.balance - balance.used;
    if (workingDays > remaining) {
      return res.status(400).json({
        message: `Insufficient leave balance. Requested: ${workingDays}, Available: ${remaining}`,
      });
    }
  }

  // Find manager
  const targetEmployee = users.find((u) => u.id === targetEmployeeId);
  const managerId = targetEmployee ? targetEmployee.managerId : null;

  const newRequest = {
    id: uuidv4(),
    employeeId: targetEmployeeId,
    leaveTypeId,
    startDate,
    endDate,
    reason: reason.trim(),
    status: 'pending',
    workingDays,
    managerId,
    reviewedBy: null,
    reviewedAt: null,
    reviewComment: null,
    createdAt: new Date().toISOString(),
    submittedBy: employeeId ? currentUser.id : null,
  };

  leaveRequests.push(newRequest);
  return res.status(201).json(enrichRequest(newRequest));
});

// GET /api/leave-requests — list requests based on role
router.get('/', authMiddleware, (req, res) => {
  const { role, id: currentUserId } = req.user;
  const { year, status, leaveTypeId, employeeId, department } = req.query;

  // Validate and sanitize date range filters
  const startDateRaw = req.query.startDate;
  const endDateRaw = req.query.endDate;
  const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const startDate = startDateRaw && ISO_DATE_RE.test(startDateRaw) ? startDateRaw : null;
  const endDate = endDateRaw && ISO_DATE_RE.test(endDateRaw) ? endDateRaw : null;

  let filtered = [...leaveRequests];

  if (role === 'employee') {
    filtered = filtered.filter((r) => r.employeeId === currentUserId);
    if (year) filtered = filtered.filter((r) => r.startDate.startsWith(year));
    if (status) filtered = filtered.filter((r) => r.status === status);
    if (leaveTypeId) filtered = filtered.filter((r) => r.leaveTypeId === leaveTypeId);
  } else if (role === 'manager') {
    // Team members: employees whose managerId === current user
    const teamIds = users.filter((u) => u.managerId === currentUserId).map((u) => u.id);
    // Also include own requests
    filtered = filtered.filter((r) => r.employeeId === currentUserId || teamIds.includes(r.employeeId));
    if (status) filtered = filtered.filter((r) => r.status === status);
    if (year) filtered = filtered.filter((r) => r.startDate.startsWith(year));
    if (leaveTypeId) filtered = filtered.filter((r) => r.leaveTypeId === leaveTypeId);
  } else if (role === 'hr_admin') {
    if (employeeId) filtered = filtered.filter((r) => r.employeeId === employeeId);
    if (department) {
      const deptUsers = users.filter((u) => u.department === department).map((u) => u.id);
      filtered = filtered.filter((r) => deptUsers.includes(r.employeeId));
    }
    if (startDate) filtered = filtered.filter((r) => r.startDate >= startDate);
    if (endDate) filtered = filtered.filter((r) => r.endDate <= endDate);
    if (status) filtered = filtered.filter((r) => r.status === status);
    if (year) filtered = filtered.filter((r) => r.startDate.startsWith(year));
    if (leaveTypeId) filtered = filtered.filter((r) => r.leaveTypeId === leaveTypeId);
  }

  // Sort by createdAt descending
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return res.json(filtered.map(enrichRequest));
});

// GET /api/leave-requests/:id — get single request
router.get('/:id', authMiddleware, (req, res) => {
  const { role, id: currentUserId } = req.user;
  const request = leaveRequests.find((r) => r.id === req.params.id);
  if (!request) return res.status(404).json({ message: 'Leave request not found' });

  if (role === 'employee' && request.employeeId !== currentUserId) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  if (role === 'manager') {
    const teamIds = users.filter((u) => u.managerId === currentUserId).map((u) => u.id);
    if (request.employeeId !== currentUserId && !teamIds.includes(request.employeeId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
  }

  return res.json(enrichRequest(request));
});

// PUT /api/leave-requests/:id/approve
router.put('/:id/approve', authMiddleware, (req, res) => {
  const { role, id: currentUserId } = req.user;
  const request = leaveRequests.find((r) => r.id === req.params.id);
  if (!request) return res.status(404).json({ message: 'Leave request not found' });
  if (request.status !== 'pending') {
    return res.status(400).json({ message: 'Only pending requests can be approved' });
  }

  const requestEmployee = users.find((u) => u.id === request.employeeId);

  if (role === 'manager') {
    // Manager can approve only direct reports who are not managers
    if (request.managerId !== currentUserId) {
      return res.status(403).json({ message: 'This request is not under your management' });
    }
    if (requestEmployee && requestEmployee.role === 'manager') {
      return res.status(403).json({ message: 'Managers must be approved by HR admin' });
    }
  } else if (role !== 'hr_admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }

  // Deduct balance
  const balance = leaveBalances.find(
    (b) => b.userId === request.employeeId && b.leaveTypeId === request.leaveTypeId
  );
  if (balance) {
    const remaining = balance.balance - balance.used;
    if (request.workingDays > remaining) {
      return res.status(400).json({ message: 'Insufficient leave balance' });
    }
    balance.used += request.workingDays;
  }

  request.status = 'approved';
  request.reviewedBy = currentUserId;
  request.reviewedAt = new Date().toISOString();

  return res.json(enrichRequest(request));
});

// PUT /api/leave-requests/:id/reject
router.put('/:id/reject', authMiddleware, (req, res) => {
  const { role, id: currentUserId } = req.user;
  const { comment } = req.body;
  if (!comment || !comment.trim()) {
    return res.status(400).json({ message: 'A comment is required when rejecting a request' });
  }

  const request = leaveRequests.find((r) => r.id === req.params.id);
  if (!request) return res.status(404).json({ message: 'Leave request not found' });
  if (request.status !== 'pending') {
    return res.status(400).json({ message: 'Only pending requests can be rejected' });
  }

  const requestEmployee = users.find((u) => u.id === request.employeeId);

  if (role === 'manager') {
    if (request.managerId !== currentUserId) {
      return res.status(403).json({ message: 'This request is not under your management' });
    }
    if (requestEmployee && requestEmployee.role === 'manager') {
      return res.status(403).json({ message: 'Managers must be reviewed by HR admin' });
    }
  } else if (role !== 'hr_admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }

  request.status = 'rejected';
  request.reviewedBy = currentUserId;
  request.reviewedAt = new Date().toISOString();
  request.reviewComment = comment.trim();

  return res.json(enrichRequest(request));
});

// PUT /api/leave-requests/:id/cancel
router.put('/:id/cancel', authMiddleware, (req, res) => {
  const { role, id: currentUserId } = req.user;
  const request = leaveRequests.find((r) => r.id === req.params.id);
  if (!request) return res.status(404).json({ message: 'Leave request not found' });

  if (!['pending', 'approved'].includes(request.status)) {
    return res.status(400).json({ message: 'Only pending or approved requests can be cancelled' });
  }

  // Authorization
  if (role === 'employee' && request.employeeId !== currentUserId) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  if (role === 'manager' && request.employeeId !== currentUserId) {
    // Managers can only cancel their own leaves via this endpoint
    return res.status(403).json({ message: 'Forbidden' });
  }
  if (role !== 'hr_admin' && request.employeeId !== currentUserId) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  // If was approved, restore balance
  if (request.status === 'approved') {
    const balance = leaveBalances.find(
      (b) => b.userId === request.employeeId && b.leaveTypeId === request.leaveTypeId
    );
    if (balance) {
      balance.used = Math.max(0, balance.used - request.workingDays);
    }
  }

  request.status = 'cancelled';
  return res.json(enrichRequest(request));
});

module.exports = router;
