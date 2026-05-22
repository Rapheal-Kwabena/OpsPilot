import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkflowStore } from '../store/workflowStore';
import { workflowService } from '../services/api';
import Sidebar from '../components/Sidebar';
import StatsBar from '../components/StatsBar';
import UploadSection from '../components/UploadSection';
import TaskList from '../components/TaskList';
import ResultViewer from '../components/ResultViewer';

export default function DashboardPage() {
  const navigate            = useNavigate();
  const user                = useWorkflowStore((s) => s.user);
  const workflows           = useWorkflowStore((s) => s.workflows);
  const currentWorkflow     = useWorkflowStore((s) => s.currentWorkflow);
  const setWorkflows        = useWorkflowStore((s) => s.setWorkflows);
  const setCurrentWorkflow  = useWorkflowStore((s) => s.setCurrentWorkflow);
  const addToast            = useWorkflowStore((s) => s.addToast);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | undefined>();

  // ── Redirect if unauthenticated ─────────────────────────────
  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  // ── Fetch + poll workflows ──────────────────────────────────
  useEffect(() => {
    if (!user) return;

    const fetchWorkflows = async () => {
      try {
        const data = await workflowService.getWorkflows();
        setWorkflows(data);
      } catch {
        // silently fail on polling errors
      } finally {
        setLoading(false);
      }
    };

    fetchWorkflows();
    const interval = setInterval(fetchWorkflows, 4000);
    return () => clearInterval(interval);
  }, [user, setWorkflows]);

  // ── Select a workflow and fetch its detail ──────────────────
  const handleSelectWorkflow = async (id: string) => {
    setSelectedId(id);
    try {
      const detail = await workflowService.getWorkflow(id);
      setCurrentWorkflow(detail);
    } catch {
      addToast('error', 'Failed to load workflow details.');
    }
  };

  // ── After upload: refresh list ──────────────────────────────
  const handleUploadSuccess = async () => {
    try {
      const data = await workflowService.getWorkflows();
      setWorkflows(data);
    } catch { /* already in store via addWorkflow */ }
  };

  if (!user) return null;

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: 'var(--surface-0)',
    }}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <header style={{
          height: '64px',
          padding: '0 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(99,102,241,0.1)',
          background: 'rgba(12,15,40,0.8)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
          flexShrink: 0,
        }}>
          {/* Page title */}
          <div>
            <h1 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Dashboard
            </h1>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
              Manage and monitor your AI workflows
            </p>
          </div>

          {/* Right: greeting + status indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Live indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span className="status-dot processing" />
              Live
            </div>
            {/* User avatar */}
            <div style={{
              width: 34, height: 34, borderRadius: '50%',
              background: 'linear-gradient(135deg, #4f46e5, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700, color: 'white',
              flexShrink: 0, cursor: 'default',
              title: user.email,
            }}>
              {user.email?.slice(0, 2).toUpperCase() ?? 'OP'}
            </div>
          </div>
        </header>

        {/* Scrollable content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {/* Stats bar */}
          <StatsBar workflows={workflows} />

          {/* Main grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 360px',
            gap: '20px',
            alignItems: 'start',
          }}>
            {/* Left column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
              <UploadSection onSuccess={handleUploadSuccess} />

              {loading ? (
                <div className="glass animate-fade-in" style={{
                  borderRadius: '16px', padding: '40px',
                  textAlign: 'center',
                }}>
                  <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
                  <p style={{ color: 'var(--text-muted)', marginTop: '14px', fontSize: '0.875rem' }}>
                    Loading workflows…
                  </p>
                </div>
              ) : workflows.length > 0 ? (
                <TaskList
                  workflows={workflows}
                  onSelectWorkflow={handleSelectWorkflow}
                  selectedId={selectedId}
                />
              ) : (
                <div className="glass animate-fade-in" style={{
                  borderRadius: '16px', padding: '48px 24px',
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🚀</div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Ready to automate?
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.6 }}>
                    Upload a document or paste some text above to kick off your first AI workflow.
                  </p>
                </div>
              )}
            </div>

            {/* Right column: Result viewer */}
            <div>
              {currentWorkflow ? (
                <ResultViewer workflow={currentWorkflow} />
              ) : (
                <div className="glass animate-fade-in" style={{
                  borderRadius: '16px', padding: '40px 24px',
                  textAlign: 'center',
                  position: 'sticky', top: '80px',
                }}>
                  <div className="animate-float" style={{ fontSize: '2.5rem', marginBottom: '14px' }}>👆</div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500 }}>
                    Select a workflow to view AI results
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '4px' }}>
                    Click any item in the task list
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
