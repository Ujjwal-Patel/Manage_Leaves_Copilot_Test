import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { getLeaveRequests, cancelLeaveRequest } from '../../api/leaveRequests';
import { getLeaveTypes } from '../../api/leaveTypes';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function LeaveHistory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [requests, setRequests] = useState<any[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);

  const year = searchParams.get('year') || '';
  const status = searchParams.get('status') || '';
  const leaveTypeId = searchParams.get('leaveTypeId') || '';

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLeaveRequests({ year: year || undefined, status: status || undefined, leaveTypeId: leaveTypeId || undefined });
      setRequests(data);
    } catch {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [year, status, leaveTypeId]);

  useEffect(() => {
    getLeaveTypes().then(setLeaveTypes).catch(() => {});
    fetchRequests();
  }, [fetchRequests]);

  const handleFilterChange = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelLeaveRequest(cancelTarget);
      toast.success('Request cancelled');
      setCancelTarget(null);
      fetchRequests();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to cancel');
      setCancelTarget(null);
    }
  };

  const currentYear = new Date().getFullYear();
  const years = [currentYear - 1, currentYear, currentYear + 1].map(String);

  return (
    <div style={{ maxWidth: '1000px', margin: '32px auto', padding: '0 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ margin: 0, color: '#111' }}>My Leave History</h2>
        <button onClick={() => navigate('/leave-requests/submit')} style={primaryBtnStyle}>
          + Submit Leave
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <select value={year} onChange={(e) => handleFilterChange('year', e.target.value)} style={filterStyle}>
          <option value="">All Years</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={status} onChange={(e) => handleFilterChange('status', e.target.value)} style={filterStyle}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={leaveTypeId} onChange={(e) => handleFilterChange('leaveTypeId', e.target.value)} style={filterStyle}>
          <option value="">All Types</option>
          {leaveTypes.map((lt) => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📋</div>
          <p style={{ fontSize: '1rem', margin: 0 }}>No leave requests found.</p>
          <button onClick={() => navigate('/leave-requests/submit')} style={{ ...primaryBtnStyle, marginTop: '16px' }}>
            Submit your first request
          </button>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb' }}>
                {['Leave Type', 'Start Date', 'End Date', 'Days', 'Reason', 'Status', 'Submitted', 'Actions'].map((h) => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={tdStyle}>{r.leaveTypeName}</td>
                  <td style={tdStyle}>{format(parseISO(r.startDate), 'dd MMM yyyy')}</td>
                  <td style={tdStyle}>{format(parseISO(r.endDate), 'dd MMM yyyy')}</td>
                  <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 600 }}>{r.workingDays}</td>
                  <td style={{ ...tdStyle, maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.reason}>{r.reason}</td>
                  <td style={tdStyle}><StatusBadge status={r.status} /></td>
                  <td style={{ ...tdStyle, color: '#9ca3af', fontSize: '0.8rem' }}>{format(parseISO(r.createdAt), 'dd MMM yyyy')}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Link to={`/leave-requests/${r.id}`} style={viewBtnStyle}>View</Link>
                      {['pending', 'approved'].includes(r.status) && (
                        <button onClick={() => setCancelTarget(r.id)} style={cancelBtnStyle}>Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!cancelTarget}
        title="Cancel Leave Request"
        message="Are you sure you want to cancel this leave request? This action cannot be undone."
        confirmLabel="Yes, Cancel Request"
        cancelLabel="Keep Request"
        confirmVariant="danger"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

const primaryBtnStyle: React.CSSProperties = { padding: '9px 18px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '7px', cursor: 'pointer', fontWeight: 600 };
const filterStyle: React.CSSProperties = { padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: '7px', fontSize: '0.88rem', cursor: 'pointer', outline: 'none' };
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', border: '1px solid #e5e7eb' };
const thStyle: React.CSSProperties = { padding: '11px 14px', textAlign: 'left', fontWeight: 600, fontSize: '0.82rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb' };
const tdStyle: React.CSSProperties = { padding: '12px 14px', fontSize: '0.9rem', color: '#374151', verticalAlign: 'middle' };
const viewBtnStyle: React.CSSProperties = { padding: '4px 10px', borderRadius: '5px', backgroundColor: '#eff6ff', color: '#2563eb', textDecoration: 'none', fontSize: '0.82rem', fontWeight: 600 };
const cancelBtnStyle: React.CSSProperties = { padding: '4px 10px', borderRadius: '5px', backgroundColor: '#fff0f0', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 };
