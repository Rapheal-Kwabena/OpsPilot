import { useState } from 'react';
import type { WorkflowDetail } from '../types';
import { useWorkflowStore } from '../store/workflowStore';

interface ResultViewerProps {
  workflow: WorkflowDetail;
}

const AGENT_ICONS: Record<string, string> = {
  'Finance Agent':   '💰',
  'Support Agent':   '💬',
  'Analytics Agent': '📊',
  'Scheduler Agent': '📋',
};

const AGENT_COLORS: Record<string, { gradient: string; glow: string }> = {
  'Finance Agent':   { gradient: 'linear-gradient(135deg, #7c3aed, #a78bfa)', glow: 'rgba(139,92,246,0.4)' },
  'Support Agent':   { gradient: 'linear-gradient(135deg, #0284c7, #38bdf8)', glow: 'rgba(56,189,248,0.4)' },
  'Analytics Agent': { gradient: 'linear-gradient(135deg, #059669, #34d399)', glow: 'rgba(52,211,153,0.4)' },
  'Scheduler Agent': { gradient: 'linear-gradient(135deg, #d97706, #fbbf24)', glow: 'rgba(251,191,36,0.4)' },
};

function renderValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined) {
    return <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>empty</span>;
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
        {value.map((item, i) => (
          <span key={i} style={{
            padding: '3px 10px', borderRadius: '99px', fontSize: '0.75rem',
            background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)',
            color: 'var(--accent-400)',
          }}>
            {String(item)}
          </span>
        ))}
      </div>
    );
  }

  if (typeof value === 'object') {
    return (
      <pre style={{
        fontSize: '0.75rem', color: 'var(--text-secondary)',
        background: 'rgba(0,0,0,0.2)', borderRadius: '8px',
        padding: '10px', marginTop: '6px',
        overflow: 'auto', maxHeight: '120px',
        whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        lineHeight: 1.5,
      }}>
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }

  // Currency detection
  const str = String(value);
  if (/^\$[\d,]+(\.\d+)?$/.test(str) || /^[\d,]+(\.\d+)? (USD|EUR|GBP)$/.test(str)) {
    return <span style={{ color: '#34d399', fontWeight: 700, fontSize: '1rem' }}>{str}</span>;
  }

  // Date detection
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    try {
      return <span style={{ color: 'var(--accent-400)' }}>{new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>;
    } catch { /* fall through */ }
  }

  return <span style={{ color: 'var(--text-primary)', lineHeight: 1.6 }}>{str}</span>;
}

