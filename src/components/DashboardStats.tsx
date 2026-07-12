'use client';

import React from 'react';
import { Asset, Booking, MaintenanceTicket } from '@/lib/MockData';

interface DashboardStatsProps {
  assets: Asset[];
  bookings: Booking[];
  tickets: MaintenanceTicket[];
}

export default function DashboardStats({ assets, bookings, tickets }: DashboardStatsProps) {
  const totalAssets = assets.length;
  const activeBookings = bookings.filter(b => b.status === 'Approved').length;
  const pendingBookings = bookings.filter(b => b.status === 'Pending').length;
  const activeTickets = tickets.filter(t => t.status !== 'Resolved').length;

  const cardData = [
    {
      title: 'Total Assets',
      value: totalAssets,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      ),
      glowColor: 'var(--primary-glow)',
      desc: 'Physical catalog inventory items'
    },
    {
      title: 'Active Bookings',
      value: activeBookings,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
      glowColor: 'var(--success-glow)',
      desc: 'Active resource allocations'
    },
    {
      title: 'Pending Approvals',
      value: pendingBookings,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
      glowColor: 'var(--warning-glow)',
      desc: 'Bookings awaiting manager review'
    },
    {
      title: 'Maintenance Issues',
      value: activeTickets,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      ),
      glowColor: 'var(--danger-glow)',
      desc: 'Broken or faulty asset tickets'
    }
  ];

  return (
    <div className="grid-cols-4" style={{ marginBottom: '2rem' }}>
      {cardData.map((card, idx) => (
        <div 
          key={idx} 
          className="glass-card" 
          style={{
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Subtle background glow indicator */}
          <div 
            style={{
              position: 'absolute',
              top: '-20px',
              right: '-20px',
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: card.glowColor,
              filter: 'blur(30px)',
              pointerEvents: 'none',
            }} 
          />
          
          <div style={styles.cardHeader}>
            <span style={styles.cardTitle}>{card.title}</span>
            <div style={styles.cardIcon}>{card.icon}</div>
          </div>
          
          <div style={styles.cardBody}>
            <div style={styles.cardValue}>{card.value}</div>
            <div style={styles.cardDesc}>{card.desc}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  cardTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  cardIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-glass)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  cardValue: {
    fontSize: '2.5rem',
    fontWeight: '800',
    fontFamily: 'var(--font-display)',
    color: '#fff',
    lineHeight: '1',
  },
  cardDesc: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
};
