'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  initializeDatabase, 
  initializeFirebaseSession,
  getSession,
  getAssets, 
  getBookings, 
  getTickets, 
  getLogs, 
  Asset, 
  Booking, 
  MaintenanceTicket, 
  ActivityLog, 
} from '@/lib/MockData';
import DashboardStats from '@/components/DashboardStats';

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setIsSignedIn(true);
        setUser(firebaseUser);
        initializeDatabase();
        initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        setAssets(getAssets());
        setBookings(getBookings());
        setTickets(getTickets());
        setLogs(getLogs());
      } else {
        // Check for mock session fallback
        const isMockLoggedIn = localStorage.getItem('assetflow_mock_logged_in') === 'true';
        if (isMockLoggedIn) {
          const mockSession = getSession();
          setIsSignedIn(true);
          setUser({
            email: mockSession.email,
            displayName: mockSession.name
          });
          initializeDatabase();
          setAssets(getAssets());
          setBookings(getBookings());
          setTickets(getTickets());
          setLogs(getLogs());
        } else {
          setIsSignedIn(false);
          setUser(null);
        }
      }
      setIsLoaded(true);
    });

    return () => unsubscribe();
  }, []);

  // Compute category statistics for Custom SVG Donut Chart
  const categoryCounts = assets.reduce((acc, asset) => {
    acc[asset.category] = (acc[asset.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalCount = assets.length || 1;
  const hardwarePct = Math.round(((categoryCounts['Hardware'] || 0) / totalCount) * 100);
  const spacePct = Math.round(((categoryCounts['Space'] || 0) / totalCount) * 100);
  const vehiclePct = Math.round(((categoryCounts['Vehicle'] || 0) / totalCount) * 100);
  const furniturePct = Math.round(((categoryCounts['Furniture'] || 0) / totalCount) * 100);

  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  const hardwareStroke = (hardwarePct / 100) * circumference;
  const spaceStroke = (spacePct / 100) * circumference;
  const vehicleStroke = (vehiclePct / 100) * circumference;
  const furnitureStroke = (furniturePct / 100) * circumference;

  if (!isLoaded) {
    return <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>Syncing Secure Session...</div>;
  }

  // 1. PUBLIC LANDING PAGE (if not signed in)
  if (!isSignedIn) {
    return (
      <div style={styles.landingContainer}>
        {/* Hero Section */}
        <section style={styles.heroSection}>
          <div style={styles.heroGlow} />
          <h1 style={styles.heroTitle}>
            Enterprise Resource & Asset <span style={styles.gradientText}>Management</span>
          </h1>
          <p style={styles.heroSub}>
            Centralize physical inventory tracking, manage resource scheduling, deploy technician workflows, and review discrepancy reports instantly.
          </p>
          <div style={styles.ctaGroup}>
            <Link href="/login" style={styles.btnPrimaryLink}>
              Access ERP Portal
            </Link>
            <Link href="/register" style={styles.btnSecondaryLink}>
              Register Organization
            </Link>
          </div>
        </section>

        {/* Features Grid */}
        <section style={styles.featuresSection}>
          <h2 style={styles.featuresHeading}>Core Capabilities</h2>
          <div className="grid-cols-3">
            <div className="glass-card" style={styles.featureCard}>
              <div style={styles.featureIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
              </div>
              <h3 style={styles.featureTitle}>Asset Tracking & Quotas</h3>
              <p style={styles.featureText}>Prevent double allocations automatically by defining strict corporate stock assignment limits.</p>
            </div>

            <div className="glass-card" style={styles.featureCard}>
              <div style={styles.featureIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--secondary)" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <h3 style={styles.featureTitle}>Resource Scheduler</h3>
              <p style={styles.featureText}>Reserve spaces or shared fleet vehicles with instant scheduling overlap conflict verification checks.</p>
            </div>

            <div className="glass-card" style={styles.featureCard}>
              <div style={styles.featureIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91" />
                </svg>
              </div>
              <h3 style={styles.featureTitle}>Kanban Maintenance</h3>
              <p style={styles.featureText}>Track device failure diagnostic flows visually from request filing to completion and restoration.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // 2. ERP DASHBOARD (if signed in)
  return (
    <div>
      {/* Welcome Banner */}
      <div className="glass-card" style={styles.banner}>
        <div style={styles.bannerContent}>
          <h2 style={styles.bannerTitle}>Welcome back, {user?.displayName || 'User'}</h2>
          <p style={styles.bannerSub}>
            AssetFlow Enterprise Overview. Managed Roster Session: <strong style={{ color: 'var(--primary)' }}>{user?.email}</strong>
          </p>
        </div>
        <div style={styles.actionsGroup}>
          <Link href="/assets" style={{ ...styles.btnLink, background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
            Open Catalog
          </Link>
          <Link href="/bookings" style={{ ...styles.btnLink, background: 'rgba(255, 255, 255, 0.08)', border: '1px solid var(--border-glass)' }}>
            Book Resource
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <DashboardStats assets={assets} bookings={bookings} tickets={tickets} />

      {/* Visualizations & Lists */}
      <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
        {/* Category Breakdown (Donut Chart) */}
        <div className="glass-card" style={styles.span1Card}>
          <h3 style={styles.sectionTitle}>Asset Allocation</h3>
          <div style={styles.chartWrapper}>
            <svg width="150" height="150" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="12" />
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--primary)" strokeWidth="12" 
                strokeDasharray={`${hardwareStroke} ${circumference - hardwareStroke}`}
                strokeDashoffset="0"
                className="chart-ring"
              />
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--secondary)" strokeWidth="12" 
                strokeDasharray={`${spaceStroke} ${circumference - spaceStroke}`}
                strokeDashoffset={-hardwareStroke}
                className="chart-ring"
              />
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--info)" strokeWidth="12" 
                strokeDasharray={`${vehicleStroke} ${circumference - vehicleStroke}`}
                strokeDashoffset={-(hardwareStroke + spaceStroke)}
                className="chart-ring"
              />
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--warning)" strokeWidth="12" 
                strokeDasharray={`${furnitureStroke} ${circumference - furnitureStroke}`}
                strokeDashoffset={-(hardwareStroke + spaceStroke + vehicleStroke)}
                className="chart-ring"
              />
              <text x="50" y="55" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" fontFamily="var(--font-display)">
                {totalCount} Total
              </text>
            </svg>
          </div>
          
          <div style={styles.legendGrid}>
            <div style={styles.legendItem}>
              <span style={{ ...styles.legendBullet, backgroundColor: 'var(--primary)' }} />
              <div style={styles.legendText}>
                <span>Hardware</span>
                <strong>{hardwarePct}%</strong>
              </div>
            </div>
            <div style={styles.legendItem}>
              <span style={{ ...styles.legendBullet, backgroundColor: 'var(--secondary)' }} />
              <div style={styles.legendText}>
                <span>Spaces</span>
                <strong>{spacePct}%</strong>
              </div>
            </div>
            <div style={styles.legendItem}>
              <span style={{ ...styles.legendBullet, backgroundColor: 'var(--info)' }} />
              <div style={styles.legendText}>
                <span>Vehicles</span>
                <strong>{vehiclePct}%</strong>
              </div>
            </div>
            <div style={styles.legendItem}>
              <span style={{ ...styles.legendBullet, backgroundColor: 'var(--warning)' }} />
              <div style={styles.legendText}>
                <span>Furniture</span>
                <strong>{furniturePct}%</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="glass-card" style={styles.span2Card}>
          <h3 style={styles.sectionTitle}>Real-time Activity Log</h3>
          <div style={styles.timelineWrapper}>
            {logs.length === 0 ? (
              <p style={styles.noData}>No recent activities recorded.</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} style={styles.timelineItem}>
                  <div style={{
                    ...styles.timelineBadge, 
                    backgroundColor: log.type === 'success' ? 'var(--success-glow)' : log.type === 'warning' ? 'var(--warning-glow)' : log.type === 'danger' ? 'var(--danger-glow)' : 'var(--info-glow)',
                    color: log.type === 'success' ? 'var(--success)' : log.type === 'warning' ? 'var(--warning)' : log.type === 'danger' ? 'var(--danger)' : 'var(--info)',
                    borderColor: log.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : log.type === 'warning' ? 'rgba(245, 158, 11, 0.3)' : log.type === 'danger' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(14, 165, 233, 0.3)'
                  }}>
                    {log.action}
                  </div>
                  <div style={styles.timelineContent}>
                    <p style={styles.timelineDesc}>{log.details}</p>
                    <span style={styles.timelineMeta}>By {log.user} • {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  landingContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4rem',
    padding: '3rem 1rem',
    minHeight: 'calc(100vh - 100px)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSection: {
    textAlign: 'center',
    maxWidth: '800px',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    alignItems: 'center',
    position: 'relative',
  },
  heroGlow: {
    position: 'absolute',
    top: '-30%',
    width: '300px',
    height: '300px',
    background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)',
    filter: 'blur(50px)',
    opacity: 0.15,
    zIndex: -1,
  },
  heroTitle: {
    fontSize: '3.5rem',
    fontWeight: '800',
    fontFamily: 'var(--font-display)',
    color: '#fff',
    lineHeight: '1.1',
    letterSpacing: '-0.03em',
  },
  gradientText: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'var(--primary)',
  },
  heroSub: {
    fontSize: '1.15rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.6',
    maxWidth: '650px',
  },
  ctaGroup: {
    display: 'flex',
    gap: '1rem',
    marginTop: '1rem',
  },
  btnPrimaryLink: {
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    color: '#fff',
    padding: '0.85rem 1.75rem',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '1rem',
    fontFamily: 'var(--font-display)',
    boxShadow: '0 4px 15px var(--primary-glow)',
    transition: 'var(--transition-smooth)',
  },
  btnSecondaryLink: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
    color: '#fff',
    padding: '0.85rem 1.75rem',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '1rem',
    fontFamily: 'var(--font-display)',
    transition: 'var(--transition-smooth)',
  },
  featuresSection: {
    width: '100%',
    maxWidth: '1100px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2.5rem',
  },
  featuresHeading: {
    fontSize: '1.8rem',
    fontWeight: '800',
    fontFamily: 'var(--font-display)',
    textAlign: 'center',
    color: '#fff',
  },
  featureCard: {
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  featureIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-glass)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: '1.2rem',
    fontWeight: '700',
    color: '#fff',
  },
  featureText: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
  },
  banner: {
    padding: '2rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1.5rem',
    marginBottom: '2rem',
    background: 'radial-gradient(ellipse at top right, rgba(99, 102, 241, 0.15), rgba(18, 16, 35, 0.65))',
    border: '1px solid rgba(255, 255, 255, 0.12)',
  },
  bannerContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  bannerTitle: {
    fontSize: '2rem',
    fontWeight: '800',
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  bannerSub: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
  },
  actionsGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  btnLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.25rem',
    borderRadius: '8px',
    color: '#fff',
    fontWeight: '600',
    fontSize: '0.9rem',
    fontFamily: 'var(--font-display)',
    cursor: 'pointer',
    transition: 'var(--transition-smooth)',
  },
  sectionTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.2rem',
    fontWeight: '700',
    marginBottom: '1.5rem',
    color: '#fff',
  },
  span1Card: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  span2Card: {
    gridColumn: 'span 2',
  },
  chartWrapper: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    margin: '1rem 0 2rem 0',
  },
  legendGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  legendBullet: {
    width: '10px',
    height: '10px',
    borderRadius: '3px',
    flexShrink: 0,
  },
  legendText: {
    display: 'flex',
    flexDirection: 'column',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  timelineWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
    maxHeight: '320px',
    overflowY: 'auto',
    paddingRight: '0.5rem',
  },
  timelineItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '1rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
    paddingBottom: '0.75rem',
  },
  timelineBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '0.25rem 0.6rem',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    border: '1px solid',
    flexShrink: 0,
  },
  timelineContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  timelineDesc: {
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
  },
  timelineMeta: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  noData: {
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
    textAlign: 'center',
    padding: '2rem 0',
  }
};
