import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import { isSignupPending } from '../types';
import { useWorkflowStore } from '../store/workflowStore';

type View = 'login' | 'signup' | 'forgot' | 'verify-pending' | 'reset-sent';

export default function LoginPage() {
  const [view,     setView]     = useState<View>('login');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const navigate = useNavigate();
  const setUser  = useWorkflowStore((s) => s.setUser);
  const addToast = useWorkflowStore((s) => s.addToast);

  const reset = (nextView: View) => {
    setError(''); setPassword(''); setConfirm(''); setOtpToken('');
    setView(nextView);
  };

  // ── Submit handlers ────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await authService.login(email, password);
      localStorage.setItem('token', res.access_token);
      setUser(res.user);
      addToast('success', `Welcome back, ${res.user.email.split('@')[0]}!`);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Sign in failed. Check your credentials.');
    } finally { setLoading(false); }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); 
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const res = await authService.signup(email, password);
      if (isSignupPending(res)) {
        setView('verify-pending');
      } else {
        localStorage.setItem('token', res.access_token);
        setUser(res.user);
        addToast('success', 'Account created! Welcome to OpsPilot.');
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Sign up failed. Please try again.');
    } finally { setLoading(false); }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); 
    if (otpToken.length !== 6) { setError('Verification code must be 6 digits.'); return; }
    setLoading(true);
    try {
      const res = await authService.verifyOtp(email, otpToken, 'signup');
      localStorage.setItem('token', res.access_token);
      setUser(res.user);
      addToast('success', 'Email confirmed! Welcome to OpsPilot.');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Verification failed. Code may be invalid or expired.');
    } finally { setLoading(false); }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await authService.forgotPassword(email);
      setView('reset-sent');
    } catch {
      setView('reset-sent'); // Always succeed to prevent user enumeration
    } finally { setLoading(false); }
  };

  const handleResetPasswordOtp = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (otpToken.length !== 6) { setError('Recovery code must be 6 digits.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      await authService.resetPasswordOtp(email, otpToken, password);
      addToast('success', 'Password updated! You can now sign in.');
      reset('login');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Password reset failed. Code may be invalid or expired.');
    } finally { setLoading(false); }
  };

  // ── Shared feature list ────────────────────────────────────
  const features = [
    { icon: '⚡', title: 'Instant Processing',    desc: 'AI-powered analysis in seconds' },
    { icon: '🤖', title: '4 Specialized Agents',  desc: 'Finance, Support, Analytics & Scheduler' },
    { icon: '🔒', title: 'Secure & Verified',     desc: 'Email-verified accounts, zero data sharing' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr', background: 'var(--surface-0)' }}>

      {/* ── Left: Branding ─────────────────────────────────── */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '60px 56px',
        background: 'linear-gradient(145deg, #05071a 0%, #0c0f28 40%, #0f1235 100%)',
        borderRight: '1px solid rgba(99,102,241,0.1)',
      }}>
        {/* Orbs */}
        {[{ s:400, x:'-10%', y:'-10%', c:'rgba(99,102,241,0.15)', d:'18s' },
          { s:300, x:'50%',  y:'55%',  c:'rgba(139,92,246,0.12)',  d:'24s' },
          { s:200, x:'70%',  y:'10%',  c:'rgba(56,189,248,0.08)',  d:'20s' }
        ].map((o, i) => (
          <div key={i} style={{
            position:'absolute', width:o.s, height:o.s, left:o.x, top:o.y,
            borderRadius:'50%', background:`radial-gradient(circle,${o.c} 0%,transparent 70%)`,
            animation:`orb ${o.d} ease-in-out infinite`, animationDelay:`${i*-6}s`, pointerEvents:'none',
          }}/>
        ))}
        <div style={{
          position:'absolute', inset:0, pointerEvents:'none',
          backgroundImage:`linear-gradient(rgba(99,102,241,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.04) 1px,transparent 1px)`,
          backgroundSize:'48px 48px',
        }}/>

        {/* Content */}
        <div style={{ position:'relative', zIndex:1 }}>
          <div className="animate-slide-up" style={{ display:'flex', alignItems:'center', gap:'14px', marginBottom:'48px' }}>
            <div className="animate-pulse-glow" style={{
              width:52, height:52, borderRadius:'14px',
              background:'linear-gradient(135deg,#4f46e5 0%,#8b5cf6 100%)',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'1.5rem', boxShadow:'0 8px 32px rgba(99,102,241,0.5)',
            }}>⚡</div>
            <div>
              <div className="gradient-text" style={{ fontSize:'1.6rem', fontWeight:800, letterSpacing:'-0.03em' }}>OpsPilot</div>
              <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', letterSpacing:'0.05em' }}>AI WORKFLOW AUTOMATION</div>
            </div>
          </div>

          <div className="animate-slide-up" style={{ animationDelay:'0.1s' }}>
            <h1 style={{ fontSize:'2.5rem', fontWeight:800, lineHeight:1.15, letterSpacing:'-0.03em', color:'var(--text-primary)', marginBottom:'16px' }}>
              Automate your ops <br/><span className="gradient-text">with AI precision</span>
            </h1>
            <p style={{ color:'var(--text-secondary)', fontSize:'1rem', lineHeight:1.7, maxWidth:'380px' }}>
              Upload documents, paste text, and let specialized AI agents extract insights, process invoices, and schedule tasks — automatically.
            </p>
          </div>

          <div style={{ marginTop:'48px', display:'flex', flexDirection:'column', gap:'16px' }}>
            {features.map((f, i) => (
              <div key={i} className="animate-slide-up" style={{
                animationDelay:`${0.2 + i*0.1}s`,
                display:'flex', alignItems:'center', gap:'14px',
                padding:'14px 18px', borderRadius:'12px',
                background:'rgba(99,102,241,0.06)', border:'1px solid rgba(99,102,241,0.12)',
              }}>
                <div style={{
                  width:38, height:38, borderRadius:'10px', flexShrink:0,
                  background:'rgba(99,102,241,0.15)',
                  display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.1rem',
                }}>{f.icon}</div>
                <div>
                  <div style={{ fontWeight:600, fontSize:'0.875rem', color:'var(--text-primary)' }}>{f.title}</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', marginTop:'2px' }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Auth Panel ───────────────────────────────── */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'48px 40px', background:'var(--surface-1)' }}>
        <div className="animate-slide-right" style={{ width:'100%', maxWidth:'420px' }}>

          {/* ── Email Verification Pending ─────────────────── */}
          {view === 'verify-pending' && (
            <>
              <div style={{ marginBottom:'28px', textAlign:'center' }}>
                <div className="animate-float" style={{
                  width:64, height:64, borderRadius:'18px', margin:'0 auto 24px',
                  background:'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.15))',
                  border:'1px solid rgba(99,102,241,0.25)',
                  display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.75rem',
                  boxShadow:'0 8px 24px rgba(99,102,241,0.2)',
                }}>📧</div>
                <h2 style={{ fontSize:'1.6rem', fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em', marginBottom:'6px' }}>
                  Verify your email
                </h2>
                <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', lineHeight:1.5 }}>
                  We sent a 6-digit confirmation code to <strong style={{ color:'var(--accent-400)' }}>{email}</strong>.
                </p>
              </div>

              {error && <ErrorBanner message={error} />}

              <form onSubmit={handleVerifyOtp} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
                <div>
                  <label htmlFor="verify-token" style={labelStyle}>Verification Code</label>
                  <input
                    id="verify-token"
                    type="text"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otpToken}
                    onChange={e => setOtpToken(e.target.value.replace(/\D/g, ''))}
                    className="input-field"
                    placeholder="123456"
                    style={{
                      letterSpacing: '8px',
                      textAlign: 'center',
                      fontSize: '1.4rem',
                      fontFamily: 'monospace',
                      fontWeight: 'bold',
                    }}
                    required
                    autoComplete="one-time-code"
                  />
                  <p style={{ fontSize:'0.75rem', color:'var(--text-muted)', marginTop:'6px', textAlign:'center' }}>
                    Enter the 6-digit code from the email.
                  </p>
                </div>

                <SubmitButton loading={loading} label="Verify & Sign In" loadingLabel="Verifying…"/>

                <button
                  type="button"
                  onClick={() => reset('signup')}
                  style={{
                    background:'none', border:'none', color:'var(--text-muted)',
                    cursor:'pointer', fontSize:'0.82rem', textAlign:'center', marginTop:'4px'
                  }}
                >
                  ← Back to Sign Up
                </button>
              </form>
            </>
          )}

          {/* ── Reset Password with OTP Code ─────────────────── */}
          {view === 'reset-sent' && (
            <>
              <div style={{ marginBottom:'28px', textAlign:'center' }}>
                <div className="animate-float" style={{
                  width:64, height:64, borderRadius:'18px', margin:'0 auto 24px',
                  background:'linear-gradient(135deg,rgba(139,92,246,0.15),rgba(236,72,153,0.15))',
                  border:'1px solid rgba(139,92,246,0.25)',
                  display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.75rem',
                  boxShadow:'0 8px 24px rgba(139,92,246,0.2)',
                }}>🔑</div>
                <h2 style={{ fontSize:'1.6rem', fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em', marginBottom:'6px' }}>
                  Reset your password
                </h2>
                <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', lineHeight:1.5 }}>
                  Enter the 6-digit recovery code sent to <strong style={{ color:'var(--violet-400)' }}>{email}</strong> and choose a new password.
                </p>
              </div>

              {error && <ErrorBanner message={error} />}

              <form onSubmit={handleResetPasswordOtp} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
                <div>
                  <label htmlFor="reset-token" style={labelStyle}>Recovery Code</label>
                  <input
                    id="reset-token"
                    type="text"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otpToken}
                    onChange={e => setOtpToken(e.target.value.replace(/\D/g, ''))}
                    className="input-field"
                    placeholder="123456"
                    style={{
                      letterSpacing: '8px',
                      textAlign: 'center',
                      fontSize: '1.4rem',
                      fontFamily: 'monospace',
                      fontWeight: 'bold',
                    }}
                    required
                    autoComplete="one-time-code"
                  />
                </div>

                <div>
                  <label htmlFor="reset-password" style={labelStyle}>New Password</label>
                  <PasswordInput id="reset-password" value={password} onChange={setPassword} placeholder="Min. 6 characters" required autoComplete="new-password"/>
                </div>

                <div>
                  <label htmlFor="reset-confirm" style={labelStyle}>Confirm Password</label>
                  <PasswordInput id="reset-confirm" value={confirm} onChange={setConfirm} placeholder="••••••••" required autoComplete="new-password"/>
                </div>

                <SubmitButton loading={loading} label="Set New Password" loadingLabel="Resetting…"/>

                <button
                  type="button"
                  onClick={() => reset('forgot')}
                  style={{
                    background:'none', border:'none', color:'var(--text-muted)',
                    cursor:'pointer', fontSize:'0.82rem', textAlign:'center', marginTop:'4px'
                  }}
                >
                  ← Request new code
                </button>
              </form>
            </>
          )}

          {/* ── Forgot Password ────────────────────────────── */}
          {view === 'forgot' && (
            <>
              <div style={{ marginBottom:'28px' }}>
                <button onClick={() => reset('login')} style={{ background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:'0.8rem', marginBottom:'16px', display:'flex', alignItems:'center', gap:'6px' }}>
                  ← Back to Sign In
                </button>
                <h2 style={{ fontSize:'1.75rem', fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em' }}>Reset password</h2>
                <p style={{ color:'var(--text-secondary)', marginTop:'6px', fontSize:'0.9rem' }}>
                  Enter your email and we'll send a reset link.
                </p>
              </div>

              {error && <ErrorBanner message={error} />}

              <form onSubmit={handleForgot} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
                <div>
                  <label htmlFor="forgot-email" style={labelStyle}>Email address</label>
                  <input id="forgot-email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="you@company.com" required autoComplete="email"/>
                </div>
                <SubmitButton loading={loading} label="Send Reset Link" loadingLabel="Sending…"/>
              </form>
            </>
          )}

          {/* ── Login ──────────────────────────────────────── */}
          {view === 'login' && (
            <>
              <AuthHeader title="Welcome back" subtitle="Sign in to your OpsPilot workspace" />
              {error && <ErrorBanner message={error} />}

              <form onSubmit={handleLogin} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
                <div>
                  <label htmlFor="login-email" style={labelStyle}>Email address</label>
                  <input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="you@company.com" required autoComplete="email"/>
                </div>
                <div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
                    <label htmlFor="login-password" style={labelStyle}>Password</label>
                    <button type="button" onClick={() => reset('forgot')} style={{ background:'none', border:'none', color:'var(--accent-400)', fontSize:'0.78rem', cursor:'pointer', fontWeight:500 }}>
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput id="login-password" value={password} onChange={setPassword} placeholder="••••••••" required autoComplete="current-password"/>
                </div>
                <SubmitButton loading={loading} label="→ Sign In" loadingLabel="Signing in…"/>
              </form>

              <ToggleAuth label="Don't have an account?" linkText="Create one" onClick={() => reset('signup')} />
              <DemoHint />
            </>
          )}

          {/* ── Signup ─────────────────────────────────────── */}
          {view === 'signup' && (
            <>
              <AuthHeader title="Create account" subtitle="Start automating your workflows today" />
              {error && <ErrorBanner message={error} />}

              <form onSubmit={handleSignup} style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
                <div>
                  <label htmlFor="signup-email" style={labelStyle}>Email address</label>
                  <input id="signup-email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="you@company.com" required autoComplete="email"/>
                </div>
                <div>
                  <label htmlFor="signup-password" style={labelStyle}>Password</label>
                  <PasswordInput id="signup-password" value={password} onChange={setPassword} placeholder="Min. 6 characters" required autoComplete="new-password"/>
                </div>
                <div>
                  <label htmlFor="signup-confirm" style={labelStyle}>Confirm password</label>
                  <PasswordInput id="signup-confirm" value={confirm} onChange={setConfirm} placeholder="••••••••" required autoComplete="new-password"/>
                </div>

                {/* Email verification notice */}
                <div style={{
                  padding:'12px 14px', borderRadius:'10px',
                  background:'rgba(99,102,241,0.06)', border:'1px solid rgba(99,102,241,0.2)',
                  display:'flex', alignItems:'flex-start', gap:'10px',
                }}>
                  <span style={{ fontSize:'1rem', flexShrink:0, marginTop:'1px' }}>📧</span>
                  <p style={{ fontSize:'0.78rem', color:'var(--text-secondary)', lineHeight:1.5, margin:0 }}>
                    After signing up, we'll send a <strong style={{ color:'var(--accent-400)' }}>verification email</strong> to your inbox. You must confirm it before you can sign in.
                  </p>
                </div>

                <SubmitButton loading={loading} label="🚀 Create Account" loadingLabel="Creating…"/>
              </form>

              <ToggleAuth label="Already have an account?" linkText="Sign in" onClick={() => reset('login')} />
            </>
          )}

        </div>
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

const labelStyle: React.CSSProperties = {
  display:'block', fontSize:'0.8rem', fontWeight:600,
  color:'var(--text-secondary)', marginBottom:'8px',
  letterSpacing:'0.04em', textTransform:'uppercase',
};

function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div style={{ marginBottom:'28px' }}>
      <h2 style={{ fontSize:'1.75rem', fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em' }}>{title}</h2>
      <p style={{ color:'var(--text-secondary)', marginTop:'6px', fontSize:'0.9rem' }}>{subtitle}</p>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="animate-slide-up" style={{
      padding:'12px 16px', borderRadius:'10px',
      background:'rgba(248,113,113,0.08)', border:'1px solid rgba(248,113,113,0.25)',
      color:'#fca5a5', fontSize:'0.875rem', marginBottom:'20px',
      display:'flex', alignItems:'center', gap:'8px',
    }}>
      <span>⚠</span> {message}
    </div>
  );
}

function SubmitButton({ loading, label, loadingLabel }: { loading: boolean; label: string; loadingLabel: string }) {
  return (
    <button id="auth-submit" type="submit" disabled={loading} className="btn-accent" style={{
      width:'100%', padding:'13px', borderRadius:'10px', fontSize:'0.95rem',
      display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', marginTop:'4px',
    }}>
      {loading ? <><span className="spinner" style={{ width:16, height:16 }}/> {loadingLabel}</> : label}
    </button>
  );
}

function ToggleAuth({ label, linkText, onClick }: { label: string; linkText: string; onClick: () => void }) {
  return (
    <div style={{ marginTop:'20px', textAlign:'center' }}>
      <span style={{ color:'var(--text-muted)', fontSize:'0.875rem' }}>{label} </span>
      <button id="auth-toggle" onClick={onClick} style={{
        background:'none', border:'none', cursor:'pointer',
        color:'var(--accent-400)', fontSize:'0.875rem', fontWeight:600,
      }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--violet-400)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--accent-400)')}
      >
        {linkText}
      </button>
    </div>
  );
}

function DemoHint() {
  return (
    <div style={{
      marginTop:'28px', padding:'12px 16px', borderRadius:'10px',
      background:'rgba(99,102,241,0.06)', border:'1px solid rgba(99,102,241,0.15)',
      fontSize:'0.775rem', color:'var(--text-muted)', textAlign:'center',
    }}>
      <span style={{ color:'var(--accent-400)' }}>ℹ</span> New here? Sign up — a verification email will be sent to activate your account.
    </div>
  );
}

function EmailInfoPanel({ icon, title, subtitle, body, badge, action }: {
  icon: string; title: string; subtitle: string; body: string;
  badge: { text: string; color: string };
  action: { label: string; onClick: () => void };
}) {
  return (
    <div className="animate-slide-up" style={{ textAlign:'center' }}>
      {/* Icon */}
      <div className="animate-float" style={{
        width:72, height:72, borderRadius:'20px', margin:'0 auto 24px',
        background:'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.2))',
        border:'1px solid rgba(99,102,241,0.3)',
        display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2rem',
        boxShadow:'0 8px 32px rgba(99,102,241,0.25)',
      }}>{icon}</div>

      <h2 style={{ fontSize:'1.5rem', fontWeight:800, color:'var(--text-primary)', letterSpacing:'-0.02em', marginBottom:'8px' }}>{title}</h2>
      <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', marginBottom:'20px' }}>{subtitle}</p>

      {/* Email mock */}
      <div style={{
        padding:'16px 18px', borderRadius:'12px', marginBottom:'16px',
        background:'rgba(99,102,241,0.07)', border:'1px solid rgba(99,102,241,0.2)',
        textAlign:'left',
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'8px' }}>
          <span style={{
            padding:'2px 10px', borderRadius:'99px', fontSize:'0.7rem', fontWeight:600,
            background:'rgba(99,102,241,0.15)', color:badge.color, border:`1px solid ${badge.color}33`,
          }}>{badge.text}</span>
        </div>
        <p style={{ fontSize:'0.82rem', color:'var(--text-secondary)', lineHeight:1.6, margin:0 }}>{body}</p>
      </div>

      {/* Supabase email note */}
      <div style={{
        padding:'10px 14px', borderRadius:'10px', marginBottom:'28px',
        background:'rgba(52,211,153,0.05)', border:'1px solid rgba(52,211,153,0.15)',
        fontSize:'0.75rem', color:'var(--text-muted)', display:'flex', alignItems:'center', gap:'8px',
      }}>
        <span>✓</span>
        <span>The email is sent from your Supabase project's configured mail address. Check your spam folder if needed.</span>
      </div>

      <button id="email-info-back" onClick={action.onClick} className="btn-accent" style={{
        width:'100%', padding:'12px', borderRadius:'10px', fontSize:'0.9rem',
      }}>
        {action.label}
      </button>
    </div>
  );
}
