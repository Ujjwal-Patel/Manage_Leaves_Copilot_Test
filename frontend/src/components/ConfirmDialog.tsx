import React, { useEffect, useRef } from 'react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary',
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const confirmBtnStyle: React.CSSProperties =
    confirmVariant === 'danger'
      ? { backgroundColor: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer', padding: '8px 18px', borderRadius: '6px', fontWeight: 600 }
      : { backgroundColor: '#2563eb', color: '#fff', border: 'none', cursor: 'pointer', padding: '8px 18px', borderRadius: '6px', fontWeight: 600 };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      }}
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        style={{
          backgroundColor: '#fff', borderRadius: '10px', padding: '28px 32px',
          maxWidth: '440px', width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', color: '#111' }}>{title}</h3>
        {message && <p style={{ margin: '0 0 16px', color: '#374151' }}>{message}</p>}
        {children}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
          <button
            onClick={onCancel}
            style={{ padding: '8px 18px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontWeight: 500 }}
          >
            {cancelLabel}
          </button>
          <button onClick={onConfirm} style={confirmBtnStyle}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
