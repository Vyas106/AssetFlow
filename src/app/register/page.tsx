'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { logAction } from '@/lib/MockData';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('Employee');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    const roleMapping = {
      'Asset Manager': 'Operations' as const,
      'Department Head': 'Department Head' as const,
      'Employee': 'Employee' as const
    };
    const dbRole = roleMapping[selectedRole as keyof typeof roleMapping] || 'Employee';

    try {
      // 1. Save in the Neon database first
      const { dbSaveEmployee } = await import('@/app/actions/employeeActions');
      await dbSaveEmployee({
        email: email,
        name: name,
        department: 'Engineering',
        role: dbRole,
        status: 'Active'
      });

      // 2. Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await updateProfile(user, {
        displayName: name
      });
      
      const registeredSession = {
        name: name,
        email: email,
        role: dbRole,
        department: 'Engineering'
      };
      const { saveSession } = await import('@/lib/MockData');
      saveSession(registeredSession);

      logAction(email, 'User Register', `Successfully created user profile (${dbRole}) via Firebase Auth.`, 'success');
      router.push('/');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/network-request-failed' || err.message?.includes('network-request-failed') || err.message?.includes('network')) {
        // Fallback to mock session!
        const fallbackSession = {
          name: name,
          email: email,
          role: dbRole,
          department: 'Engineering'
        };
        const { saveSession } = await import('@/lib/MockData');
        saveSession(fallbackSession);
        localStorage.setItem('assetflow_mock_logged_in', 'true');
        logAction(email, 'User Register (Mock Fallback)', `Successfully registered as ${dbRole} via Mock Session (Firebase offline).`, 'warning');
        router.push('/');
      } else {
        setError(err.message || 'Failed to register account. Please check details.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Left side: Premium Image Banner */}
      <div style={styles.leftPanel}>
        <div style={styles.overlay} />
        <div style={styles.brandingContent}>
          <div style={styles.logoGroup}>
            <div style={styles.logoIcon}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 style={styles.logoText}>Asset<span style={styles.logoAccent}>Flow</span></h2>
          </div>
          <h1 style={styles.marketingHeading}>Simplify & Digitize Your Enterprise Resources</h1>
          <p style={styles.marketingSub}>
            Centralized inventory tracking, real-time custody transfers, compliance auditing, and schedule optimization.
          </p>
          <div style={styles.bulletList}>
            <div style={styles.bulletItem}>
              <span style={styles.bulletCheck}>✓</span>
              <span>Double allocation protection safeguards</span>
            </div>
            <div style={styles.bulletItem}>
              <span style={styles.bulletCheck}>✓</span>
              <span>Kanban-based technician maintenance tracking</span>
            </div>
            <div style={styles.bulletItem}>
              <span style={styles.bulletCheck}>✓</span>
              <span>Auto-generated audit discrepancy reports</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Register Form */}
      <div style={styles.rightPanel}>
        <div style={styles.formContainer}>
          <div className="glass-card" style={styles.authFormCard}>
            <h2 style={styles.formTitle}>Get Started</h2>
            <p style={styles.formSub}>Create your personal developer admin profile</p>
            
            {error && <div style={styles.errorAlert}>{error}</div>}

            <form onSubmit={handleRegister} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe" 
                  className="form-input" 
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com" 
                  className="form-input" 
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters" 
                  className="form-input" 
                  required 
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Organizational Role</label>
                <select 
                  value={selectedRole} 
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="form-input"
                  style={{
                    backgroundColor: '#111111',
                    color: '#ffffff',
                    border: '1px solid #333333',
                    borderRadius: '10px',
                    padding: '0.75rem',
                    width: '100%',
                    cursor: 'pointer'
                  }}
                  required
                >
                  <option value="Employee" style={{ backgroundColor: '#000000', color: '#ffffff' }}>Employee</option>
                  <option value="Asset Manager" style={{ backgroundColor: '#000000', color: '#ffffff' }}>Asset Manager (Operations)</option>
                  <option value="Department Head" style={{ backgroundColor: '#000000', color: '#ffffff' }}>Department Head</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
                {loading ? 'Registering...' : 'Register Profile'}
              </button>
            </form>

            <div style={styles.toggleText}>
              Already have an account? 
              <Link href="/login" style={styles.toggleLink}>
                Sign In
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
    background: "#080710"
  },
  leftPanel: {
    flex: "1.2",
    position: "relative",
    backgroundImage: "url('/login_bg.png')",
    backgroundSize: "cover",
    backgroundPosition: "center",
    display: "flex",
    alignItems: "center",
    padding: "4rem",
    boxShadow: "inset -100px 0 100px -50px #080710"
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "linear-gradient(135deg, rgba(8, 7, 16, 0.85) 0%, rgba(18, 16, 35, 0.5) 100%)",
    zIndex: 1
  },
  brandingContent: {
    position: "relative",
    zIndex: 2,
    maxWidth: "500px",
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem"
  },
  logoGroup: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    marginBottom: "1rem"
  },
  logoIcon: {
    background: "linear-gradient(135deg, var(--primary), var(--secondary))",
    color: "#fff",
    borderRadius: "10px",
    width: '38px',
    height: '38px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px var(--primary-glow)',
  },
  logoText: {
    fontFamily: "var(--font-display)",
    fontWeight: "800",
    fontSize: "1.8rem",
    letterSpacing: "-0.03em",
    color: "#fff"
  },
  logoAccent: {
    background: "linear-gradient(135deg, var(--primary), var(--secondary))",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    color: "var(--primary)"
  },
  marketingHeading: {
    fontSize: "2.5rem",
    fontWeight: "800",
    fontFamily: "var(--font-display)",
    color: "#fff",
    lineHeight: "1.2",
    letterSpacing: "-0.02em"
  },
  marketingSub: {
    fontSize: "1.05rem",
    color: "var(--text-secondary)",
    lineHeight: "1.5"
  },
  bulletList: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    marginTop: "1rem"
  },
  bulletItem: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    fontSize: "0.95rem",
    color: "#fff"
  },
  bulletCheck: {
    color: "var(--success)",
    fontWeight: "700"
  },
  rightPanel: {
    flex: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "2rem"
  },
  formContainer: {
    width: "100%",
    maxWidth: "420px"
  },
  authFormCard: {
    padding: '2.5rem',
  },
  formTitle: {
    fontSize: '1.75rem',
    fontWeight: '800',
    color: '#fff',
    fontFamily: 'var(--font-display)',
    marginBottom: '0.25rem',
  },
  formSub: {
    color: 'var(--text-secondary)',
    fontSize: '0.85rem',
    marginBottom: '1.5rem',
  },
  errorAlert: {
    background: 'var(--danger-glow)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: 'var(--danger)',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    marginBottom: '1.25rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  toggleText: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    textAlign: 'center',
    marginTop: '1.5rem',
  },
  toggleLink: {
    color: 'var(--primary)',
    fontWeight: '600',
    textDecoration: 'underline',
    marginLeft: '5px',
  }
};
