import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import SubmitLeave from './pages/leave-requests/SubmitLeave';
import LeaveHistory from './pages/leave-requests/LeaveHistory';
import ApprovalQueue from './pages/leave-requests/ApprovalQueue';
import LeaveDetail from './pages/leave-requests/LeaveDetail';

function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return (
    <>
      {isAuthenticated && <Navbar />}
      <main style={{ backgroundColor: '#f8fafc', minHeight: 'calc(100vh - 60px)' }}>
        {children}
      </main>
    </>
  );
}

function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/leave-requests/history" replace />} />
        <Route
          path="/leave-requests/history"
          element={<ProtectedRoute><LeaveHistory /></ProtectedRoute>}
        />
        <Route
          path="/leave-requests/submit"
          element={<ProtectedRoute><SubmitLeave /></ProtectedRoute>}
        />
        <Route
          path="/leave-requests/approvals"
          element={<ProtectedRoute roles={['manager', 'hr_admin']}><ApprovalQueue /></ProtectedRoute>}
        />
        <Route
          path="/leave-requests/:id"
          element={<ProtectedRoute><LeaveDetail /></ProtectedRoute>}
        />
        <Route path="*" element={<Navigate to="/leave-requests/history" replace />} />
      </Routes>
    </AppLayout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
