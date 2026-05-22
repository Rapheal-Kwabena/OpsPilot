import { useState } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { useNavigate, useLocation } from 'react-router-dom';

const navItems = [
  { path: '/dashboard', icon: '⬡', label: 'Dashboard' },
  { path: '/workflows', icon: '⟳', label: 'Workflows' },
  { path: '/analytics', icon: '◈', label: 'Analytics' },
  { path: '/settings',  icon: '⚙', label: 'Settings' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const user = useWorkflowStore((s) => s.user);
  const logout = useWorkflowStore((s) => s.logout);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    logout();
    navigate('/login');
  };

  const initials = user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : 'OP';

  return (
    <aside
      style={{
        width: collapsed ? '68px' : '220px',
        minHeight: '100vh',
        background: 'rgba(12, 15, 40, 0.95)',
        borderRight: '1px solid rgba(99,102,241,0.1)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1)',
        overflow: 'hidden',
        flexShrink: 0,
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        position: 'relative',
        zIndex: 40,
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: collapsed ? '20px 16px' : '20px 20px',
          borderBottom: '1px solid rgba(99,102,241,0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          minHeight: '72px',
        }}
      >
        {/* Logo icon */}
        <div
          className="animate-pulse-glow"
          style={{
            width: 36, height: 36, borderRadius: '10px', flexShrink: 0,
            background: 'linear-gradient(135deg, #4f46e5 0%, #8b5cf6 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.1rem', fontWeight: 800, color: 'white',
            boxShadow: '0 4px 16px rgba(99,102,241,0.4)',
          }}
          aria-label="OpsPilot logo"
        >
          ⚡
        </div>

        {!collapsed && (
          <div className="animate-fade-in" style={{ overflow: 'hidden' }}>
            <div className="gradient-text" style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
              OpsPilot
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginTop: '1px' }}>
              AI Automation
            </div>
          </div>
        )}
      </div>

      {/* Toggle button */}
      <button
        id="sidebar-toggle"
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        style={{
          position: 'absolute', top: '22px', right: '-12px',
          width: 24, height: 24,
          background: 'var(--surface-3)',
          border: '1px solid rgba(99,102,241,0.25)',
          borderRadius: '50%',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.6rem', color: 'var(--accent-400)',
          transition: 'all 0.2s',
          zIndex: 10,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-600)'; e.currentTarget.style.color = 'white'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface-3)'; e.currentTarget.style.color = 'var(--accent-400)'; }}
      >
        {collapsed ? '›' : '‹'}
      </button>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              id={`nav-${item.label.toLowerCase()}`}
              onClick={() => navigate(item.path)}
              title={collapsed ? item.label : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: collapsed ? '11px 16px' : '11px 14px',
                borderRadius: '10px',
                border: isActive ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: isActive ? 'var(--accent-400)' : 'var(--text-secondary)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                width: '100%',
                textAlign: 'left',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(99,102,241,0.08)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }
              }}
              onMouseLeave={e => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
            >
              {/* Active indicator */}
              {isActive && (
                <div style={{
                  position: 'absolute', left: 0,
                  width: 3, height: 28, borderRadius: '0 3px 3px 0',
                  background: 'var(--accent-500)',
                }} />
              )}
              <span style={{ fontSize: '1rem', flexShrink: 0, marginLeft: isActive ? '8px' : '0' }}>{item.icon}</span>
              {!collapsed && (
                <span style={{ fontSize: '0.875rem', fontWeight: isActive ? 600 : 400 }}>{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Profile */}
      <div style={{
        padding: collapsed ? '14px 10px' : '14px',
        borderTop: '1px solid rgba(99,102,241,0.1)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '8px',
          borderRadius: '10px',
          background: 'rgba(255,255,255,0.03)',
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, #6366f1, #a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.7rem', fontWeight: 700, color: 'white',
          }}>
            {initials}
          </div>
          {!collapsed && (
            <div className="animate-fade-in" style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email || 'User'}
              </div>
              <button
                id="sidebar-logout"
                onClick={handleLogout}
                style={{
                  background: 'none', border: 'none', color: 'var(--status-failed)',
                  cursor: 'pointer', fontSize: '0.7rem', padding: 0, marginTop: '2px',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '0.7')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
