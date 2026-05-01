const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

// Pre-hash passwords for seed data
function hashPassword(plain) {
  return bcrypt.hashSync(plain, SALT_ROUNDS);
}

const users = [
  { id: 'u1', name: 'Alice Employee', email: 'alice@example.com', password: hashPassword('password123'), role: 'employee', department: 'Engineering', managerId: 'u2' },
  { id: 'u2', name: 'Bob Manager', email: 'bob@example.com', password: hashPassword('password123'), role: 'manager', department: 'Engineering', managerId: 'u4' },
  { id: 'u3', name: 'Carol Employee', email: 'carol@example.com', password: hashPassword('password123'), role: 'employee', department: 'Marketing', managerId: 'u5' },
  { id: 'u4', name: 'Dave HR Admin', email: 'dave@example.com', password: hashPassword('password123'), role: 'hr_admin', department: 'HR', managerId: null },
  { id: 'u5', name: 'Eve Manager', email: 'eve@example.com', password: hashPassword('password123'), role: 'manager', department: 'Marketing', managerId: 'u4' },
];

const leaveTypes = [
  { id: 'lt1', name: 'Annual Leave', description: 'Standard annual leave' },
  { id: 'lt2', name: 'Sick Leave', description: 'Medical/sick leave' },
  { id: 'lt3', name: 'Unpaid Leave', description: 'Leave without pay' },
  { id: 'lt4', name: 'Maternity/Paternity Leave', description: 'Parental leave' },
];

const leaveBalances = [
  { id: 'lb1', userId: 'u1', leaveTypeId: 'lt1', balance: 15, used: 0 },
  { id: 'lb2', userId: 'u1', leaveTypeId: 'lt2', balance: 10, used: 0 },
  { id: 'lb3', userId: 'u2', leaveTypeId: 'lt1', balance: 15, used: 0 },
  { id: 'lb4', userId: 'u2', leaveTypeId: 'lt2', balance: 10, used: 0 },
  { id: 'lb5', userId: 'u3', leaveTypeId: 'lt1', balance: 15, used: 0 },
  { id: 'lb6', userId: 'u3', leaveTypeId: 'lt2', balance: 10, used: 0 },
  { id: 'lb7', userId: 'u4', leaveTypeId: 'lt1', balance: 15, used: 0 },
  { id: 'lb8', userId: 'u5', leaveTypeId: 'lt1', balance: 15, used: 0 },
];

const publicHolidays = [
  { date: '2026-01-01', name: "New Year's Day" },
  { date: '2026-12-25', name: 'Christmas Day' },
  { date: '2026-12-26', name: 'Boxing Day' },
  { date: '2026-07-04', name: 'Independence Day' },
];

const leaveRequests = [];

module.exports = { users, leaveTypes, leaveBalances, publicHolidays, leaveRequests };
