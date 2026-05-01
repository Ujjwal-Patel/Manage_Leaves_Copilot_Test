import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getLeaveRequests, approveLeaveRequest, rejectLeaveRequest } from '../../api/leaveRequests';
import { getUsers } from '../../api/users';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function ApprovalQueue() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters (HR only)
  const [searchName, setSearchName] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState(user?.role === 'hr_admin' ? '' : 'pending');
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');

  // Dialog state
  const [approveTarget, setApproveTarget] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const departments = Array.from(new Set(allUsers.map((u) => u.department))).sort();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filterStatus) params.status = filterStatus;
      if (filterDept && user?.role === 'hr_admin') params.department = filterDept;
      if (filterStart && user?.role === 'hr_admin') params.startDate = filterStart;
      if (filterEnd && user?.role === 'hr_admin') params.endDate = filterEnd;

      const [reqs, users] = await Promise.all([getLeaveRequests(params), getUsers()]);
      setRequests(reqs);
      setAllUsers(users);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterDept, filterStart, filterEnd, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // For managers: filter to only show team members' requests (not own)
  const visibleRequests = requests.filter((r) => {
    if (user?.role === 'manager' && r.employeeId === user.id) return false;
    if (searchName) {
      const name = r.employeeName?.toLowerCase() ?? '';
      if (!name.includes(searchName.toLowerCase())) return false;
    }
    return true;
  });

  const handleApprove = async () => {
    if (!approveTarget) return;
    setActionLoading(true);
    try {
      await approveLeaveRequest(approveTarget);
      toast.success('Request approved');
      setApproveTarget(null);
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to approve');
      setApproveTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectComment.trim()) {
      toast.error('A reason is required to reject');
      return;
    }
    setActionLoading(true);
    try {
      await rejectLeaveRequest(rejectTarget, rejectComment.trim());
      toast.success('Request rejected');
      setRejectTarget(null);
      setRejectComment('');
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to reject');
      setRejectTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '32px auto', padding: '0 16px' }}>
      <h2 style={{ margin: '0 0 24px', color: '#111' }}>
        {user?.role === 'hr_admin' ? 'All Leave Requests' : 'Team Approval Queue'}
      </h2>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        {(user?.role === 'hr_admin') && (
          <input
            type="text"
            placeholder="Search by employee name..."
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            style={{ ...filterStyle, minWidth: '200px' }}
          />
        )}
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={filterStyle}>
          {user?.role === 'hr_admin' && <option value="">All Statuses</option>}
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
        {user?.role === 'hr_admin' && (
          <>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} style={filterStyle}>
              <option value="">All Departments</option>
              {departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} style={filterStyle} title="From date" />
            <input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} style={filterStyle} title="To date" />
          </>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : visibleRequests.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#9ca3af' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
          <p style={{ margin: 0 }}>No requests found.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb' }}>
                {['Employee', 'Department', 'Leave Type', 'Start', 'End', 'Days', 'Reason', 'Status', 'Actions'].map((h) => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>{r.employeeName}</td>
                  <td style={{ ...tdStyle, color: '#6b7280', fontSize: '0.82rem' }}>{r.employeeDepartment}</td>
                  <td style={tdStyle}>{r.leaveTypeName}</td>
                  <td style={tdStyle}>{format(parseISO(r.startDate), 'dd MMM yyyy')}</td>
                  <td style={tdStyle}>{format(parseISO(r.endDate), 'dd MMM yyyy')}</td>
                  <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 600 }}>{r.workingDays}</td>
                  <td style={{ ...tdStyle, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.reason}>{r.reason}</td>
                  <td style={tdStyle}><StatusBadge status={r.status} /></td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <Link to={`/leave-requests/${r.id}`} style={viewBtnStyle}>View</Link>
                      {r.status === 'pending' && (
                        <>
                          <button onClick={() => setApproveTarget(r.id)} style={approveBtnStyle}>Approve</button>
                          <button onClick={() => { setRejectTarget(r.id); setRejectComment(''); }} style={rejectBtnStyle}>Reject</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Approve Dialog */}
      <ConfirmDialog
        isOpen={!!approveTarget}
        title="Approve Leave Request"
        message="Are you sure you want to approve this leave request?"
        confirmLabel={actionLoading ? 'Approving…' : 'Approve'}
        confirmVariant="primary"
        onConfirm={handleApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {/* Reject Dialog */}
      <ConfirmDialog
        isOpen={!!rejectTarget}
        title="Reject Leave Request"
        confirmLabel={actionLoading ? 'Rejecting…' : 'Reject'}
        confirmVariant="danger"
        onConfirm={handleReject}
        onCancel={() => { setRejectTarget(null); setRejectComment(''); }}
      >
        <div style={{ marginBottom: '4px' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem', color: '#374151', marginBottom: '6px' }}>
            Reason for rejection <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea
            rows={3}
            value={rejectComment}
            onChange={(e) => setRejectComment(e.target.value)}
            placeholder="Please provide a reason..."
            style={{ width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: '6px', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.9rem', boxSizing: 'border-box' }}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

const filterStyle: React.CSSProperties = { padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: '7px', fontSize: '0.88rem', cursor: 'pointer', outline: 'none' };
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', border: '1px solid #e5e7eb' };
const thStyle: React.CSSProperties = { padding: '11px 14px', textAlign: 'left', fontWeight: 600, fontSize: '0.82rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb' };
const tdStyle: React.CSSProperties = { padding: '12px 14px', fontSize: '0.9rem', color: '#374151', verticalAlign: 'middle' };
const viewBtnStyle: React.CSSProperties = { padding: '4px 9px', borderRadius: '5px', backgroundColor: '#eff6ff', color: '#2563eb', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 600 };
const approveBtnStyle: React.CSSProperties = { padding: '4px 9px', borderRadius: '5px', backgroundColor: '#d1fae5', color: '#065f46', border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 };
const rejectBtnStyle: React.CSSProperties = { padding: '4px 9px', borderRadius: '5px', backgroundColor: '#fee2e2', color: '#991b1b', border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 };