export default function ResultViewer({ workflow }: ResultViewerProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['summary']));
  const [copied, setCopied] = useState(false);
  const addToast = useWorkflowStore((s) => s.addToast);

  const toggleSection = (key: string) => {
    const next = new Set(expandedSections);
    next.has(key) ? next.delete(key) : next.add(key);
    setExpandedSections(next);
  };

  const copyToClipboard = async () => {
    if (!workflow.result) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(workflow.result.result, null, 2));
      setCopied(true);
      addToast('success', 'Results copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast('error', 'Failed to copy to clipboard.');
    }
  };

  const downloadJson = () => {
    if (!workflow.result) return;
    const blob = new Blob([JSON.stringify(workflow.result.result, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `workflow-${workflow.workflow.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('info', 'Results downloaded as JSON.');
  };

  const agentName  = workflow.result?.agent ?? '';
  const agentStyle = AGENT_COLORS[agentName] ?? { gradient: 'linear-gradient(135deg, #4f46e5, #8b5cf6)', glow: 'rgba(99,102,241,0.4)' };
  const agentIcon  = AGENT_ICONS[agentName] ?? '🤖';
  const isProcessing = workflow.workflow.status === 'processing' || workflow.workflow.status === 'pending';

  return (
    <div className="glass animate-slide-right" style={{
      borderRadius: '16px', overflow: 'hidden',
      position: 'sticky', top: '80px',
      animationDelay: '0.15s',
    }}>
      {/* Header */}
      <div style={{ padding: '18px 20px', borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: 34, height: 34, borderRadius: '9px',
            background: 'linear-gradient(135deg, var(--accent-600), var(--violet-500))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.95rem', boxShadow: '0 4px 14px var(--accent-glow)',
          }}>
            📋
          </div>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Results</h2>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>
              {workflow.workflow.filename === 'text_upload' ? 'Text paste' : workflow.workflow.filename}
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      {workflow.result ? (
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Agent + timing cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {/* Agent card */}
            <div style={{
              padding: '14px', borderRadius: '12px',
              background: 'rgba(99,102,241,0.07)',
              border: '1px solid rgba(99,102,241,0.15)',
            }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                Agent
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '7px',
                  background: agentStyle.gradient,
                  boxShadow: `0 3px 12px ${agentStyle.glow}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.85rem', flexShrink: 0,
                }}>
                  {agentIcon}
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-400)', lineHeight: 1.2 }}>
                  {agentName}
                </span>
              </div>
            </div>

            {/* Timing card */}
            <div style={{
              padding: '14px', borderRadius: '12px',
              background: 'rgba(52,211,153,0.05)',
              border: '1px solid rgba(52,211,153,0.15)',
            }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                Processing
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#34d399', lineHeight: 1 }}>
                {workflow.result.processing_time.toFixed(2)}
                <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)', marginLeft: '2px' }}>s</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              id="copy-results-btn"
              onClick={copyToClipboard}
              aria-label="Copy results as JSON"
              style={{
                flex: 1, padding: '9px 12px', borderRadius: '9px', fontSize: '0.8rem',
                background: copied ? 'rgba(52,211,153,0.15)' : 'rgba(99,102,241,0.1)',
                border: `1px solid ${copied ? 'rgba(52,211,153,0.4)' : 'rgba(99,102,241,0.25)'}`,
                color: copied ? '#34d399' : 'var(--accent-400)',
                cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              }}
            >
              {copied ? '✓ Copied!' : '⊙ Copy JSON'}
            </button>
            <button
              id="download-results-btn"
              onClick={downloadJson}
              aria-label="Download results as JSON file"
              className="btn-ghost"
              style={{
                flex: 1, padding: '9px 12px', borderRadius: '9px', fontSize: '0.8rem', fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              }}
            >
              ↓ Download
            </button>
          </div>

          {/* Accordion fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '380px', overflowY: 'auto' }}>
            {Object.entries(workflow.result.result.data ?? workflow.result.result).map(([key, value]) => {
              const isExpanded = expandedSections.has(key);
              const isObj      = typeof value === 'object' && value !== null;
              const label      = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

              return (
                <div key={key} style={{
                  border: '1px solid rgba(99,102,241,0.12)',
                  borderRadius: '10px', overflow: 'hidden',
                  transition: 'border-color 0.15s',
                }}>
                  <button
                    onClick={() => toggleSection(key)}
                    aria-expanded={isExpanded}
                    style={{
                      width: '100%', padding: '10px 14px',
                      background: isExpanded ? 'rgba(99,102,241,0.08)' : 'transparent',
                      border: 'none', cursor: 'pointer',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      transition: 'background 0.15s',
                      gap: '8px',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(99,102,241,0.06)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = isExpanded ? 'rgba(99,102,241,0.08)' : 'transparent'; }}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'left' }}>
                      {label}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      {!isObj && !isExpanded && (
                        <span style={{
                          fontSize: '0.75rem', color: 'var(--text-muted)',
                          maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {String(value).slice(0, 30)}{String(value).length > 30 ? '…' : ''}
                        </span>
                      )}
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700 }}>
                        {isExpanded ? '−' : '+'}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="animate-fade-in" style={{
                      padding: '10px 14px 12px',
                      borderTop: '1px solid rgba(99,102,241,0.1)',
                      background: 'rgba(0,0,0,0.15)',
                    }}>
                      {renderValue(value)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : isProcessing ? (
        /* Skeleton loader */
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span className="spinner" />
            <span style={{ fontSize: '0.875rem', color: 'var(--accent-400)', fontWeight: 600 }}>
              AI Agent is processing…
            </span>
          </div>
          {[80, 60, 90, 50, 70].map((w, i) => (
            <div key={i} className="skeleton" style={{ height: 14, width: `${w}%`, borderRadius: 6 }} />
          ))}
        </div>
      ) : (
        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🔍</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500 }}>
            No results available
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '4px' }}>
            {workflow.workflow.status === 'failed' ? 'This workflow failed to process.' : 'Select a workflow to view its results.'}
          </p>
        </div>
      )}
    </div>
  );
}
