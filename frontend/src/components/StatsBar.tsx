import { useMemo, useEffect, useState } from 'react';
import type { Workflow } from '../types';

interface StatsBarProps {
  workflows: Workflow[];
}

interface StatCard {
  id: string;
  label: string;
  value: number;
  icon: string;
  gradient: string;
  glow: string;
}

function AnimatedNumber({ target }: { target: number }) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (target === 0) { setDisplayed(0); return; }
    const duration = 600;
    const steps = 20;
    const increment = target / steps;
    let current = 0;
    const interval = setInterval(() => {
      current = Math.min(current + increment, target);
      setDisplayed(Math.round(current));
      if (current >= target) clearInterval(interval);
    }, duration / steps);
    return () => clearInterval(interval);
  }, [target]);

  return <span className="animate-fade-in">{displayed}</span>;
}

export default function StatsBar({ workflows }: StatsBarProps) {
  const stats = useMemo(() => {
    const total      = workflows.length;
    const completed  = workflows.filter((w) => w.status === 'completed').length;
    const processing = workflows.filter((w) => w.status === 'processing' || w.status === 'pending').length;
    const failed     = workflows.filter((w) => w.status === 'failed').length;

    return { total, completed, processing, failed };
  }, [workflows]);

  const cards: StatCard[] = [
    {
      id: 'stat-total',
      label: 'Total Workflows',
      value: stats.total,
      icon: '◈',
      gradient: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
      glow: 'rgba(99,102,241,0.3)',
    },
    {
      id: 'stat-completed',
      label: 'Completed',
      value: stats.completed,
      icon: '✓',
      gradient: 'linear-gradient(135deg, #059669 0%, #34d399 100%)',
      glow: 'rgba(52,211,153,0.3)',
    },
    {
      id: 'stat-processing',
      label: 'In Progress',
      value: stats.processing,
      icon: '⟳',
      gradient: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
      glow: 'rgba(56,189,248,0.3)',
    },
    {
      id: 'stat-failed',
      label: 'Failed',
      value: stats.failed,
      icon: '⚠',
      gradient: 'linear-gradient(135deg, #be123c 0%, #f87171 100%)',
      glow: 'rgba(248,113,113,0.3)',
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '14px',
        marginBottom: '24px',
      }}
    >
      {cards.map((card, i) => (
        <div
          key={card.id}
          id={card.id}
          className="glass"
          style={{
            borderRadius: '14px',
            padding: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            animation: `slideUp 0.4s ease ${i * 0.07}s both`,
            transition: 'transform 0.2s, box-shadow 0.2s',
            cursor: 'default',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)';
            (e.currentTarget as HTMLDivElement).style.boxShadow = `0 8px 40px ${card.glow}`;
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
            (e.currentTarget as HTMLDivElement).style.boxShadow = '';
          }}
        >
          {/* Icon */}
          <div
            style={{
              width: 42, height: 42, borderRadius: '11px', flexShrink: 0,
              background: card.gradient,
              boxShadow: `0 4px 16px ${card.glow}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.1rem', color: 'white',
            }}
          >
            {card.icon}
          </div>

          {/* Text */}
          <div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>
              <AnimatedNumber target={card.value} />
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '3px', fontWeight: 500, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              {card.label}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
