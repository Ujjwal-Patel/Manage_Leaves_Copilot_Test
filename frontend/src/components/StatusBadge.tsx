import React from 'react';

type Status = 'approved' | 'pending' | 'rejected' | 'cancelled';

const statusStyles: Record<Status, React.CSSProperties> = {
  approved: { backgroundColor: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7' },
  pending: { backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' },
  rejected: { backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' },
  cancelled: { backgroundColor: '#f3f4f6', color: '#6b7280', border: '1px solid #d1d5db' },
};

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const style = statusStyles[status as Status] ?? {
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: '1px solid #d1d5db',
  };

  return (
    <span
      style={{
        ...style,
        padding: '2px 10px',
        borderRadius: '9999px',
        fontSize: '0.75rem',
        fontWeight: 600,
        textTransform: 'capitalize',
        display: 'inline-block',
        whiteSpace: 'nowrap',
      }}
    >
      {status}
    </span>
  );
}
