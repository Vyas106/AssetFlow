'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  initializeDatabase, 
  getAssets, 
  getBookings, 
  getTickets, 
  getLogs, 
  getUserRole, 
  Asset, 
  Booking, 
  MaintenanceTicket, 
  ActivityLog, 
  UserRole 
} from '@/lib/MockData';
import DashboardStats from '@/components/DashboardStats';

export default function Dashboard() {
  const [role, setRole] = useState<UserRole>('Employee');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    initializeDatabase();
    setRole(getUserRole());
    setAssets(getAssets());
    setBookings(getBookings());
    setTickets(getTickets());
    setLogs(getLogs());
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

  // SVG parameters for donut chart (Radius = 40, Circumference = 2 * PI * R ≈ 251.2)
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  // Compute stroke offsets
  const hardwareStroke = (hardwarePct / 100) * circumference;
  const spaceStroke = (spacePct / 100) * circumference;
  const vehicleStroke = (vehiclePct / 100) * circumference;
  const furnitureStroke = (furniturePct / 100) * circumference;

  return (
    <div>
      {/* Welcome Banner */}
      <div className="glass-card" style={styles.banner}>
        <div style={styles.bannerContent}>
          <h2 style={styles.bannerTitle}>Welcome to AssetFlow</h2>
          <p style={styles.bannerSub}>
            Enterprise Asset & Resource Management Platform. You are currently logged in as: 
            <span style={{ 
              marginLeft: '6px', 
              color: role === 'Admin' ? 'var(--danger)' : role === 'Operations' ? 'var(--info)' : 'var(--success)',
              fontWeight: '700'
            }}>
              {role === 'Admin' ? 'Administrator' : role === 'Operations' ? 'Operations Manager' : 'Employee'}
            </span>
          </p>
        </div>
        <div style={styles.actionsGroup}>
          {role !== 'Employee' && (
            <Link href="/assets?action=new" style={{ ...styles.btnLink, background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add Asset
            </Link>
          )}
          <Link href="/bookings" style={{ ...styles.btnLink, background: 'rgba(255, 255, 255, 0.08)', border: '1px solid var(--border-glass)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
            </svg>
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
              {/* Hardware segment */}
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--primary)" strokeWidth="12" 
                strokeDasharray={`${hardwareStroke} ${circumference - hardwareStroke}`}
                strokeDashoffset="0"
                className="chart-ring"
              />
              {/* Space segment */}
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--secondary)" strokeWidth="12" 
                strokeDasharray={`${spaceStroke} ${circumference - spaceStroke}`}
                strokeDashoffset={-hardwareStroke}
                className="chart-ring"
              />
              {/* Vehicle segment */}
              <circle 
                cx="50" cy="50" r={radius} fill="none" 
                stroke="var(--info)" strokeWidth="12" 
                strokeDasharray={`${vehicleStroke} ${circumference - vehicleStroke}`}
                strokeDashoffset={-(hardwareStroke + spaceStroke)}
                className="chart-ring"
              />
              {/* Furniture segment */}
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
