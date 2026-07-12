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
  UserSession,
  Employee,
} from '@/lib/MockData';
import { dbGetTransferRequests, TransferRequest } from '@/app/actions/transferActions';
import { dbGetEmployees } from '@/app/actions/employeeActions';
import DashboardStats from '@/components/DashboardStats';

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);

  // Data sets
  const [assets, setAssets] = useState<Asset[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [roster, setRoster] = useState<Employee[]>([]);

  const loadData = async (userEmail: string) => {
    await initializeDatabase();
    const [loadedAssets, loadedBookings, loadedTickets, loadedLogs, loadedTransfers, loadedRoster] = await Promise.all([
      getAssets(),
      getBookings(),
      getTickets(),
      getLogs(),
      dbGetTransferRequests(),
      dbGetEmployees()
    ]);
    
    setAssets(loadedAssets);
    setBookings(loadedBookings);
    setTickets(loadedTickets);
    setLogs(loadedLogs);
    setTransfers(loadedTransfers);
    setRoster(loadedRoster);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setIsSignedIn(true);
        const currentSession = initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        setSession(currentSession);
        loadData(firebaseUser.email || '');
      } else {
        const isMockLoggedIn = localStorage.getItem('assetflow_mock_logged_in') === 'true';
        if (isMockLoggedIn) {
          const mockSession = getSession();
          setIsSignedIn(true);
          setSession(mockSession);
          loadData(mockSession.email);
        } else {
          setIsSignedIn(false);
          setSession(null);
        }
      }
      setIsLoaded(true);
    });

    return () => unsubscribe();
  }, []);

  if (!isLoaded) {
    return <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>Syncing Secure Session...</div>;
  }

  // 1. PUBLIC LANDING PAGE (Not signed in)
  if (!isSignedIn || !session) {
    return (
      <div style={styles.landingContainer}>
        <section style={styles.heroSection}>
          <div style={styles.heroGlow} />
          <h1 style={styles.heroTitle}>
            Enterprise Resource & Asset <span style={styles.gradientText}>Management</span>
          </h1>
          <p style={styles.heroSub}>
            Centralize physical inventory tracking, manage resource scheduling, deploy technician workflows, and review compliance audits instantly.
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

        <section style={styles.featuresSection}>
          <h2 style={styles.featuresHeading}>Core Capabilities</h2>
          <div className="grid-cols-3">
            <div className="glass-card" style={styles.featureCard}>
              <h3 style={styles.featureTitle}>Asset Tracking & Quotas</h3>
              <p style={styles.featureText}>Prevent double allocations automatically by defining strict corporate stock assignment limits.</p>
            </div>
            <div className="glass-card" style={styles.featureCard}>
              <h3 style={styles.featureTitle}>Resource Scheduler</h3>
              <p style={styles.featureText}>Reserve spaces or shared fleet vehicles with instant scheduling overlap conflict verification checks.</p>
            </div>
            <div className="glass-card" style={styles.featureCard}>
              <h3 style={styles.featureTitle}>Kanban Maintenance</h3>
              <p style={styles.featureText}>Track device failure diagnostic flows visually from request filing to completion and restoration.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const role = session.role;

  // -------------------------------------------------------------
  // ROLE VIEW: ADMIN
  // -------------------------------------------------------------
  if (role === 'Admin') {
    return (
      <div>
        {/* Welcome banner */}
        <div className="glass-card" style={styles.banner}>
          <div style={styles.bannerContent}>
            <h2 style={styles.bannerTitle}>Welcome, {session.name}</h2>
            <p style={styles.bannerSub}>System Administrator Control Desk • Full organizational governance active</p>
          </div>
          <div style={styles.actionsGroup}>
            <Link href="/organization" style={styles.btnPrimaryLink}>
              Organization Setup
            </Link>
            <Link href="/logs" style={styles.btnSecondaryLink}>
              Audit Trail logs
            </Link>
          </div>
        </div>

        {/* Global KPIs */}
        <DashboardStats assets={assets} bookings={bookings} tickets={tickets} />

        <div className="grid-cols-3" style={{ marginTop: '2rem' }}>
          {/* Quick Config Links */}
          <div className="glass-card">
            <h3 style={styles.sectionTitle}>Admin Dashboard Actions</h3>
            <div style={styles.quickLinksList}>
              <Link href="/organization" style={styles.quickLinkItem}>
                🏢 Configure Division Hierarchy
              </Link>
              <Link href="/organization" style={styles.quickLinkItem}>
                🏷️ Define Asset Schema Categories
              </Link>
              <Link href="/organization" style={styles.quickLinkItem}>
                👥 Employee Directory Promotions
              </Link>
              <Link href="/audit" style={styles.quickLinkItem}>
                📋 Initiate Scheduled Compliance Audit
              </Link>
            </div>
          </div>

          {/* Activity Logs */}
          <div className="glass-card" style={{ gridColumn: 'span 2' }}>
            <h3 style={styles.sectionTitle}>Real-time Audit Logs</h3>
            <div style={styles.timelineWrapper}>
              {logs.slice(0, 5).map(log => (
                <div key={log.id} style={styles.timelineItem}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 'bold' }}>[{log.action}]</span>
                  <p style={{ margin: '0.2rem 0', color: '#fff', fontSize: '0.9rem' }}>{log.details}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>By {log.user} • {log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // ROLE VIEW: ASSET MANAGER (Operations)
  // -------------------------------------------------------------
  if (role === 'Operations') {
    const pendingMaintenance = tickets.filter(t => t.status === 'Pending').length;
    const pendingTransfersCount = transfers.filter(t => t.status === 'Pending').length;

    return (
      <div>
        <div className="glass-card" style={styles.banner}>
          <div style={styles.bannerContent}>
            <h2 style={styles.bannerTitle}>Welcome, {session.name}</h2>
            <p style={styles.bannerSub}>Asset & Operations Manager Dashboard • Inventory & Workflows Custody Desk</p>
          </div>
          <div style={styles.actionsGroup}>
            <Link href="/assets?action=new" style={styles.btnPrimaryLink}>
              Register New Asset
            </Link>
            <Link href="/allocations" style={styles.btnSecondaryLink}>
              Issue Allocation
            </Link>
          </div>
        </div>

        {/* Operational KPIs */}
        <DashboardStats assets={assets} bookings={bookings} tickets={tickets} />

        <div className="grid-cols-2" style={{ marginTop: '2rem' }}>
          {/* Operations Approval Alerts */}
          <div className="glass-card">
            <h3 style={styles.sectionTitle}>Pending Operations Workflows</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '1rem', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ color: '#fff', margin: 0 }}>Maintenance Approvals</h4>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Filer issues awaiting diagnostic reviews.</p>
                </div>
                <Link href="/maintenance" className="badge badge-danger" style={{ textDecoration: 'none' }}>
                  {pendingMaintenance} Pending
                </Link>
              </div>

              <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '1rem', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ color: '#fff', margin: 0 }}>Custody Transfer Approvals</h4>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Occupied hardware allocation swap claims.</p>
                </div>
                <Link href="/allocations" className="badge badge-warning" style={{ textDecoration: 'none' }}>
                  {pendingTransfersCount} Pending
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Status Checks */}
          <div className="glass-card">
            <h3 style={styles.sectionTitle}>Inventory Stats Summary</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={styles.statsRow}>
                <span>Total Assets in Stock</span>
                <strong>{assets.length}</strong>
              </div>
              <div style={styles.statsRow}>
                <span>Currently Assigned</span>
                <strong>{assets.filter(a => a.status === 'Assigned').length}</strong>
              </div>
              <div style={styles.statsRow}>
                <span>Under Maintenance</span>
                <strong>{assets.filter(a => a.status === 'Maintenance').length}</strong>
              </div>
              <div style={styles.statsRow}>
                <span>Bookable Resources</span>
                <strong>{assets.filter(a => a.isBookable).length}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // ROLE VIEW: DEPARTMENT HEAD
  // -------------------------------------------------------------
  if (role === 'Department Head') {
    const dept = session.department || 'Operations';
    const deptAssets = assets.filter(a => a.status === 'Assigned' && roster.find(r => r.email === a.assignedEmail)?.department === dept);
    const deptEmployees = roster.filter(r => r.department === dept);

    return (
      <div>
        <div className="glass-card" style={styles.banner}>
          <div style={styles.bannerContent}>
            <h2 style={styles.bannerTitle}>Welcome, {session.name}</h2>
            <p style={styles.bannerSub}>Department Head Console • Managing division: <strong style={{ color: 'var(--primary)' }}>{dept}</strong></p>
          </div>
          <div style={styles.actionsGroup}>
            <Link href="/bookings" style={styles.btnPrimaryLink}>
              Book Team Resource
            </Link>
            <Link href="/assets" style={styles.btnSecondaryLink}>
              View Division Catalog
            </Link>
          </div>
        </div>

        {/* Division Metrics Cards */}
        <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>DEPARTMENT CUSTODY</span>
            <h2 style={{ color: '#fff', fontSize: '2rem', margin: 0 }}>{deptAssets.length} Assets</h2>
          </div>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>TEAM ROSTER SIZE</span>
            <h2 style={{ color: '#fff', fontSize: '2rem', margin: 0 }}>{deptEmployees.length} Staff</h2>
          </div>
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>UPCOMING RESERVATIONS</span>
            <h2 style={{ color: '#fff', fontSize: '2rem', margin: 0 }}>{bookings.filter(b => b.status === 'Approved').length} Bookings</h2>
          </div>
        </div>

        <div className="grid-cols-2">
          {/* Division Custodians */}
          <div className="glass-card">
            <h3 style={styles.sectionTitle}>Department Custodians roster</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Custodian Name</th>
                    <th>Email</th>
                    <th>Roster Role</th>
                  </tr>
                </thead>
                <tbody>
                  {deptEmployees.map(emp => (
                    <tr key={emp.email}>
                      <td style={{ fontWeight: '600', color: '#fff' }}>{emp.name}</td>
                      <td>{emp.email}</td>
                      <td>{emp.role === 'Operations' ? 'Asset Manager' : emp.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Department Assets List */}
          <div className="glass-card">
            <h3 style={styles.sectionTitle}>Assigned Division assets</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Asset Tag</th>
                    <th>Name</th>
                    <th>Custodian</th>
                  </tr>
                </thead>
                <tbody>
                  {deptAssets.length === 0 ? (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No hardware allocated within division.</td>
                    </tr>
                  ) : (
                    deptAssets.map(a => (
                      <tr key={a.id}>
                        <td style={{ color: 'var(--primary)', fontWeight: '700' }}>{a.id}</td>
                        <td>{a.name}</td>
                        <td>{a.assignedTo}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // ROLE VIEW: EMPLOYEE
  // -------------------------------------------------------------
  const myAssets = assets.filter(a => a.assignedEmail?.toLowerCase() === session.email.toLowerCase());
  const myBookings = bookings.filter(b => b.requestedByEmail?.toLowerCase() === session.email.toLowerCase());
  const myTickets = tickets.filter(t => t.reportedBy?.toLowerCase() === session.name.toLowerCase() || assets.find(a => a.id === t.assetId)?.assignedEmail?.toLowerCase() === session.email.toLowerCase());

  return (
    <div>
      <div className="glass-card" style={styles.banner}>
        <div style={styles.bannerContent}>
          <h2 style={styles.bannerTitle}>Welcome, {session.name}</h2>
          <p style={styles.bannerSub}>Employee Roster Portal • Manage your checked out hardware and upcoming resource reservations</p>
        </div>
        <div style={styles.actionsGroup}>
          <Link href="/bookings" style={styles.btnPrimaryLink}>
            Book Room or Space
          </Link>
          <Link href="/maintenance" style={styles.btnSecondaryLink}>
            Report Device Fault
          </Link>
        </div>
      </div>

      <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
        {/* Personal Quotas */}
        <div className="glass-card">
          <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem' }}>MY ACTIVE CUSTODY</h4>
          <h2 style={{ color: '#fff', fontSize: '2.5rem', margin: 0 }}>{myAssets.length}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Assign Limit check active</span>
        </div>

        <div className="glass-card">
          <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem' }}>MY SHARED BOOKINGS</h4>
          <h2 style={{ color: '#fff', fontSize: '2.5rem', margin: 0 }}>{myBookings.length}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Reserved spaces and vehicles</span>
        </div>

        <div className="glass-card">
          <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem' }}>MY ACTIVE TICKETS</h4>
          <h2 style={{ color: '#fff', fontSize: '2.5rem', margin: 0 }}>{myTickets.filter(t => t.status !== 'Resolved').length}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Repair requests in diagnostic</span>
        </div>
      </div>

      <div className="grid-cols-2">
        {/* My Assets */}
        <div className="glass-card">
          <h3 style={styles.sectionTitle}>My Allocated Hardware</h3>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Tag ID</th>
                  <th>Name</th>
                  <th>Condition</th>
                  <th>Expected Return</th>
                </tr>
              </thead>
              <tbody>
                {myAssets.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>You have no hardware checked out.</td>
                  </tr>
                ) : (
                  myAssets.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--primary)', fontWeight: '700' }}>{a.id}</td>
                      <td>{a.name}</td>
                      <td>{a.condition}</td>
                      <td>{a.expectedReturnDate || 'No date set'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* My Bookings */}
        <div className="glass-card">
          <h3 style={styles.sectionTitle}>My Resource Schedule</h3>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>Reservation Date</th>
                  <th>Time Windows</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myBookings.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No reserved spaces scheduled.</td>
                  </tr>
                ) : (
                  myBookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: '600', color: '#fff' }}>{b.resourceName}</td>
                      <td>{b.date}</td>
                      <td>{b.startTime} - {b.endTime}</td>
                      <td>
                        <span className={`badge ${
                          b.status === 'Approved' ? 'badge-success' : 
                          b.status === 'Pending' ? 'badge-warning' : 'badge-danger'
                        }`}>
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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
    padding: '0.8rem 2rem',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '0.95rem',
    transition: 'var(--transition-fast)',
    textDecoration: 'none',
    boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
  },
  btnSecondaryLink: {
    background: 'rgba(255, 255, 255, 0.05)',
    color: '#fff',
    padding: '0.8rem 2rem',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '0.95rem',
    transition: 'var(--transition-fast)',
    textDecoration: 'none',
    border: '1px solid var(--border-glass)',
  },
  featuresSection: {
    width: '100%',
    maxWidth: '1000px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2.5rem',
  },
  featuresHeading: {
    textAlign: 'center',
    fontSize: '1.75rem',
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'var(--font-display)',
  },
  featureCard: {
    padding: '1.75rem',
    textAlign: 'center',
  },
  featureTitle: {
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#fff',
    marginBottom: '0.75rem',
  },
  featureText: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    margin: 0,
  },
  banner: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '2rem',
    marginBottom: '2rem',
    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)',
    border: '1px solid var(--border-glass)',
    flexWrap: 'wrap',
    gap: '1.5rem',
  },
  bannerContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  bannerTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.75rem',
    fontWeight: '800',
    color: '#fff',
    margin: 0,
  },
  bannerSub: {
    color: 'var(--text-secondary)',
    margin: 0,
    fontSize: '0.95rem',
  },
  actionsGroup: {
    display: 'flex',
    gap: '0.75rem',
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#fff',
    marginBottom: '1.25rem',
    fontFamily: 'var(--font-display)',
  },
  quickLinksList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
  },
  quickLinkItem: {
    display: 'block',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-glass)',
    padding: '0.85rem 1rem',
    borderRadius: '10px',
    color: '#fff',
    textDecoration: 'none',
    fontWeight: '600',
    fontSize: '0.9rem',
    transition: 'var(--transition-fast)',
  },
  timelineWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    maxHeight: '260px',
    overflowY: 'auto',
  },
  timelineItem: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-glass)',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.95rem',
    color: 'var(--text-secondary)',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
  }
};
