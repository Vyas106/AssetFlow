'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { 
  getSession, 
  saveSession, 
  getNotifications, 
  saveNotifications, 
  initializeDatabase,
  initializeFirebaseSession,
  AppNotification, 
  UserSession 
} from '@/lib/MockData';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    initializeDatabase();
    
    // Listen to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const currentSession = initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        setSession(currentSession);
      } else {
        // Check for mock session fallback
        const isMockLoggedIn = localStorage.getItem('assetflow_mock_logged_in') === 'true';
        if (isMockLoggedIn) {
          const currentSession = getSession();
          setSession(currentSession);
        } else {
          setSession(null);
          // Protect pages client-side by redirecting to /login
          if (pathname !== '/login' && pathname !== '/register' && pathname !== '/') {
            router.push('/login');
          }
        }
      }
    });

    getNotifications().then(setNotifications);
    return () => unsubscribe();
  }, [pathname, router]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Firebase signOut failed:", e);
    }
    localStorage.removeItem('assetflow_session');
    localStorage.removeItem('assetflow_mock_logged_in');
    setSession(null);
    setIsProfileOpen(false);
    router.push('/login');
  };

  const markAllRead = async () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    await saveNotifications(updated);
    setNotifications(updated);
  };

  const clearNotifications = async () => {
    await saveNotifications([]);
    setNotifications([]);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (pathname === '/login' || pathname === '/register' || (pathname === '/' && !session)) {
    return null; // Don't show header on auth pages or guest landing page
  }

  return (
    <header style={styles.header}>
      <div style={styles.headerInner}>
        {/* Logo */}
        <Link href="/" style={styles.logoGroup}>
          <div style={styles.logoIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={styles.logoText}>Asset<span style={styles.logoAccent}>Flow</span></span>
        </Link>

        {/* Navigation */}
        <nav style={styles.nav}>
          {session && (
            <>
              <Link href="/" style={pathname === '/' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                Dashboard
              </Link>
              <Link href="/assets" style={pathname === '/assets' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                Directory
              </Link>
              {session.role !== 'Employee' && (
                <Link href="/allocations" style={pathname === '/allocations' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                  Allocations
                </Link>
              )}
              <Link href="/bookings" style={pathname === '/bookings' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                Bookings
              </Link>
              <Link href="/maintenance" style={pathname === '/maintenance' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                Kanban Maint.
              </Link>
              {session.role !== 'Employee' && session.role !== 'Department Head' && (
                <Link href="/audit" style={pathname === '/audit' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                  Audits
                </Link>
              )}
              {session.role !== 'Employee' && (
                <Link href="/reports" style={pathname === '/reports' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                  Analytics
                </Link>
              )}
              {session.role === 'Admin' && (
                <Link href="/organization" style={pathname === '/organization' ? { ...styles.navLink, ...styles.navLinkActive } : styles.navLink}>
                  Org Setup
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Right Actions */}
        <div style={styles.rightSection}>
          {/* Notification Bell */}
          <div style={styles.interactiveWrapper}>
            <button onClick={() => { setIsNotifOpen(!isNotifOpen); setIsProfileOpen(false); }} style={styles.iconBtn}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadCount > 0 && (
                <span style={styles.badgeCount}>{unreadCount}</span>
              )}
            </button>

            {isNotifOpen && (
              <div style={styles.dropdownMenu}>
                <div style={styles.menuHeader}>
                  <span style={styles.menuHeaderTitle}>Notifications</span>
                  <div style={styles.menuHeaderActions}>
                    <button onClick={markAllRead} style={styles.menuHeaderBtn}>Read All</button>
                    <button onClick={clearNotifications} style={styles.menuHeaderBtn}>Clear</button>
                  </div>
                </div>
                <div style={styles.notificationsList}>
                  {notifications.length === 0 ? (
                    <div style={styles.emptyMenu}>No new notifications.</div>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} style={{ ...styles.notifItem, opacity: n.read ? 0.6 : 1 }}>
                        <div style={styles.notifItemHeader}>
                          <span style={{ 
                            ...styles.notifDot, 
                            backgroundColor: n.type === 'alert' ? 'var(--danger)' : n.type === 'success' ? 'var(--success)' : 'var(--info)' 
                          }} />
                          <strong style={styles.notifTitle}>{n.title}</strong>
                        </div>
                        <p style={styles.notifText}>{n.message}</p>
                        <span style={styles.notifTime}>{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          {session ? (
            <div style={styles.interactiveWrapper}>
              <button onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotifOpen(false); }} style={styles.profileBtn}>
                <div style={styles.avatar}>
                  {session.name ? session.name.charAt(0) : 'U'}
                </div>
                <span style={styles.profileName}>{session.name}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: isProfileOpen ? 'rotate(180deg)' : 'none', transition: 'var(--transition-fast)' }}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {isProfileOpen && (
                <div style={{ ...styles.dropdownMenu, width: '200px' }}>
                  <div style={styles.profileMeta}>
                    <strong>{session.name}</strong>
                    <span style={styles.profileSub}>{session.email}</span>
                    <span style={{ 
                      ...styles.roleBadge,
                      backgroundColor: session.role === 'Admin' ? 'var(--danger-glow)' : session.role === 'Operations' ? 'var(--info-glow)' : 'var(--success-glow)',
                      color: session.role === 'Admin' ? 'var(--danger)' : session.role === 'Operations' ? 'var(--info)' : 'var(--success)'
                    }}>{session.role} ({session.department})</span>
                  </div>
                  {session.role === 'Admin' && (
                    <>
                      <div style={styles.menuDivider} />
                      <Link href="/settings" onClick={() => setIsProfileOpen(false)} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem',
                        fontSize: '0.9rem',
                        color: 'var(--text-primary)',
                        fontWeight: '600',
                        width: '100%',
                        borderRadius: '6px',
                        transition: 'var(--transition-fast)'
                      }}>
                        ⚙️ Settings & Team
                      </Link>
                    </>
                  )}
                  <div style={styles.menuDivider} />
                  <button onClick={handleSignOut} style={styles.signOutBtn}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                    </svg>
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <Link href="/login" style={styles.signInHeaderLink}>
                Sign In
              </Link>
              <Link href="/register" style={styles.signUpHeaderLink}>
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    background: 'rgba(8, 7, 16, 0.75)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    borderBottom: '1px solid var(--border-glass)',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
    width: '100%',
  },
  headerInner: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '1rem 1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '2rem',
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  logoIcon: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    color: '#fff',
    borderRadius: '10px',
    width: '38px',
    height: '38px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px var(--primary-glow)',
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontWeight: '800',
    fontSize: '1.4rem',
    letterSpacing: '-0.03em',
    color: '#fff',
  },
  logoAccent: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'var(--primary)',
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  navLink: {
    fontSize: '0.9rem',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
    transition: 'var(--transition-fast)',
  },
  navLinkActive: {
    color: 'var(--text-primary)',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
  },
  rightSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
  },
  interactiveWrapper: {
    position: 'relative',
  },
  iconBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '0.5rem',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    transition: 'var(--transition-fast)',
  },
  badgeCount: {
    position: 'absolute',
    top: '0',
    right: '0',
    backgroundColor: 'var(--danger)',
    color: '#fff',
    fontSize: '0.65rem',
    fontWeight: '700',
    borderRadius: '50%',
    width: '16px',
    height: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBtn: {
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid var(--border-glass)',
    borderRadius: '24px',
    color: 'var(--text-primary)',
    padding: '0.35rem 0.8rem 0.35rem 0.4rem',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'var(--transition-smooth)',
  },
  avatar: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.9rem',
    fontWeight: '700',
  },
  profileName: {
    maxWidth: '100px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  dropdownMenu: {
    position: 'absolute',
    right: 0,
    top: 'calc(100% + 10px)',
    background: '#121023',
    border: '1px solid var(--border-glass)',
    borderRadius: '12px',
    padding: '0.75rem',
    width: '320px',
    boxShadow: '0 15px 35px rgba(0, 0, 0, 0.6)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    zIndex: 1100,
  },
  menuHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid var(--border-glass)',
  },
  menuHeaderTitle: {
    fontWeight: '700',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-display)',
  },
  menuHeaderActions: {
    display: 'flex',
    gap: '0.5rem',
  },
  menuHeaderBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--primary)',
    fontSize: '0.75rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
  notificationsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    maxHeight: '250px',
    overflowY: 'auto',
  },
  emptyMenu: {
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    textAlign: 'center',
    padding: '1.5rem 0',
  },
  notifItem: {
    padding: '0.5rem',
    borderRadius: '6px',
    background: 'rgba(255, 255, 255, 0.02)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  notifItemHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  notifDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    flexShrink: 0,
  },
  notifTitle: {
    fontSize: '0.85rem',
    color: '#fff',
  },
  notifText: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.3',
  },
  notifTime: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
  },
  profileMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    padding: '0.5rem',
  },
  profileSub: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  roleBadge: {
    fontSize: '0.7rem',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    fontWeight: '600',
    alignSelf: 'flex-start',
    marginTop: '0.25rem',
  },
  menuDivider: {
    height: '1px',
    background: 'var(--border-glass)',
    margin: '0.25rem 0',
  },
  signOutBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--danger)',
    padding: '0.5rem',
    fontSize: '0.9rem',
    fontWeight: '600',
    borderRadius: '6px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    textAlign: 'left',
    width: '100%',
    transition: 'var(--transition-fast)',
  },
  signInHeaderLink: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    padding: '0.5rem 1rem',
    transition: 'var(--transition-fast)',
  },
  signUpHeaderLink: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#fff',
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    boxShadow: '0 4px 10px var(--primary-glow)',
    transition: 'var(--transition-fast)',
  }
};
