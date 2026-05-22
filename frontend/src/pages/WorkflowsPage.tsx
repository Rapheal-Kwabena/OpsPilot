import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkflowStore } from '../store/workflowStore';
import { workflowService } from '../services/api';
import Sidebar from '../components/Sidebar';
import ResultViewer from '../components/ResultViewer';
import type { Workflow } from '../types';

type StatusType = 'all' | 'pending' | 'processing' | 'completed' | 'failed';
type CategoryType = 'all' | 'invoice' | 'support' | 'analytics' | 'scheduler';

export default function WorkflowsPage() {
  const navigate = useNavigate();
  const user = useWorkflowStore((s) => s.user);
  const workflows = useWorkflowStore((s) => s.workflows);
  const currentWorkflow = useWorkflowStore((s) => s.currentWorkflow);
  const setWorkflows = useWorkflowStore((s) => s.setWorkflows);
  const setCurrentWorkflow = useWorkflowStore((s) => s.setCurrentWorkflow);
  const addToast = useWorkflowStore((s) => s.addToast);

  // States
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusType>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryType>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'name-asc' | 'name-desc' | 'speed-asc' | 'speed-desc'>('date-desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [bulkDeleting, setBulkDeleting] = useState(false);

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

  // ── Delete single workflow ──────────────────────────────────
  const handleDeleteSingle = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this workflow?')) return;
    try {
      await workflowService.deleteWorkflow(id);
      addToast('success', 'Workflow deleted.');
      const updated = workflows.filter((w) => w.id !== id);
      setWorkflows(updated);
      setSelectedIds((prev) => prev.filter((prevId) => prevId !== id));
      if (selectedId === id) {
        setSelectedId(undefined);
        setCurrentWorkflow(null);
      }
    } catch {
      addToast('error', 'Failed to delete workflow.');
    }
  };

  // ── Bulk Actions ────────────────────────────────────────────
  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredWorkflows.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredWorkflows.map((w) => w.id));
    }
  };

  const handleToggleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((prevId) => prevId !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Are you sure you want to delete the ${selectedIds.length} selected workflows?`)) return;
    setBulkDeleting(true);
    try {
      // Delete in parallel
      await Promise.all(selectedIds.map((id) => workflowService.deleteWorkflow(id)));
      addToast('success', `Successfully deleted ${selectedIds.length} workflows.`);
      
      const updated = workflows.filter((w) => !selectedIds.includes(w.id));
      setWorkflows(updated);
      
      if (selectedId && selectedIds.includes(selectedId)) {
        setSelectedId(undefined);
        setCurrentWorkflow(null);
      }
      setSelectedIds([]);
    } catch {
      addToast('error', 'Failed to delete some workflows.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkExport = () => {
    const selectedWorkflows = workflows.filter((w) => selectedIds.includes(w.id));
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(selectedWorkflows, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `opspilot-workflows-export-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addToast('success', `Exported data for ${selectedIds.length} workflows.`);
  };

  // ── Filter and Sort ─────────────────────────────────────────
  const filteredWorkflows = useMemo(() => {
    return workflows
      .filter((w) => {
        const matchesSearch = w.filename.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === 'all' || w.status === statusFilter;
        const matchesCategory = categoryFilter === 'all' || w.content_type === categoryFilter;
        return matchesSearch && matchesStatus && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        if (sortBy === 'date-asc') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        if (sortBy === 'name-asc') return a.filename.localeCompare(b.filename);
        if (sortBy === 'name-desc') return b.filename.localeCompare(a.filename);
        if (sortBy === 'speed-asc') return (a.processing_time || 0) - (b.processing_time || 0);
        if (sortBy === 'speed-desc') return (b.processing_time || 0) - (a.processing_time || 0);
        return 0;
      });
  }, [workflows, search, statusFilter, categoryFilter, sortBy]);

  // Clean up selectedIds when filtered list shrinks
  useEffect(() => {
    const filteredIds = filteredWorkflows.map((w) => w.id);
    setSelectedIds((prev) => prev.filter((id) => filteredIds.includes(id)));
  }, [filteredWorkflows]);

  if (!user) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--surface-0)' }}>
      <Sidebar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top Header */}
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
          <div>
            <h1 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Workflows Database
            </h1>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
              Search, filter, and manage all your processed files
            </p>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
            Total: {filteredWorkflows.length} item{filteredWorkflows.length !== 1 && 's'}
          </div>
        </header>

        {/* Bulk Action Panel (grows/shrinks based on selection) */}
        {selectedIds.length > 0 && (
          <div className="glass animate-slide-up" style={{
            margin: '16px 28px 0',
            padding: '12px 20px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid rgba(99,102,241,0.25)',
            boxShadow: '0 4px 20px rgba(99,102,241,0.15)',
            zIndex: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.85rem' }}>
              <span style={{
                background: 'var(--accent-600)',
                color: 'white',
                padding: '2px 8px',
                borderRadius: '99px',
                fontWeight: 600,
                fontSize: '0.75rem',
              }}>
                {selectedIds.length} Selected
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>Bulk operations</span>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleBulkExport}
                className="btn-ghost"
                style={{ fontSize: '0.78rem', padding: '6px 12px', borderRadius: '8px' }}
              >
                📥 Export JSON
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                style={{
                  background: 'var(--status-failed)',
                  color: 'white',
                  border: 'none',
                  fontSize: '0.78rem',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  transition: 'opacity 0.2s',
                  opacity: bulkDeleting ? 0.6 : 1,
                }}
              >
                {bulkDeleting ? 'Deleting...' : '🗑️ Delete Selected'}
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="btn-ghost"
                style={{ fontSize: '0.78rem', padding: '6px 12px', borderRadius: '8px', opacity: 0.7 }}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Content Body Split Layout */}
        <main style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 380px', gap: '20px', padding: '20px 28px', overflowY: 'auto' }}>
          
          {/* Left Table Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            {/* Filters bar */}
            <div className="glass" style={{ borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Row 1: Search + Sort */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by filename or content keywords..."
                    className="input-field"
                    style={{ paddingLeft: '36px', height: '40px' }}
                  />
                  <span style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>🔍</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Sort:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="input-field"
                    style={{ width: '140px', height: '40px', fontSize: '0.8rem', padding: '0 8px' }}
                  >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                    <option value="name-asc">Name (A-Z)</option>
                    <option value="name-desc">Name (Z-A)</option>
                    <option value="speed-asc">Fastest Processing</option>
                    <option value="speed-desc">Slowest Processing</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Category & Status Filters */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '12px' }}>
                {/* Category filters */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '6px', letterSpacing: '0.5px' }}>Type:</span>
                  {(['all', 'invoice', 'support', 'analytics', 'scheduler'] as CategoryType[]).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        border: '1px solid',
                        borderColor: categoryFilter === cat ? 'var(--accent-500)' : 'rgba(255,255,255,0.06)',
                        background: categoryFilter === cat ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.02)',
                        color: categoryFilter === cat ? 'var(--accent-400)' : 'var(--text-secondary)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        textTransform: 'capitalize',
                      }}
                    >
                      {cat === 'all' ? 'All' : cat}
                    </button>
                  ))}
                </div>

                {/* Status filters */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '6px', letterSpacing: '0.5px' }}>Status:</span>
                  {(['all', 'pending', 'processing', 'completed', 'failed'] as StatusType[]).map((stat) => (
                    <button
                      key={stat}
                      onClick={() => setStatusFilter(stat)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        border: '1px solid',
                        borderColor: statusFilter === stat ? 'var(--accent-500)' : 'rgba(255,255,255,0.06)',
                        background: statusFilter === stat ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.02)',
                        color: statusFilter === stat ? 'var(--accent-400)' : 'var(--text-secondary)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        textTransform: 'capitalize',
                      }}
                    >
                      {stat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Workflows table list */}
            {loading ? (
              <div className="glass" style={{ padding: '60px', borderRadius: '16px', textAlign: 'center' }}>
                <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
                <p style={{ marginTop: '16px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading workflows...</p>
              </div>
            ) : filteredWorkflows.length > 0 ? (
              <div className="glass scrollbar-container" style={{
                borderRadius: '16px',
                overflow: 'hidden',
                maxHeight: 'calc(100vh - 250px)',
                overflowY: 'auto',
                boxShadow: 'var(--shadow-card)',
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <th style={{ padding: '16px 20px', width: '48px' }}>
                        <input
                          type="checkbox"
                          checked={selectedIds.length === filteredWorkflows.length && filteredWorkflows.length > 0}
                          onChange={handleToggleSelectAll}
                          style={{ cursor: 'pointer' }}
                        />
                      </th>
                      <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Filename</th>
                      <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: 600, width: '120px' }}>Category</th>
                      <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: 600, width: '120px' }}>Status</th>
                      <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: 600, width: '90px' }}>Duration</th>
                      <th style={{ padding: '16px 12px', color: 'var(--text-muted)', fontWeight: 600, width: '120px' }}>Created</th>
                      <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: 600, width: '80px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWorkflows.map((w) => {
                      const isSelected = selectedIds.includes(w.id);
                      const isRowActive = selectedId === w.id;
                      const formattedDate = new Date(w.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      // Categories styling
                      const catConfig: Record<string, { label: string; icon: string; style: React.CSSProperties }> = {
                        invoice: { label: 'Invoice', icon: '⚡', style: { color: 'var(--accent-400)', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' } },
                        support: { label: 'Support', icon: '💬', style: { color: 'var(--violet-400)', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)' } },
                        analytics: { label: 'Analytics', icon: '📊', style: { color: '#2dd4bf', background: 'rgba(45,212,191,0.08)', border: '1px solid rgba(45,212,191,0.2)' } },
                        scheduler: { label: 'Scheduler', icon: '📅', style: { color: '#fbbf24', background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' } },
                      };

                      const cat = catConfig[w.content_type] || {
                        label: w.content_type || 'Unknown',
                        icon: '📁',
                        style: { color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }
                      };

                      return (
                        <tr
                          key={w.id}
                          onClick={() => handleSelectWorkflow(w.id)}
                          style={{
                            borderBottom: '1px solid rgba(255,255,255,0.03)',
                            background: isRowActive ? 'rgba(99,102,241,0.08)' : isSelected ? 'rgba(255,255,255,0.01)' : 'transparent',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            if (!isRowActive) e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                          }}
                          onMouseLeave={(e) => {
                            if (!isRowActive) e.currentTarget.style.background = isSelected ? 'rgba(255,255,255,0.01)' : 'transparent';
                          }}
                        >
                          <td style={{ padding: '14px 20px' }} onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => handleToggleSelectRow(w.id, e as any)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ padding: '14px 12px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '240px' }}>
                            {w.filename}
                          </td>
                          <td style={{ padding: '14px 12px' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '0.72rem',
                              fontWeight: 500,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              ...cat.style
                            }}>
                              <span>{cat.icon}</span>
                              <span>{cat.label}</span>
                            </span>
                          </td>
                          <td style={{ padding: '14px 12px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <span className={`status-dot ${w.status}`} style={{ animation: (w.status === 'pending' || w.status === 'processing') ? 'pulseDot 1.4s infinite' : 'none' }} />
                              <span style={{
                                textTransform: 'capitalize',
                                fontWeight: 500,
                                color:
                                  w.status === 'completed' ? 'var(--status-completed)' :
                                  w.status === 'failed' ? 'var(--status-failed)' :
                                  w.status === 'processing' ? 'var(--status-processing)' :
                                  'var(--status-pending)'
                              }}>
                                {w.status}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: '14px 12px', color: 'var(--text-secondary)' }}>
                            {w.processing_time ? `${w.processing_time.toFixed(1)}s` : '—'}
                          </td>
                          <td style={{ padding: '14px 12px', color: 'var(--text-muted)' }}>
                            {formattedDate}
                          </td>
                          <td style={{ padding: '14px 20px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => handleDeleteSingle(w.id, e)}
                              style={{
                                background: 'none', border: 'none', color: 'var(--status-failed)',
                                padding: '4px 8px', borderRadius: '4px', cursor: 'pointer',
                                transition: 'background 0.2s',
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(248,113,113,0.1)'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                              title="Delete workflow"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="glass" style={{ padding: '80px 40px', borderRadius: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📂</div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>No workflows found</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', maxWidth: '300px', margin: '0 auto' }}>
                  No records match your filters, or you haven't uploaded any documents yet.
                </p>
              </div>
            )}
          </div>

          {/* Right Detail Pane */}
          <div>
            {currentWorkflow ? (
              <ResultViewer workflow={currentWorkflow} />
            ) : (
              <div className="glass animate-fade-in" style={{
                borderRadius: '16px', padding: '40px 24px',
                textAlign: 'center',
                position: 'sticky', top: '80px',
                border: '1px dashed rgba(99,102,241,0.12)',
              }}>
                <div className="animate-float" style={{ fontSize: '2.5rem', marginBottom: '14px' }}>🕵️‍♂️</div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>
                  Review Analysis Results
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '4px', lineHeight: 1.5 }}>
                  Select any row in the list database on the left to display its parsed AI metadata and output block.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
