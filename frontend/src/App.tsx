import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useWorkflowStore } from './store/workflowStore';
import { authService } from './services/api';
import './index.css';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import WorkflowsPage from './pages/WorkflowsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import ToastContainer from './components/Toast';

function App() {
  const user    = useWorkflowStore((s) => s.user);
  const setUser = useWorkflowStore((s) => s.setUser);

  // ── Restore session from token ──────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !user) {
      authService.me()
        .then((u) => setUser(u))
        .catch(() => {
          authService.verify(token)
            .then((result) => {
              if (result.valid) {
                setUser({ id: result.user_id, email: '', created_at: new Date().toISOString() });
              }
            })
            .catch(() => localStorage.removeItem('token'));
        });
    }
  }, [user, setUser]);

  return (
    <Router>
      <Routes>
        <Route path="/login"          element={<LoginPage />} />
        <Route path="/dashboard"      element={<DashboardPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/workflows"      element={<WorkflowsPage />} />
        <Route path="/analytics"      element={<AnalyticsPage />} />
        <Route path="/settings"       element={<SettingsPage />} />
        <Route path="/"               element={user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} />
        <Route path="*"               element={<Navigate to={user ? '/dashboard' : '/login'} />} />
      </Routes>
      <ToastContainer />
    </Router>
  );
}

export default App;
