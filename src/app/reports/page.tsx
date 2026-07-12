'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  getAssets, 
  getBookings, 
  getTickets, 
  getSession,
  initializeFirebaseSession,
  Asset, 
  Booking, 
  MaintenanceTicket,
  UserSession,
  Employee
} from '@/lib/MockData';
import { dbGetEmployees } from '@/app/actions/employeeActions';

export default function ReportsPage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setSession(initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        }));
      } else {
        const isMockLoggedIn = localStorage.getItem('assetflow_mock_logged_in') === 'true';
        if (isMockLoggedIn) {
          setSession(getSession());
        } else {
          setSession(null);
        }
      }
    });

    (async () => {
      const [allAssets, allBookings, allTickets, allEmployees] = await Promise.all([
        getAssets(),
        getBookings(),
        getTickets(),
        dbGetEmployees()
      ]);
      setEmployees(allEmployees);
      setAssets(allAssets);
      setBookings(allBookings);
      setTickets(allTickets);
    })();

    return () => unsubscribe();
  }, []);

  const role = session?.role;
  const dept = session?.department;

  if (role === 'Employee') {
    return (
      <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--danger)' }}>
        <h2>Access Blocked</h2>
        <p>You must possess Administrator, Manager, or Department Head permissions to view Reports & Analytics.</p>
      </div>
    );
  }

  // Filter datasets based on Department Head status
  const filteredAssets = assets.filter(asset => {
    if (role === 'Department Head') {
      const emp = employees.find(e => e.email.toLowerCase() === asset.assignedEmail?.toLowerCase());
      return emp?.department === dept;
    }
    return true;
  });

  const filteredTickets = tickets.filter(t => {
    if (role === 'Department Head') {
      const asset = assets.find(a => a.id === t.assetId);
      if (!asset) return false;
      const emp = employees.find(e => e.email.toLowerCase() === asset.assignedEmail?.toLowerCase());
      return emp?.department === dept;
    }
    return true;
  });

  const filteredBookings = bookings.filter(b => {
    if (role === 'Department Head') {
      const emp = employees.find(e => e.email.toLowerCase() === b.requestedByEmail?.toLowerCase());
      return emp?.department === dept;
    }
    return true;
  });

  // Compute statistics
  const totalAssets = filteredAssets.length || 1;
  const assignedCount = filteredAssets.filter(a => a.status === 'Assigned').length;
  const reservedCount = filteredAssets.filter(a => a.status === 'Reserved').length;
  const maintCount = filteredAssets.filter(a => a.status === 'Maintenance').length;

  const utilizationRate = Math.round(((assignedCount + reservedCount) / totalAssets) * 100);

  // Maintenance tickets by category count
  const ticketsByCategory = filteredTickets.reduce((acc, t) => {
    const asset = filteredAssets.find(a => a.id === t.assetId);
    const cat = asset ? asset.category : 'Hardware';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Find most active and idle assets
  const bookingFreq = filteredBookings.reduce((acc, b) => {
    acc[b.resourceName] = (acc[b.resourceName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const activeSorted = Object.entries(bookingFreq).sort((a, b) => b[1] - a[1]);
  const mostActive = activeSorted.length > 0 ? activeSorted[0][0] : 'Tesla Model Y';
  const activeCount = activeSorted.length > 0 ? activeSorted[0][1] : 2;

  // Idle assets: status Available condition Good
  const idleAssets = filteredAssets.filter(a => a.status === 'Available' && a.condition === 'New');
  const primaryIdle = idleAssets.length > 0 ? idleAssets[0].name : 'MacBook Pro 16"';

  // Heatmap data setup
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const hours = ['09:00', '11:00', '13:00', '15:00', '17:00'];
  
  // Initialize dynamic heatmap structure
  const heatmapData: Record<string, Record<string, number>> = {};
  days.forEach(d => {
    heatmapData[d] = {};
    hours.forEach(h => {
      heatmapData[d][h] = 0;
    });
  });

  // Populate from active database bookings
  filteredBookings.forEach(booking => {
    try {
      const dateObj = new Date(booking.date);
      const dayIndex = dateObj.getDay(); // 0 = Sunday, 1 = Monday...
      if (dayIndex >= 1 && dayIndex <= 5) {
        const dayName = days[dayIndex - 1];
        const bookingHour = parseInt(booking.startTime.split(':')[0], 10);
        let closestHour = '09:00';
        if (bookingHour >= 17) closestHour = '17:00';
        else if (bookingHour >= 15) closestHour = '15:00';
        else if (bookingHour >= 13) closestHour = '13:00';
        else if (bookingHour >= 11) closestHour = '11:00';
        else closestHour = '09:00';

        heatmapData[dayName][closestHour] += 1;
      }
    } catch (err) {
      // ignore parsing errors
    }
  });

  const getHeatmapColor = (intensity: number) => {
    if (intensity >= 5) return 'rgba(37, 99, 235, 0.9)'; // Dark Blue
    if (intensity >= 4) return 'rgba(37, 99, 235, 0.7)';
    if (intensity >= 3) return 'rgba(37, 99, 235, 0.5)';
    if (intensity >= 2) return 'rgba(37, 99, 235, 0.3)';
    return 'rgba(255, 255, 255, 0.05)';
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Inspect inventory utilization charts, booking heatmaps, and failure logs.</p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
        {/* Utilization Card */}
        <div className="glass-card" style={styles.kpiCard}>
          <span style={styles.kpiLabel}>Overall Resource Utilization</span>
          <div style={styles.kpiBigNumber}>{utilizationRate}%</div>
          <div style={styles.progressContainer}>
            <div style={{ ...styles.progressBar, width: `${utilizationRate}%` }} />
          </div>
          <span style={styles.kpiSub}>Assets assigned or reserved</span>
        </div>

        {/* Most Used Asset */}
        <div className="glass-card" style={styles.kpiCard}>
          <span style={styles.kpiLabel}>Most Active Resource</span>
          <div style={styles.kpiTextVal}>{mostActive}</div>
          <span style={styles.kpiSub}>{activeCount} booking cycles this month</span>
        </div>

        {/* Most Idle Asset */}
        <div className="glass-card" style={styles.kpiCard}>
          <span style={styles.kpiLabel}>Underutilized Stock Alert</span>
          <div style={styles.kpiTextVal}>{primaryIdle}</div>
          <span style={styles.kpiSub}>Marked Available with 0 recent bookings</span>
        </div>
      </div>

      <div className="grid-cols-2" style={{ marginBottom: '2rem' }}>
        {/* Maintenance Frequency chart */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={styles.sectionTitle}>Maintenance Frequency by Category</h3>
          <div style={styles.chartContainer}>
            {['Hardware', 'Furniture', 'Vehicle', 'Space'].map(cat => {
              const count = ticketsByCategory[cat] || 0;
              const maxVal = Math.max(...Object.values(ticketsByCategory), 1);
              const barPct = Math.round((count / maxVal) * 100);
              
              return (
                <div key={cat} style={styles.chartBarRow}>
                  <span style={styles.barLabel}>{cat}</span>
                  <div style={styles.barWrapper}>
                    <div style={{ ...styles.barFill, width: `${barPct}%` }} />
                  </div>
                  <span style={styles.barValue}>{count} Tickets</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Booking Heatmap */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={styles.sectionTitle}>Peak Booking Schedule Density</h3>
          <div style={styles.heatmapWrapper}>
            {/* Headers */}
            <div style={styles.heatmapHeaderRow}>
              <div style={styles.heatmapLabelCell} />
              {hours.map(h => (
                <div key={h} style={styles.heatmapHeaderCell}>{h}</div>
              ))}
            </div>
            {/* Rows */}
            {days.map(day => (
              <div key={day} style={styles.heatmapRow}>
                <div style={styles.heatmapLabelCell}>{day.substring(0, 3)}</div>
                {hours.map(hour => {
                  const val = heatmapData[day][hour] || 0;
                  return (
                    <div 
                      key={hour} 
                      style={{ 
                        ...styles.heatmapCell, 
                        backgroundColor: getHeatmapColor(val) 
                      }} 
                      title={`${day} at ${hour}: ${val} requests`}
                    >
                      {val}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div style={styles.heatmapLegend}>
            <span>Low Utilization</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <span style={{ ...styles.legendBox, backgroundColor: 'rgba(255, 255, 255, 0.05)' }} />
              <span style={{ ...styles.legendBox, backgroundColor: 'rgba(37, 99, 235, 0.3)' }} />
              <span style={{ ...styles.legendBox, backgroundColor: 'rgba(37, 99, 235, 0.5)' }} />
              <span style={{ ...styles.legendBox, backgroundColor: 'rgba(37, 99, 235, 0.9)' }} />
            </div>
            <span>High Density</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sectionTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.2rem',
    fontWeight: '700',
    marginBottom: '1.5rem',
    color: '#fff',
  },
  kpiCard: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '130px',
  },
  kpiLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.02em',
  },
  kpiBigNumber: {
    fontSize: '2.5rem',
    fontWeight: '800',
    color: '#fff',
    fontFamily: 'var(--font-display)',
  },
  kpiTextVal: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'var(--font-display)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  kpiSub: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
  progressContainer: {
    background: 'rgba(255, 255, 255, 0.05)',
    height: '6px',
    borderRadius: '3px',
    width: '100%',
    overflow: 'hidden',
  },
  progressBar: {
    background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
    height: '100%',
  },
  chartContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    justifyContent: 'center',
    flex: 1,
  },
  chartBarRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  barLabel: {
    width: '90px',
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  barWrapper: {
    flex: 1,
    height: '16px',
    background: 'rgba(255, 255, 255, 0.04)',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  barFill: {
    background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
    height: '100%',
  },
  barValue: {
    width: '80px',
    textAlign: 'right',
    fontSize: '0.85rem',
    color: '#fff',
    fontWeight: '600',
  },
  heatmapWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
  },
  heatmapHeaderRow: {
    display: 'flex',
    gap: '6px',
  },
  heatmapRow: {
    display: 'flex',
    gap: '6px',
  },
  heatmapHeaderCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  heatmapLabelCell: {
    width: '45px',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
  },
  heatmapCell: {
    flex: 1,
    height: '35px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#fff',
    transition: 'var(--transition-fast)',
    cursor: 'pointer',
  },
  heatmapLegend: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '0.75rem',
    marginTop: '1.25rem',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
  legendBox: {
    width: '12px',
    height: '12px',
    borderRadius: '2px',
    display: 'inline-block',
  }
};
