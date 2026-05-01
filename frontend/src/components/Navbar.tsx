import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const linkStyle = ({ isActive }: { isActive: boolean }): React.CSSProperties => ({
    color: isActive ? '#2563eb' : '#374151',
    fontWeight: isActive ? 700 : 500,
    textDecoration: 'none',
    padding: '6px 12px',
    borderRadius: '6px',
    backgroundColor: isActive ? '#eff6ff' : 'transparent',
    transition: 'background-color 0.15s',
  });

  return (
    <nav style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 24px', height: '60px', backgroundColor: '#fff',
      borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, zIndex: 100,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1d4ed8', marginRight: '16px' }}>
          🗓 HRFlow
        </span>
        <NavLink to="/leave-requests/history" style={linkStyle}>My Leaves</NavLink>
        <NavLink to="/leave-requests/submit" style={linkStyle}>Submit Leave</NavLink>
        {(user?.role === 'manager' || user?.role === 'hr_admin') && (
          <NavLink to="/leave-requests/approvals" style={linkStyle}>Approvals</NavLink>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
          {user?.name}
          <span style={{
            marginLeft: '6px', fontSize: '0.7rem', backgroundColor: '#dbeafe',
            color: '#1d4ed8', padding: '1px 7px', borderRadius: '9999px', fontWeight: 600,
          }}>
            {user?.role?.replace('_', ' ')}
          </span>
        </span>
        <button
          onClick={handleLogout}
          style={{
            padding: '6px 14px', backgroundColor: '#f3f4f6', border: '1px solid #d1d5db',
            borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500,
            color: '#374151',
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
