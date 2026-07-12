'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { logAction } from '@/lib/MockData';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    // Quick Login Credentials Bypass for All Roles
    let bypassSession = null;
    const lowerEmail = email.toLowerCase();

    if ((lowerEmail === 'admin' || lowerEmail === 'admin@company.com') && password === 'admin106') {
      bypassSession = {
        name: 'Admin User',
        email: 'admin@company.com',
        role: 'Admin' as const,
        department: 'Management'
      };
    } else if ((lowerEmail === 'manager' || lowerEmail === 'manager@company.com') && password === 'manager106') {
      bypassSession = {
        name: 'Asset Manager',
        email: 'manager@company.com',
        role: 'Operations' as const,
        department: 'Operations'
      };
    } else if ((lowerEmail === 'head' || lowerEmail === 'head@company.com') && password === 'head106') {
      bypassSession = {
        name: 'Department Head',
        email: 'head@company.com',
        role: 'Department Head' as const,
        department: 'Engineering'
      };
    } else if ((lowerEmail === 'employee' || lowerEmail === 'employee@company.com') && password === 'employee106') {
      bypassSession = {
        name: 'Regular Employee',
        email: 'employee@company.com',
        role: 'Employee' as const,
        department: 'Engineering'
      };
    }

    if (bypassSession) {
      const { saveSession } = await import('@/lib/MockData');
      saveSession(bypassSession);
      localStorage.setItem('assetflow_mock_logged_in', 'true');
      logAction(bypassSession.email, 'Role Login Bypass', `Successfully logged in as ${bypassSession.role} via bypass credentials.`, 'success');
      router.push('/');
      setLoading(false);
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      logAction(user.email || 'User', 'User Login', `Successfully logged in via Firebase Auth.`, 'success');
      router.push('/');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/network-request-failed' || err.message?.includes('network-request-failed')) {
        // Fallback to mock session!
        const fallbackSession = {
          name: email.split('@')[0],
          email: email,
          role: 'Admin' as const, // default role for offline fallback is Admin
          department: 'Engineering'
        };
        const { saveSession } = await import('@/lib/MockData');
        saveSession(fallbackSession);
        localStorage.setItem('assetflow_mock_logged_in', 'true');
        logAction(email, 'User Login (Mock Fallback)', `Successfully logged in via Mock Session (Firebase offline).`, 'warning');
        router.push('/');
      } else {
        setError(err.message || 'Failed to sign in. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Stark Black and White animations & elements */}
      <style>{`
        @keyframes border-shimmer {
          0% { border-color: rgba(255,255,255,0.06); }
          50% { border-color: rgba(255,255,255,0.2); }
          100% { border-color: rgba(255,255,255,0.06); }
        }
        .login-card {
          animation: border-shimmer 8s infinite alternate ease-in-out;
          background: #000000 !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 12px !important;
          box-shadow: 0 10px 40px 0 rgba(0, 0, 0, 0.9) !important;
          transition: all 0.3s ease;
        }
        .login-card:hover {
          border-color: rgba(255, 255, 255, 0.25) !important;
          box-shadow: 0 15px 45px 0 rgba(255, 255, 255, 0.03) !important;
        }
        .cyber-grid {
          background-size: 35px 35px;
          background-image: 
            linear-gradient(to right, rgba(255, 255, 255, 0.01) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.01) 1px, transparent 1px);
        }
        .input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }
        .input-icon {
          position: absolute;
          left: 0.85rem;
          color: var(--text-muted);
          pointer-events: none;
          transition: color 0.2s ease;
        }
        .custom-input {
          padding-left: 2.5rem !important;
          height: 40px !important;
          font-size: 0.9rem !important;
          background: rgba(255, 255, 255, 0.02) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        .custom-input:focus {
          border-color: #ffffff !important;
          background: rgba(255, 255, 255, 0.04) !important;
          box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.1) !important;
        }
        .custom-input:focus + .input-icon {
          color: #ffffff;
        }
        .feature-card {
          background: rgba(255, 255, 255, 0.01);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 8px;
          padding: 0.75rem;
          display: flex;
          gap: 0.75rem;
          align-items: center;
          transition: all 0.3s ease;
        }
        .feature-card:hover {
          background: rgba(255, 255, 255, 0.02);
          border-color: rgba(255, 255, 255, 0.12);
          transform: translateX(4px);
        }
        .bw-btn {
          width: 100%;
          margin-top: 0.4rem;
          height: 42px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          background: #2563eb;
          color: #ffffff;
          box-shadow: 0 4px 14px rgba(37, 99, 235, 0.2);
        }
        .bw-btn:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(37, 99, 235, 0.35);
        }
        .bw-btn:disabled {
          background: rgba(37, 99, 235, 0.5);
          cursor: not-allowed;
        }
      `}</style>

      {/* Left side: Premium Image Banner */}
      <div style={styles.leftPanel} className="cyber-grid">
        <div style={styles.overlay} />
        <div style={styles.brandingContent}>
          <div style={styles.logoGroup}>
            <div style={styles.logoIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 style={styles.logoText}>Asset<span style={styles.logoAccent}>Flow</span></h2>
          </div>
          <h1 style={styles.marketingHeading}>Simplify & Digitize Your Enterprise Resources</h1>
          <p style={styles.marketingSub}>
            Centralized inventory tracking, real-time custody transfers, compliance auditing, and schedule optimization.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            <div className="feature-card">
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '6px',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h4 style={{ color: '#ffffff', fontSize: '0.9rem', fontWeight: 600 }}>Double Allocation Protection</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.1rem' }}>Prevents booking conflicts and safeguards critical system assets.</p>
              </div>
            </div>

            <div className="feature-card">
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '6px',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <div>
                <h4 style={{ color: '#ffffff', fontSize: '0.9rem', fontWeight: 600 }}>Kanban Workflows</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.1rem' }}>Technician-first maintenance boards and quick status tracking.</p>
              </div>
            </div>

            <div className="feature-card">
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '6px',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
                </svg>
              </div>
              <div>
                <h4 style={{ color: '#ffffff', fontSize: '0.9rem', fontWeight: 600 }}>Automated Auditing</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.1rem' }}>Auto-generated discrepancy lists keep physical and digital logs identical.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div style={styles.rightPanel}>
        <div style={styles.formContainer}>
          <div className="login-card" style={styles.authFormCard}>
            <h2 style={styles.formTitle}>Welcome Back</h2>
            <p style={styles.formSub}>Enter your credentials to access the ERP portal</p>
            
            {error && <div style={styles.errorAlert}>{error}</div>}

            <form onSubmit={handleLogin} style={styles.form}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Email Address</label>
                <div className="input-wrapper">
                  <input 
                    type="text" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com" 
                    className="form-input custom-input" 
                    required 
                  />
                  <svg className="input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Password</label>
                <div className="input-wrapper">
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="form-input custom-input" 
                    required 
                  />
                  <svg className="input-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
              </div>

              <button 
                type="submit" 
                className="bw-btn"
                disabled={loading}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="16" height="16" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing In...
                  </span>
                ) : 'Sign In'}
              </button>
            </form>

            <div style={styles.toggleText}>
              Need to create an account? 
              <Link href="/register" style={styles.toggleLink}>
                Register Organization
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    minHeight: "100vh",
    width: "100vw",
    margin: "0",
    padding: "0",
    position: "absolute",
    top: "0",
    left: "0",
    zIndex: 999,
    background: "#000000",
    overflowX: "hidden"
  },
  leftPanel: {
    flex: "1.1",
    position: "relative",
    backgroundColor: "#000000",
    display: "flex",
    alignItems: "center",
    padding: "3rem",
    borderRight: "1px solid rgba(255, 255, 255, 0.1)"
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0, 0, 0, 0.4)",
    zIndex: 1
  },
  brandingContent: {
    position: "relative",
    zIndex: 2,
    maxWidth: "480px",
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem"
  },
  logoGroup: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    marginBottom: "0.5rem"
  },
  logoIcon: {
    background: "#ffffff",
    color: "#000000",
    borderRadius: "6px",
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: "var(--font-display)",
    fontWeight: "800",
    fontSize: "1.65rem",
    letterSpacing: "-0.03em",
    color: "#fff"
  },
  logoAccent: {
    color: "#ffffff"
  },
  marketingHeading: {
    fontSize: "2.25rem",
    fontWeight: "800",
    fontFamily: "var(--font-display)",
    color: "#fff",
    lineHeight: "1.25",
    letterSpacing: "-0.02em"
  },
  marketingSub: {
    fontSize: "0.95rem",
    color: "var(--text-secondary)",
    lineHeight: "1.4"
  },
  rightPanel: {
    flex: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "1.5rem",
    zIndex: 1,
    position: "relative",
    backgroundColor: "#000000"
  },
  formContainer: {
    width: "100%",
    maxWidth: "450px"
  },
  authFormCard: {
    padding: '2rem',
  },
  formTitle: {
    fontSize: '1.6rem',
    fontWeight: '800',
    color: '#fff',
    fontFamily: 'var(--font-display)',
    marginBottom: '0.2rem',
  },
  formSub: {
    color: 'var(--text-secondary)',
    fontSize: '0.8rem',
    marginBottom: '1.25rem',
  },
  errorAlert: {
    background: 'rgba(239, 68, 68, 0.08)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: 'var(--danger)',
    padding: '0.6rem 0.85rem',
    borderRadius: '8px',
    fontSize: '0.8rem',
    marginBottom: '1rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  toggleText: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    textAlign: 'center',
    marginTop: '1.25rem',
  },
  toggleLink: {
    color: '#ffffff',
    fontWeight: '600',
    textDecoration: 'underline',
    marginLeft: '5px',
  }
};
