import { useState, useMemo } from 'react';
import type { Workflow } from '../types';
import { workflowService } from '../services/api';
import { useWorkflowStore } from '../store/workflowStore';

interface TaskListProps {
  workflows: Workflow[];
  onSelectWorkflow: (id: string) => void;
  selectedId?: string;
}

const AGENT_ICONS: Record<string, string> = {
  invoice: '💰',
  message: '💬',
  report:  '📊',
  task:    '📋',
  unknown: '🤖',
};

const STATUS_LABELS: Record<string, string> = {
  pending:    'Pending',
  processing: 'Processing',
  completed:  'Completed',
  failed:     'Failed',
};

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  pending:    { bg: 'rgba(251,191,36,0.1)',  text: '#fbbf24', border: 'rgba(251,191,36,0.25)' },
  processing: { bg: 'rgba(56,189,248,0.1)',  text: '#38bdf8', border: 'rgba(56,189,248,0.25)' },
  completed:  { bg: 'rgba(52,211,153,0.1)',  text: '#34d399', border: 'rgba(52,211,153,0.25)' },
  failed:     { bg: 'rgba(248,113,113,0.1)', text: '#f87171', border: 'rgba(248,113,113,0.25)' },
};

type FilterStatus = 'all' | 'pending' | 'processing' | 'completed' | 'failed';

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)   return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60)   return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)   return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function TaskList({ workflows, onSelectWorkflow, selectedId }: TaskListProps) {
  const [search,     setSearch]     = useState('');
  const [filter,     setFilter]     = useState<FilterStatus>('all');
  const addToast  = useWorkflowStore((s) => s.addToast);
  const setWorkflows = useWorkflowStore((s) => s.setWorkflows);

  const filtered = useMemo(() => {
    return workflows.filter((w) => {
      const matchSearch =
        !search ||
        w.filename.toLowerCase().includes(search.toLowerCase()) ||
        w.content_type.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === 'all' || w.status === filter;
      return matchSearch && matchFilter;
    });
  }, [workflows, search, filter]);

  const handleDelete = async (e: React.MouseEvent, id: string, filename: string) => {
    e.stopPropagation();
    try {
      await workflowService.deleteWorkflow(id);
      setWorkflows(workflows.filter((w) => w.id !== id));
      addToast('success', `"${filename}" deleted successfully.`);
    } catch {
      addToast('error', 'Failed to delete workflow.');
    }
  };

  const filterButtons: { status: FilterStatus; label: string }[] = [
    { status: 'all',        label: 'All' },
    { status: 'processing', label: 'Running' },
    { status: 'pending',    label: 'Pending' },
    { status: 'completed',  label: 'Done' },
    { status: 'failed',     label: 'Failed' },
  ];

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: workflows.length };
    for (const w of workflows) c[w.status] = (c[w.status] ?? 0) + 1;
    return c;
  }, [workflows]);

  return (
    <div className="glass animate-slide-up" style={{ borderRadius: '16px', overflow: 'hidden', animationDelay: '0.2s' }}>
      {/* Header */}
      <div style={{
        padding: '18px 20px 0',
        borderBottom: '1px solid rgba(99,102,241,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div style={{
            width: 34, height: 34, borderRadius: '9px',
            background: 'linear-gradient(135deg, #059669, #34d399)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.95rem', boxShadow: '0 4px 14px rgba(52,211,153,0.3)',
          }}>
            ◈
          </div>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Workflow Tasks</h2>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>
              {workflows.length} total
            </p>
          </div>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <span style={{
            position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-muted)', fontSize: '0.85rem', pointerEvents: 'none',
          }}>
            🔍
          </span>
          <input
            id="workflow-search"
            type="text"
            placeholder="Search by name or type…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search workflows"
            style={{
              width: '100%',
              background: 'rgba(11,14,31,0.6)',
              border: '1px solid rgba(99,102,241,0.15)',
              borderRadius: '8px',
              color: 'var(--text-primary)',
              padding: '8px 12px 8px 34px',
              fontSize: '0.85rem',
              fontFamily: 'inherit',
              outline: 'none',
              transition: 'border-color 0.2s',
            }}
            onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-500)')}
            onBlur={e => (e.currentTarget.style.borderColor = 'rgba(99,102,241,0.15)')}
          />
        </div>

        {/* Filter pills */}
        <div style={{ display: 'flex', gap: '6px', paddingBottom: '14px', overflowX: 'auto' }}>
          {filterButtons.map(({ status, label }) => {
            const isActive = filter === status;
            const count = counts[status] ?? 0;
            return (
              <button
                key={status}
                id={`filter-${status}`}
                onClick={() => setFilter(status)}
                style={{
                  padding: '4px 12px',
                  borderRadius: '99px',
                  fontSize: '0.75rem',
                  fontWeight: isActive ? 600 : 400,
                  border: isActive
                    ? '1px solid var(--accent-500)'
                    : '1px solid rgba(99,102,241,0.15)',
                  background: isActive ? 'rgba(99,102,241,0.2)' : 'transparent',
                  color: isActive ? 'var(--accent-400)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s',
                  display: 'flex', alignItems: 'center', gap: '5px',
                }}
              >
                {label}
                {count > 0 && (
                  <span style={{
                    background: isActive ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.07)',
                    borderRadius: '99px', padding: '0 5px',
                    fontSize: '0.65rem', lineHeight: '16px',
                  }}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      <div style={{ maxHeight: '460px', overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '10px' }}>📭</div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              {search ? 'No workflows match your search.' : 'No workflows in this category.'}
            </p>
          </div>
        ) : (
          filtered.map((workflow, i) => {
            const isSelected = workflow.id === selectedId;
            const sc = STATUS_COLORS[workflow.status] ?? STATUS_COLORS.pending;

            return (
              <div
                key={workflow.id}
                id={`workflow-item-${workflow.id}`}
                onClick={() => onSelectWorkflow(workflow.id)}
                style={{
                  padding: '14px 20px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  borderBottom: '1px solid rgba(99,102,241,0.07)',
                  borderLeft: isSelected ? '3px solid var(--accent-500)' : '3px solid transparent',
                  background: isSelected ? 'rgba(99,102,241,0.07)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  animation: `slideUp 0.3s ease ${i * 0.04}s both`,
                }}
                onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.04)'; }}
                onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                role="button"
                aria-label={`View workflow ${workflow.filename}`}
                tabIndex={0}
              >
                {/* Type icon */}
                <div style={{
                  width: 38, height: 38, borderRadius: '9px', flexShrink: 0,
                  background: 'rgba(99,102,241,0.1)',
                  border: '1px solid rgba(99,102,241,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1rem',
                }}>
                  {AGENT_ICONS[workflow.content_type] ?? '🤖'}
                </div>

                {/* Info */}
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{
                    fontSize: '0.875rem', fontWeight: 600,
                    color: 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    marginBottom: '5px',
                  }}>
                    {workflow.filename === 'text_upload' ? '📝 Text Paste' : workflow.filename}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {/* Content type badge */}
                    <span style={{
                      fontSize: '0.68rem', fontWeight: 600,
                      color: 'var(--text-muted)',
                      background: 'rgba(255,255,255,0.05)',
                      borderRadius: '4px', padding: '2px 6px',
                      textTransform: 'capitalize',
                    }}>
                      {workflow.content_type}
                    </span>
                    {/* Status pill */}
                    <span style={{
                      fontSize: '0.68rem', fontWeight: 600,
                      color: sc.text,
                      background: sc.bg,
                      border: `1px solid ${sc.border}`,
                      borderRadius: '99px',
                      padding: '2px 8px',
                      display: 'flex', alignItems: 'center', gap: '4px',
                    }}>
                      <span className={`status-dot ${workflow.status}`} style={{ width: 6, height: 6 }} />
                      {STATUS_LABELS[workflow.status]}
                    </span>
                  </div>
                </div>

                {/* Right: time + delete */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {relativeTime(workflow.created_at)}
                  </div>
                  {workflow.processing_time && (
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {workflow.processing_time.toFixed(1)}s
                    </div>
                  )}
                  <button
                    onClick={(e) => handleDelete(e, workflow.id, workflow.filename)}
                    aria-label={`Delete workflow ${workflow.filename}`}
                    style={{
                      marginTop: '4px',
                      background: 'none', border: 'none',
                      color: 'var(--text-muted)', cursor: 'pointer',
                      fontSize: '0.75rem', padding: '2px 4px',
                      borderRadius: '4px',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.color = 'var(--status-failed)'; e.currentTarget.style.background = 'rgba(248,113,113,0.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'none'; }}
                  >
                    🗑
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
