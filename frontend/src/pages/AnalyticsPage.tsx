import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkflowStore } from '../store/workflowStore';
import { workflowService } from '../services/api';
import Sidebar from '../components/Sidebar';
import type { Workflow, WorkflowDetail } from '../types';

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const user = useWorkflowStore((s) => s.user);
  const workflows = useWorkflowStore((s) => s.workflows);
  const setWorkflows = useWorkflowStore((s) => s.setWorkflows);
  const addToast = useWorkflowStore((s) => s.addToast);

  // Detail cache for completed workflows
  const [details, setDetails] = useState<Record<string, WorkflowDetail>>({});
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  // ── Redirect if unauthenticated ─────────────────────────────
  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  // ── Fetch + poll base workflows list ────────────────────────
  useEffect(() => {
    if (!user) return;

    const fetchWorkflows = async () => {
      try {
        const data = await workflowService.getWorkflows();
        setWorkflows(data);
      } catch {
        // silently ignore polling errors
      }
    };

    fetchWorkflows();
    const interval = setInterval(fetchWorkflows, 4000);
    return () => clearInterval(interval);
  }, [user, setWorkflows]);

  // ── Batch fetch workflow details for completed items ────────
  useEffect(() => {
    const completedWorkflows = workflows.filter((w) => w.status === 'completed');
    if (completedWorkflows.length === 0) return;

    // Fetch details for the latest 15 completed workflows that aren't already cached
    const pendingIds = completedWorkflows
      .slice(0, 15)
      .map((w) => w.id)
      .filter((id) => !details[id]);

    if (pendingIds.length === 0 || loadingDetails) return;

    const fetchAllDetails = async () => {
      setLoadingDetails(true);
      try {
        const results = await Promise.all(
          pendingIds.map(async (id) => {
            try {
              const res = await workflowService.getWorkflow(id);
              return { id, detail: res };
            } catch {
              return { id, detail: null };
            }
          })
        );

        setDetails((prev) => {
          const next = { ...prev };
          results.forEach(({ id, detail }) => {
            if (detail) next[id] = detail;
          });
          return next;
        });
      } catch {
        // fail silently to avoid toast spam during polls
      } finally {
        setLoadingDetails(false);
      }
    };

    fetchAllDetails();
  }, [workflows, details, loadingDetails]);

  // ── Dynamic calculations ────────────────────────────────────
  const stats = useMemo(() => {
    const total = workflows.length;
    const completed = workflows.filter((w) => w.status === 'completed').length;
    const failed = workflows.filter((w) => w.status === 'failed').length;
    const processing = workflows.filter((w) => w.status === 'processing' || w.status === 'pending').length;

    // Success rate
    const totalFinished = completed + failed;
    const successRate = totalFinished > 0 ? Math.round((completed / totalFinished) * 100) : 100;

    // Speeds
    const completedWorkflows = workflows.filter((w) => w.status === 'completed' && w.processing_time);
    const avgSpeed = completedWorkflows.length > 0
      ? completedWorkflows.reduce((acc, w) => acc + (w.processing_time || 0), 0) / completedWorkflows.length
      : 0;

    // Agent breakdown speeds
    const agentSpeeds: Record<string, { sum: number; count: number }> = {};
    completedWorkflows.forEach((w) => {
      const type = w.content_type || 'unknown';
      if (!agentSpeeds[type]) agentSpeeds[type] = { sum: 0, count: 0 };
      agentSpeeds[type].sum += w.processing_time || 0;
      agentSpeeds[type].count += 1;
    });

    const averageByAgent = Object.entries(agentSpeeds).reduce((acc, [type, val]) => {
      acc[type] = val.sum / val.count;
      return acc;
    }, {} as Record<string, number>);

    return {
      total,
      completed,
      failed,
      processing,
      successRate,
      avgSpeed,
      averageByAgent
    };
  }, [workflows]);

  // ── Extracted AI Insights calculations ──────────────────────
  const insights = useMemo(() => {
    let totalInvoiced = 0;
    const vendors: Record<string, number> = {};
    const sentiments = { positive: 0, neutral: 0, negative: 0, total: 0 };
    const upcomingTasks: Array<{ title: string; priority: 'high' | 'medium' | 'low'; due: string; filename: string }> = [];

    // Parse financial values helper
    const parseAmount = (val: any): number => {
      if (typeof val === 'number') return val;
      if (!val) return 0;
      const cleaned = String(val).replace(/[^0-9.]/g, '');
      const parsed = parseFloat(cleaned);
      return isNaN(parsed) ? 0 : parsed;
    };

    Object.values(details).forEach((d) => {
      const resultObj = d.result?.result;
      if (!resultObj) return;

      const category = d.workflow.content_type;
      const filename = d.workflow.filename;

      // 1. Finance Agent
      if (category === 'invoice') {
        const amt = parseAmount(resultObj.total || resultObj.amount);
        totalInvoiced += amt;

        const vendorName = resultObj.vendor || 'Unknown Vendor';
        vendors[vendorName] = (vendors[vendorName] || 0) + amt;
      }

      // 2. Support Agent
      if (category === 'support') {
        const sent = String(resultObj.sentiment).toLowerCase();
        if (sent.includes('pos')) sentiments.positive++;
        else if (sent.includes('neg')) sentiments.negative++;
        else sentiments.neutral++;
        sentiments.total++;
      }

      // 3. Scheduler Agent
      if (category === 'scheduler' && Array.isArray(resultObj.tasks)) {
        resultObj.tasks.forEach((t: any) => {
          if (t && typeof t === 'object' && t.title) {
            upcomingTasks.push({
              title: t.title,
              priority: t.priority || 'medium',
              due: t.due_date || 'Not specified',
              filename
            });
          }
        });
      }
    });

    const sortedVendors = Object.entries(vendors)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    return {
      totalInvoiced,
      vendors: sortedVendors,
      sentiments,
      upcomingTasks: upcomingTasks.slice(0, 6)
    };
  }, [details]);

  // ── SVG Donut Slices helper ──────────────────────────────────
  const donutData = useMemo(() => {
    const categories = ['invoice', 'support', 'analytics', 'scheduler'];
    const counts = categories.map((cat) => ({
      name: cat,
      count: workflows.filter((w) => w.content_type === cat).length
    }));

    const total = counts.reduce((acc, c) => acc + c.count, 0);
    if (total === 0) {
      return categories.map((cat, i) => ({
        name: cat,
        count: 0,
        percentage: 0,
        dashArray: '0 314.16',
        dashOffset: '0',
        color: ['#818cf8', '#a78bfa', '#2dd4bf', '#fbbf24'][i]
      }));
    }

    let accumulatedPercentage = 0;
    const colors = {
      invoice: 'var(--accent-500)',
      support: 'var(--violet-500)',
      analytics: '#2dd4bf',
      scheduler: '#fbbf24'
    };

    const circumference = 2 * Math.PI * 50; // radius = 50, C = 314.159

    return counts.map((item) => {
      const percentage = (item.count / total) * 100;
      const strokeLength = (item.count / total) * circumference;
      const spaceLength = circumference - strokeLength;
      const offset = (accumulatedPercentage / 100) * circumference;
      accumulatedPercentage += percentage;

      return {
        name: item.name,
        count: item.count,
        percentage: Math.round(percentage),
        dashArray: `${strokeLength.toFixed(2)} ${spaceLength.toFixed(2)}`,
        dashOffset: (-offset).toFixed(2),
        color: colors[item.name as keyof typeof colors] || '#9699c4'
      };
    });
  }, [workflows]);

  // ── Area Chart Points Generator ─────────────────────────────
  const areaChartPath = useMemo(() => {
    const completedItems = workflows
      .filter((w) => w.status === 'completed' && w.processing_time)
      .slice(0, 10)
      .reverse(); // show chronological left-to-right

    if (completedItems.length < 2) return { area: '', line: '', points: [] };

    const width = 500;
    const height = 160;
    const padding = 20;

    const maxTime = Math.max(...completedItems.map((w) => w.processing_time || 1), 3);
    const minTime = 0;
    const timeRange = maxTime - minTime;

    const points = completedItems.map((item, index) => {
      const x = padding + (index / (completedItems.length - 1)) * (width - padding * 2);
      const y = height - padding - (((item.processing_time || 0) - minTime) / timeRange) * (height - padding * 2);
      return { x, y, time: item.processing_time || 0, label: item.filename };
    });

    let linePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      linePath += ` L ${points[i].x} ${points[i].y}`;
    }

    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return { area: areaPath, line: linePath, points };
  }, [workflows]);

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
              System Analytics
            </h1>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
              Aggregated processing speeds, category segments, and AI metadata extractions
            </p>
          </div>
          {loadingDetails && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.7rem', color: 'var(--accent-400)' }}>
              <span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} />
              Compiling AI insights...
            </div>
          )}
        </header>

        {/* Analytics Body */}
        <main className="scrollbar-container" style={{ flex: 1, padding: '24px 28px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Row 1: KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            
            {/* KPI 1: Total Volume */}
            <div className="glass" style={{ borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: 44, height: 44, borderRadius: '12px', background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: 'white',
                boxShadow: '0 4px 12px rgba(99,102,241,0.2)'
              }}>
                📂
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                  {stats.total}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginTop: '3px' }}>
                  Total Requests
                </div>
              </div>
            </div>

            {/* KPI 2: Success Rate */}
            <div className="glass" style={{ borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ position: 'relative', width: 44, height: 44, flexShrink: 0 }}>
                <svg width="44" height="44" viewBox="0 0 44 44">
                  <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3.5" />
                  <circle cx="22" cy="22" r="18" fill="none" stroke="var(--status-completed)" strokeWidth="3.5"
                    strokeDasharray="113.1"
                    strokeDashoffset={113.1 - (113.1 * stats.successRate) / 100}
                    strokeLinecap="round"
                    style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                </svg>
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.68rem', fontWeight: 700, color: 'var(--status-completed)'
                }}>
                  {stats.successRate}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                  {stats.completed} / {stats.completed + stats.failed}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginTop: '3px' }}>
                  AI Processing Success
                </div>
              </div>
            </div>

            {/* KPI 3: Avg Speed */}
            <div className="glass" style={{ borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: 44, height: 44, borderRadius: '12px', background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: 'white',
                boxShadow: '0 4px 12px rgba(56,189,248,0.2)'
              }}>
                ⚡
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>
                  {stats.avgSpeed ? `${stats.avgSpeed.toFixed(2)}s` : '0.0s'}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginTop: '3px' }}>
                  Average Latency
                </div>
              </div>
            </div>

            {/* KPI 4: Financial Value */}
            <div className="glass" style={{ borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: 44, height: 44, borderRadius: '12px', background: 'linear-gradient(135deg, #10b981, #059669)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: 'white',
                boxShadow: '0 4px 12px rgba(16,185,129,0.2)'
              }}>
                💰
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34d399', lineHeight: 1.1 }}>
                  ${insights.totalInvoiced.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginTop: '3px' }}>
                  Total Invoiced Value
                </div>
              </div>
            </div>

          </div>

          {/* Row 2: Charts Panel */}
          <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '20px' }}>
            
            {/* Donut Chart: Category Mix */}
            <div className="glass" style={{ borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Category Segmentation</h3>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0 }}>Distribution of incoming documents</p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', gap: '20px', flex: 1 }}>
                {/* SVG Donut */}
                <div style={{ position: 'relative', width: 140, height: 140, flexShrink: 0 }}>
                  <svg width="140" height="140" viewBox="0 0 140 140">
                    <circle cx="70" cy="70" r="50" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="16" />
                    {donutData.map((slice) => (
                      <circle
                        key={slice.name}
                        cx="70"
                        cy="70"
                        r="50"
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={hoveredSlice === slice.name ? '20' : '16'}
                        strokeDasharray={slice.dashArray}
                        strokeDashoffset={slice.dashOffset}
                        strokeLinecap="butt"
                        style={{
                          transform: 'rotate(-90deg)',
                          transformOrigin: '70px 70px',
                          cursor: 'pointer',
                          transition: 'stroke-width 0.2s, stroke 0.2s',
                        }}
                        onMouseEnter={() => setHoveredSlice(slice.name)}
                        onMouseLeave={() => setHoveredSlice(null)}
                      />
                    ))}
                  </svg>
                  {/* Center Text */}
                  <div style={{
                    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    pointerEvents: 'none'
                  }}>
                    {hoveredSlice ? (
                      <>
                        <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                          {donutData.find(d => d.name === hoveredSlice)?.percentage}%
                        </span>
                        <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                          {hoveredSlice}
                        </span>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {stats.total}
                        </span>
                        <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                          Total Files
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Legend list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                  {donutData.map((slice) => (
                    <div
                      key={slice.name}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        fontSize: '0.75rem', opacity: hoveredSlice && hoveredSlice !== slice.name ? 0.4 : 1,
                        transition: 'opacity 0.2s', padding: '4px 6px', borderRadius: '6px',
                        background: hoveredSlice === slice.name ? 'rgba(255,255,255,0.03)' : 'transparent',
                      }}
                      onMouseEnter={() => setHoveredSlice(slice.name)}
                      onMouseLeave={() => setHoveredSlice(null)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: slice.color, display: 'inline-block' }} />
                        <span style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>{slice.name}</span>
                      </div>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{slice.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Performance Trend Area Chart */}
            <div className="glass" style={{ borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Latency History</h3>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0 }}>Processing time (seconds) for the last 10 completed jobs</p>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Avg: <strong style={{ color: 'var(--accent-400)' }}>{stats.avgSpeed ? `${stats.avgSpeed.toFixed(1)}s` : '—'}</strong>
                </div>
              </div>

              <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', minHeight: '160px', position: 'relative' }}>
                {areaChartPath.points.length >= 2 ? (
                  <svg width="100%" height="160" viewBox="0 0 500 160" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                    <defs>
                      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-500)" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="var(--accent-500)" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="pointGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fff" />
                        <stop offset="100%" stopColor="var(--accent-400)" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Gridlines */}
                    {[0.25, 0.5, 0.75, 1].map((ratio, i) => (
                      <line
                        key={i}
                        x1="20"
                        y1={20 + ratio * 120}
                        x2="480"
                        y2={20 + ratio * 120}
                        stroke="rgba(255,255,255,0.03)"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Area path */}
                    <path d={areaChartPath.area} fill="url(#areaGrad)" style={{ transition: 'all 0.5s ease' }} />

                    {/* Line path */}
                    <path d={areaChartPath.line} fill="none" stroke="var(--accent-500)" strokeWidth="2.5" style={{ transition: 'all 0.5s ease' }} />

                    {/* Point circles & tooltips */}
                    {areaChartPath.points.map((pt, i) => (
                      <g key={i} className="chart-group" style={{ cursor: 'pointer' }}>
                        {/* Hover glow */}
                        <circle cx={pt.x} cy={pt.y} r="8" fill="var(--accent-500)" fillOpacity="0"
                          style={{ transition: 'fill-opacity 0.15s' }}
                          className="hover-trigger"
                          onMouseEnter={(e) => { e.currentTarget.setAttribute('fill-opacity', '0.25') }}
                          onMouseLeave={(e) => { e.currentTarget.setAttribute('fill-opacity', '0') }}
                        />
                        {/* Center dot */}
                        <circle cx={pt.x} cy={pt.y} r="4" fill="url(#pointGlow)" stroke="var(--surface-0)" strokeWidth="1.5" />
                        
                        {/* Text tooltip (displayed on group hover) */}
                        <title>{`${pt.label}\n${pt.time.toFixed(2)}s`}</title>
                      </g>
                    ))}
                  </svg>
                ) : (
                  <div style={{
                    width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '12px', color: 'var(--text-muted)', fontSize: '0.8rem'
                  }}>
                    <span>📈</span>
                    <span style={{ marginTop: '8px' }}>Process at least 2 files to see latency trends.</span>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Row 3: Extracted Insights Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
            
            {/* Col 1: Top Vendors */}
            <div className="glass" style={{ borderRadius: '16px', padding: '20px', minHeight: '260px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '10px', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>💰 Top Invoiced Vendors</h3>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>Sum of dollars extracted from processed bills</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                {insights.vendors.length > 0 ? (
                  insights.vendors.map((vendor, i) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>
                          {vendor.name}
                        </span>
                        <span style={{ fontWeight: 700, color: '#34d399' }}>
                          ${vendor.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div style={{ height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          background: 'linear-gradient(90deg, #10b981, #34d399)',
                          width: `${(vendor.amount / (insights.totalInvoiced || 1)) * 100}%`,
                          borderRadius: '2px'
                        }} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    <span>📭</span>
                    <span style={{ marginTop: '6px' }}>No invoice data extracted.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Col 2: Support Sentiments */}
            <div className="glass" style={{ borderRadius: '16px', padding: '20px', minHeight: '260px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '10px', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>💬 Support Sentiments</h3>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>AI classified tickets sentiment index</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                {insights.sentiments.total > 0 ? (
                  <>
                    {/* Bar Chart stacked */}
                    <div style={{ height: '18px', background: 'rgba(255,255,255,0.03)', borderRadius: '9px', display: 'flex', overflow: 'hidden' }}>
                      <div style={{
                        background: 'var(--status-completed)',
                        width: `${(insights.sentiments.positive / insights.sentiments.total) * 100}%`,
                        height: '100%'
                      }} title={`Positive: ${insights.sentiments.positive}`} />
                      <div style={{
                        background: 'var(--status-pending)',
                        width: `${(insights.sentiments.neutral / insights.sentiments.total) * 100}%`,
                        height: '100%'
                      }} title={`Neutral: ${insights.sentiments.neutral}`} />
                      <div style={{
                        background: 'var(--status-failed)',
                        width: `${(insights.sentiments.negative / insights.sentiments.total) * 100}%`,
                        height: '100%'
                      }} title={`Negative: ${insights.sentiments.negative}`} />
                    </div>

                    {/* breakdown percentages */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, justifyContent: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--status-completed)', display: 'inline-block' }} />
                          <span style={{ color: 'var(--text-secondary)' }}>Positive Issues</span>
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--status-completed)' }}>
                          {insights.sentiments.positive} ({Math.round((insights.sentiments.positive / insights.sentiments.total) * 100)}%)
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--status-pending)', display: 'inline-block' }} />
                          <span style={{ color: 'var(--text-secondary)' }}>Neutral Issues</span>
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--status-pending)' }}>
                          {insights.sentiments.neutral} ({Math.round((insights.sentiments.neutral / insights.sentiments.total) * 100)}%)
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--status-failed)', display: 'inline-block' }} />
                          <span style={{ color: 'var(--text-secondary)' }}>Negative Issues</span>
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--status-failed)' }}>
                          {insights.sentiments.negative} ({Math.round((insights.sentiments.negative / insights.sentiments.total) * 100)}%)
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    <span>🗣️</span>
                    <span style={{ marginTop: '6px' }}>No support emails processed.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Col 3: Scheduler Tasks */}
            <div className="glass" style={{ borderRadius: '16px', padding: '20px', minHeight: '260px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '10px', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>📅 Planner Action Items</h3>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>Extracted upcoming schedule requirements</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflowY: 'auto' }} className="scrollbar-container">
                {insights.upcomingTasks.length > 0 ? (
                  insights.upcomingTasks.map((t, i) => {
                    const priorityColor =
                      t.priority === 'high' ? 'var(--status-failed)' :
                      t.priority === 'medium' ? 'var(--status-pending)' :
                      'var(--status-completed)';

                    return (
                      <div key={i} style={{
                        padding: '6px 8px', borderRadius: '6px', background: 'rgba(255,255,255,0.01)',
                        border: '1px solid rgba(255,255,255,0.03)', display: 'flex', gap: '8px', alignItems: 'center'
                      }}>
                        <span style={{
                          fontSize: '0.55rem', padding: '2px 4px', borderRadius: '4px', border: `1px solid ${priorityColor}`,
                          color: priorityColor, textTransform: 'uppercase', fontWeight: 700, flexShrink: 0
                        }}>
                          {t.priority}
                        </span>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {t.title}
                          </div>
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', marginTop: '1px' }}>
                            <span>Due: {t.due}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    <span>🗓️</span>
                    <span style={{ marginTop: '6px' }}>No planner events extracted.</span>
                  </div>
                )}
              </div>
            </div>

          </div>

        </main>
      </div>
    </div>
  );
}
