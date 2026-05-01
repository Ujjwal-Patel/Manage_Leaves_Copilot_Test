import client from './client';

export interface LeaveRequestFilters {
  year?: string;
  status?: string;
  leaveTypeId?: string;
  employeeId?: string;
  department?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateLeaveRequestPayload {
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  reason: string;
  employeeId?: string;
}

export const getLeaveRequests = (filters?: LeaveRequestFilters) =>
  client.get('/api/leave-requests', { params: filters }).then((r) => r.data);

export const getLeaveRequest = (id: string) =>
  client.get(`/api/leave-requests/${id}`).then((r) => r.data);

export const createLeaveRequest = (payload: CreateLeaveRequestPayload) =>
  client.post('/api/leave-requests', payload).then((r) => r.data);

export const approveLeaveRequest = (id: string) =>
  client.put(`/api/leave-requests/${id}/approve`).then((r) => r.data);

export const rejectLeaveRequest = (id: string, comment: string) =>
  client.put(`/api/leave-requests/${id}/reject`, { comment }).then((r) => r.data);

export const cancelLeaveRequest = (id: string) =>
  client.put(`/api/leave-requests/${id}/cancel`).then((r) => r.data);
