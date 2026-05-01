import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getLeaveTypes } from '../../api/leaveTypes';
import { getMyBalances, getBalancesForUser } from '../../api/leaveBalances';
import { getPublicHolidays } from '../../api/publicHolidays';
import { createLeaveRequest } from '../../api/leaveRequests';
import { getUsers } from '../../api/users';
import LoadingSpinner from '../../components/LoadingSpinner';

function calcWorkingDays(start: string, end: string, holidays: string[]): number {
  const holidaySet = new Set(holidays);
  let count = 0;
  const current = new Date(start);
  const endDate = new Date(end);
  current.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);
  while (current <= endDate) {
    const day = current.getDay();
    const dateStr = current.toISOString().slice(0, 10);
    if (day !== 0 && day !== 6 && !holidaySet.has(dateStr)) count++;
    current.setDate(current.getDate() + 1);
  }
  return count;
}

export default function SubmitLeave() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [leaveTypes, setLeaveTypes] = useState<any[]>([]);
  const [balances, setBalances] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    leaveTypeId: '',
    startDate: '',
    endDate: '',
    reason: '',
    onBehalfOf: '',
  });

  useEffect(() => {
    async function load() {
      try {
        const [lt, ph] = await Promise.all([getLeaveTypes(), getPublicHolidays()]);
        setLeaveTypes(lt);
        setHolidays(ph.map((h: any) => h.date));

        if (user?.role === 'hr_admin') {
          const [bal, us] = await Promise.all([getMyBalances(), getUsers()]);
          setBalances(bal);
          setAllUsers(us.filter((u: any) => u.id !== user.id));
        } else {
          const bal = await getMyBalances();
          setBalances(bal);
        }
      } catch {
        toast.error('Failed to load form data');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  // When "on behalf of" changes, load their balances
  useEffect(() => {
    if (user?.role === 'hr_admin' && form.onBehalfOf) {
      getBalancesForUser(form.onBehalfOf).then(setBalances).catch(() => {});
    } else if (user?.role === 'hr_admin' && !form.onBehalfOf) {
      getMyBalances().then(setBalances).catch(() => {});
    }
  }, [form.onBehalfOf, user]);

  const workingDays = useMemo(() => {
    if (!form.startDate || !form.endDate) return 0;
    if (new Date(form.startDate) > new Date(form.endDate)) return 0;
    return calcWorkingDays(form.startDate, form.endDate, holidays);
  }, [form.startDate, form.endDate, holidays]);

  const selectedBalance = useMemo(() => {
    if (!form.leaveTypeId) return null;
    return balances.find((b) => b.leaveTypeId === form.leaveTypeId) ?? null;
  }, [form.leaveTypeId, balances]);

  const remainingDays = selectedBalance ? selectedBalance.balance - selectedBalance.used : null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.leaveTypeId || !form.startDate || !form.endDate || !form.reason.trim()) {
      toast.error('All fields are required');
      return;
    }
    if (new Date(form.startDate) > new Date(form.endDate)) {
      toast.error('Start date must be before end date');
      return;
    }
    if (workingDays <= 0) {
      toast.error('No working days in the selected range');
      return;
    }
    if (remainingDays !== null && workingDays > remainingDays) {
      toast.error(`Insufficient balance. Requested: ${workingDays}, Available: ${remainingDays}`);
      return;
    }

    setSubmitting(true);
    try {
      await createLeaveRequest({
        leaveTypeId: form.leaveTypeId,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
        ...(user?.role === 'hr_admin' && form.onBehalfOf ? { employeeId: form.onBehalfOf } : {}),
      });
      toast.success('Leave request submitted!');
      navigate('/leave-requests/history');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ maxWidth: '600px', margin: '32px auto', padding: '0 16px' }}>
      <h2 style={{ color: '#111', marginBottom: '24px' }}>Submit Leave Request</h2>
      <div style={{ backgroundColor: '#fff', borderRadius: '10px', padding: '28px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb' }}>
        <form onSubmit={handleSubmit}>
          {user?.role === 'hr_admin' && (
            <div style={fieldStyle}>
              <label style={labelStyle}>Submit on behalf of (optional)</label>
              <select name="onBehalfOf" value={form.onBehalfOf} onChange={handleChange} style={inputStyle}>
                <option value="">Myself ({user.name})</option>
                {allUsers.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.department})</option>
                ))}
              </select>
            </div>
          )}

          <div style={fieldStyle}>
            <label style={labelStyle}>Leave Type <span style={{ color: '#dc2626' }}>*</span></label>
            <select name="leaveTypeId" value={form.leaveTypeId} onChange={handleChange} style={inputStyle} required>
              <option value="">Select leave type</option>
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>{lt.name}</option>
              ))}
            </select>
            {selectedBalance !== null && (
              <div style={{ marginTop: '6px', fontSize: '0.82rem', color: '#6b7280' }}>
                Balance: <strong style={{ color: remainingDays !== null && remainingDays < 5 ? '#dc2626' : '#059669' }}>{remainingDays} days remaining</strong>
                {' '}({selectedBalance.balance} total, {selectedBalance.used} used)
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={fieldStyle}>
              <label style={labelStyle}>Start Date <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="date" name="startDate" value={form.startDate} onChange={handleChange} style={inputStyle} required />
            </div>
            <div style={fieldStyle}>
              <label style={labelStyle}>End Date <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="date" name="endDate" value={form.endDate} onChange={handleChange} style={inputStyle} required />
            </div>
          </div>

          {workingDays > 0 && (
            <div style={{ padding: '10px 14px', backgroundColor: '#eff6ff', borderRadius: '8px', marginBottom: '16px', fontSize: '0.88rem', color: '#1d4ed8', fontWeight: 600 }}>
              📅 Working days: {workingDays} day{workingDays !== 1 ? 's' : ''}
            </div>
          )}

          <div style={fieldStyle}>
            <label style={labelStyle}>Reason <span style={{ color: '#dc2626' }}>*</span></label>
            <textarea
              name="reason"
              value={form.reason}
              onChange={handleChange}
              rows={3}
              placeholder="Please provide a reason for your leave..."
              style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button type="button" onClick={() => navigate('/leave-requests/history')} style={cancelBtnStyle}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} style={{ ...submitBtnStyle, opacity: submitting ? 0.7 : 1 }}>
              {submitting ? 'Submitting…' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const fieldStyle: React.CSSProperties = { marginBottom: '16px' };
const labelStyle: React.CSSProperties = { display: 'block', marginBottom: '6px', fontWeight: 600, color: '#374151', fontSize: '0.88rem' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: '7px', fontSize: '0.95rem', boxSizing: 'border-box', outline: 'none' };
const cancelBtnStyle: React.CSSProperties = { padding: '9px 20px', border: '1px solid #d1d5db', borderRadius: '7px', background: '#fff', cursor: 'pointer', fontWeight: 500 };
const submitBtnStyle: React.CSSProperties = { padding: '9px 20px', border: 'none', borderRadius: '7px', backgroundColor: '#2563eb', color: '#fff', cursor: 'pointer', fontWeight: 700 };
