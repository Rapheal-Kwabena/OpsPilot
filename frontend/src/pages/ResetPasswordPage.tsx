import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import { useWorkflowStore } from '../store/workflowStore';

/**
 * ResetPasswordPage
 *
 * Supabase's password-reset email redirects here with a URL hash like:
 *   /reset-password#access_token=xxx&refresh_token=xxx&type=recovery
 *
 * This page:
 *  1. Parses those tokens from the URL hash
 *  2. Shows a new-password form
 *  3. Calls PUT /api/auth/reset-password with the tokens + new password
 *  4. Redirects to /login on success
 */
export default function ResetPasswordPage() {
  const [accessToken,  setAccessToken]  = useState('');
  const [refreshToken, setRefreshToken] = useState('');
  const [tokenType,    setTokenType]    = useState('');
  const [password,     setPassword]     = useState('');
  const [confirm,      setConfirm]      = useState('');
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [done,         setDone]         = useState(false);

  const navigate = useNavigate();
  const addToast = useWorkflowStore((s) => s.addToast);

  // Parse tokens from URL hash on mount
  useEffect(() => {
    const hash   = window.location.hash.replace('#', '');
    const params = new URLSearchParams(hash);
    const at  = params.get('access_token')  ?? '';
    const rt  = params.get('refresh_token') ?? '';
    const typ = params.get('type')          ?? '';
    setAccessToken(at);
    setRefreshToken(rt);
    setTokenType(typ);
  }, []);

  const isValidLink = accessToken && tokenType === 'recovery';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return; }

    setLoading(true);
    try {
      await authService.resetPassword(accessToken, refreshToken, password);
      setDone(true);
      addToast('success', 'Password updated! Please sign in with your new password.');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Password reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--surface-0)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
    }}>
      {/* Background orbs */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden',
      }}>
        {[{ size:500, x:'10%',  y:'10%',  c:'rgba(99,102,241,0.08)' },
          { size:350, x:'60%',  y:'60%',  c:'rgba(139,92,246,0.06)' }
        ].map((o, i) => (
          <div key={i} style={{
            position:'absolute', width:o.size, height:o.size, left:o.x, top:o.y,
            borderRadius:'50%', background:`radial-gradient(circle,${o.c} 0%,transparent 70%)`,
            animation:`orb ${20+i*5}s ease-in-out infinite`,
          }}/>
        ))}
      </div>

      <div className="glass animate-slide-up" style={{
        width: '100%', maxWidth: '440px',
        borderRadius: '20px', padding: '40px',
        position: 'relative', zIndex: 1,
      }}>
        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', gap:'12px', marginBottom:'32px' }}>
          <div className="animate-pulse-glow" style={{
            width:40, height:40, borderRadius:'11px',
            background:'linear-gradient(135deg,#4f46e5,#8b5cf6)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:'1.1rem', boxShadow:'0 6px 20px rgba(99,102,241,0.4)',
          }}>⚡</div>
          <div className="gradient-text" style={{ fontWeight:800, fontSize:'1.1rem', letterSpacing:'-0.02em' }}>OpsPilot</div>
        </div>

        {/* ── Success ───────────────────────────────────────── */}
        {done ? (
          <div className="animate-slide-up" style={{ textAlign:'center', padding:'20px 0' }}>
            <div style={{
              width:64, height:64, borderRadius:'50%', margin:'0 auto 20px',
              background:'rgba(52,211,153,0.15)', border:'2px solid rgba(52,211,153,0.4)',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'1.8rem',
            }}>✓</div>
            <h2 style={{ fontSize:'1.4rem', fontWeight:800, color:'var(--text-primary)', marginBottom:'8px' }}>
              Password updated!
            </h2>
            <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', lineHeight:1.6 }}>
              Redirecting you to the sign-in page…
            </p>
            <div style={{ marginTop:'16px' }}>
              <span className="spinner" style={{ borderTopColor:'var(--accent-500)', borderColor:'rgba(99,102,241,0.2)' }}/>
            </div>
          </div>

        ) : !isValidLink ? (
          /* ── Invalid / expired link ───────────────────────── */
          <div className="animate-slide-up" style={{ textAlign:'center', padding:'20px 0' }}>
            <div style={{ fontSize:'3rem', marginBottom:'16px' }}>🔗</div>
            <h2 style={{ fontSize:'1.3rem', fontWeight:700, color:'var(--text-primary)', marginBottom:'8px' }}>
              Invalid or expired link
            </h2>
            <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', lineHeight:1.6, marginBottom:'24px' }}>
              This password reset link is invalid or has already been used. Please request a new one.
            </p>
            <button
              id="back-to-login"
              onClick={() => navigate('/login')}
              className="btn-accent"
              style={{ width:'100%', padding:'12px', borderRadius:'10px', fontSize:'0.9rem' }}
            >
              ← Back to Sign In
            </button>
          </div>

        ) : (
          /* ── Reset form ──────────────────────────────────── */
          <>
            <div style={{ marginBottom:'28px' }}>
              <h2 style={{ fontSize:'1.6rem', fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em', marginBottom:'6px' }}>
                Set new password
              </h2>
              <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem' }}>
                Choose a strong password for your OpsPilot account.
              </p>
            </div>

            {error && (
              <div className="animate-slide-up" style={{
                padding:'12px 16px', borderRadius:'10px', marginBottom:'20px',
                background:'rgba(248,113,113,0.08)', border:'1px solid rgba(248,113,113,0.25)',
                color:'#fca5a5', fontSize:'0.875rem',
                display:'flex', alignItems:'center', gap:'8px',
              }}>
                <span>⚠</span> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
              <div>
                <label htmlFor="new-password" style={{
                  display:'block', fontSize:'0.8rem', fontWeight:600,
                  color:'var(--text-secondary)', marginBottom:'8px',
                  letterSpacing:'0.04em', textTransform:'uppercase',
                }}>
                  New password
                </label>
                <PasswordInput
                  id="new-password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Min. 6 characters"
                  required
                  autoComplete="new-password"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="confirm-password" style={{
                  display:'block', fontSize:'0.8rem', fontWeight:600,
                  color:'var(--text-secondary)', marginBottom:'8px',
                  letterSpacing:'0.04em', textTransform:'uppercase',
                }}>
                  Confirm password
                </label>
                <PasswordInput
                  id="confirm-password"
                  value={confirm}
                  onChange={setConfirm}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />
              </div>

              {/* Password strength hint */}
              {password && (
                <div style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                  {[1,2,3,4].map(i => {
                    const strength = password.length >= 12 ? 4 : password.length >= 10 ? 3 : password.length >= 8 ? 2 : password.length >= 6 ? 1 : 0;
                    const filled   = i <= strength;
                    const color    = strength >= 4 ? '#34d399' : strength >= 3 ? '#fbbf24' : strength >= 2 ? '#fb923c' : '#f87171';
                    return (
                      <div key={i} style={{
                        flex:1, height:3, borderRadius:99,
                        background: filled ? color : 'var(--surface-4)',
                        transition:'all 0.2s',
                      }}/>
                    );
                  })}
                  <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', whiteSpace:'nowrap' }}>
                    {password.length >= 12 ? 'Strong' : password.length >= 8 ? 'Good' : password.length >= 6 ? 'Fair' : 'Weak'}
                  </span>
                </div>
              )}

              <button
                id="reset-submit"
                type="submit"
                disabled={loading}
                className="btn-accent"
                style={{
                  width:'100%', padding:'13px', borderRadius:'10px',
                  fontSize:'0.95rem', marginTop:'4px',
                  display:'flex', alignItems:'center', justifyContent:'center', gap:'8px',
                }}
              >
                {loading
                  ? <><span className="spinner" style={{ width:16, height:16 }}/> Updating…</>
                  : '🔒 Update Password'
                }
              </button>

              <button
                type="button"
                onClick={() => navigate('/login')}
                style={{
                  background:'none', border:'none', color:'var(--text-muted)',
                  cursor:'pointer', fontSize:'0.82rem', textAlign:'center',
                }}
              >
                ← Back to Sign In
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '20px', height: '20px' }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
  </svg>
);

const EyeSlashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '20px', height: '20px' }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
  </svg>
);

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  autoComplete: string;
  required?: boolean;
  autoFocus?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field"
        style={{ paddingRight: '44px' }}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        style={{
          position: 'absolute',
          right: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
          opacity: 0.6,
          transition: 'opacity 0.2s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.6')}
      >
        {show ? <EyeSlashIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}
