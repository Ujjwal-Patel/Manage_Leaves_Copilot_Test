import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getLeaveRequest, cancelLeaveRequest, approveLeaveRequest, rejectLeaveRequest } from '../../api/leaveRequests';
import { getUsers } from '../../api/users';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function LeaveDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [request, setRequest] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const [req, users] = await Promise.all([getLeaveRequest(id), getUsers()]);
        setRequest(req);
        setAllUsers(users);
      } catch (err: any) {
        if (err?.response?.status === 403 || err?.response?.status === 404) {
          navigate('/leave-requests/history', { replace: true });
        } else {
          toast.error('Failed to load request');
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, navigate]);

  const handleCancel = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const updated = await cancelLeaveRequest(id);
      setRequest(updated);
      toast.success('Request cancelled');
      setCancelOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to cancel');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const updated = await approveLeaveRequest(id);
      setRequest(updated);
      toast.success('Request approved');
      setApproveOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to approve');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!id || !rejectComment.trim()) {
      toast.error('A reason is required');
      return;
    }
    setActionLoading(true);
    try {
      const updated = await rejectLeaveRequest(id, rejectComment.trim());
      setRequest(updated);
      toast.success('Request rejected');
      setRejectOpen(false);
      setRejectComment('');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to reject');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!request) return null;

  const isOwner = user?.id === request.employeeId;
  const isHR = user?.role === 'hr_admin';
  const isManagerOfEmployee = user?.role === 'manager' && request.managerId === user.id;
  const canCancel = (isOwner || isHR) && ['pending', 'approved'].includes(request.status);
  const canApproveReject = (isManagerOfEmployee || isHR) && request.status === 'pending';

  const reviewedByUser = request.reviewedBy ? allUsers.find((u) => u.id === request.reviewedBy) : null;
  const submittedByUser = request.submittedBy ? allUsers.find((u) => u.id === request.submittedBy) : null;

  const formatDate = (d: string) => {
    try { return format(parseISO(d), 'dd MMMM yyyy'); } catch { return d; }
  };
  const formatDateTime = (d: string) => {
    try { return format(parseISO(d), 'dd MMM yyyy, HH:mm'); } catch { return d; }
  };

  return (
    <div style={{ maxWidth: '700px', margin: '32px auto', padding: '0 16px' }}>
      <button onClick={() => navigate(-1)} style={{ marginBottom: '16px', background: 'none', border: 'none', cursor: 'pointer', color: '#2563eb', fontSize: '0.9rem', padding: 0 }}>
        ← Back
      </button>

      <div style={{ backgroundColor: '#fff', borderRadius: '10px', padding: '28px 32px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
          <div>
            <h2 style={{ margin: '0 0 6px', color: '#111', fontSize: '1.3rem' }}>Leave Request Details</h2>
            <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.8rem' }}>ID: {request.id}</p>
          </div>
          <StatusBadge status={request.status} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <DetailItem label="Employee" value={request.employeeName} />
          <DetailItem label="Department" value={request.employeeDepartment} />
          <DetailItem label="Leave Type" value={request.leaveTypeName} />
          <DetailItem label="Working Days" value={String(request.workingDays)} />
          <DetailItem label="Start Date" value={formatDate(request.startDate)} />
          <DetailItem label="End Date" value={formatDate(request.endDate)} />
          <DetailItem label="Submitted On" value={formatDateTime(request.createdAt)} />
          {submittedByUser && <DetailItem label="Submitted By" value={submittedByUser.name} />}
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={labelStyle}>Reason</label>
          <p style={{ margin: 0, padding: '10px 14px', backgroundColor: '#f9fafb', borderRadius: '8px', color: '#374151', fontSize: '0.95rem', lineHeight: 1.6 }}>
            {request.reason}
          </p>
        </div>

        {/* Review History */}
        {(request.reviewedBy || request.reviewComment) && (
          <div style={{ marginBottom: '20px', padding: '14px', backgroundColor: request.status === 'rejected' ? '#fff5f5' : '#f0fdf4', borderRadius: '8px', border: `1px solid ${request.status === 'rejected' ? '#fca5a5' : '#86efac'}` }}>
            <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', color: '#374151' }}>Review History</h4>
            {reviewedByUser && <DetailItem label="Reviewed By" value={reviewedByUser.name} />}
            {request.reviewedAt && <DetailItem label="Reviewed At" value={formatDateTime(request.reviewedAt)} />}
            {request.reviewComment && <DetailItem label="Comment" value={request.reviewComment} />}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingTop: '12px', borderTop: '1px solid #f3f4f6' }}>
          {canApproveReject && (
            <>
              <button onClick={() => setApproveOpen(true)} style={approveBtnStyle}>Approve</button>
              <button onClick={() => { setRejectOpen(true); setRejectComment(''); }} style={rejectBtnStyle}>Reject</button>
            </>
          )}
          {canCancel && (
            <button onClick={() => setCancelOpen(true)} style={cancelBtnStyle}>Cancel Request</button>
          )}
        </div>
      </div>

      <ConfirmDialog isOpen={cancelOpen} title="Cancel Leave Request" message="Are you sure you want to cancel this request?" confirmLabel="Yes, Cancel" confirmVariant="danger" onConfirm={handleCancel} onCancel={() => setCancelOpen(false)} />
      <ConfirmDialog isOpen={approveOpen} title="Approve Leave Request" message="Approve this leave request?" confirmLabel={actionLoading ? 'Approving…' : 'Approve'} confirmVariant="primary" onConfirm={handleApprove} onCancel={() => setApproveOpen(false)} />
      <ConfirmDialog isOpen={rejectOpen} title="Reject Leave Request" confirmLabel={actionLoading ? 'Rejecting…' : 'Reject'} confirmVariant="danger" onConfirm={handleReject} onCancel={() => { setRejectOpen(false); setRejectComment(''); }}>
        <div>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem', color: '#374151', marginBottom: '6px' }}>
            Reason <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <textarea rows={3} value={rejectComment} onChange={(e) => setRejectComment(e.target.value)} placeholder="Reason for rejection..." style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', fontFamily: 'inherit', fontSize: '0.9rem', boxSizing: 'border-box', resize: 'vertical' }} />
        </div>
      </ConfirmDialog>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={labelStyle}>{label}</div>
      <div style={{ fontSize: '0.95rem', color: '#111', fontWeight: 500 }}>{value}</div>
    </div>
  );
}

const labelStyle: React.CSSProperties = { fontSize: '0.78rem', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' };
const approveBtnStyle: React.CSSProperties = { padding: '9px 18px', borderRadius: '7px', backgroundColor: '#d1fae5', color: '#065f46', border: 'none', cursor: 'pointer', fontWeight: 600 };
const rejectBtnStyle: React.CSSProperties = { padding: '9px 18px', borderRadius: '7px', backgroundColor: '#fee2e2', color: '#991b1b', border: 'none', cursor: 'pointer', fontWeight: 600 };
const cancelBtnStyle: React.CSSProperties = { padding: '9px 18px', borderRadius: '7px', backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db', cursor: 'pointer', fontWeight: 600 };
