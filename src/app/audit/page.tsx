'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  getAudits, 
  saveAudits, 
  getAssets, 
  saveAssets,
  getSession, 
  initializeFirebaseSession,
  logAction, 
  AuditCycle, 
  Asset, 
  UserSession,
  AssetCondition
} from '@/lib/MockData';

export default function AuditPage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [audits, setAudits] = useState<AuditCycle[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  
  // Active selected audit cycle
  const [activeCycle, setActiveCycle] = useState<AuditCycle | null>(null);
  
  // Start new cycle form state
  const [newAuditName, setNewAuditName] = useState('');

  // Discrepancy report states
  const [discrepancies, setDiscrepancies] = useState<{
    missing: Asset[];
    damaged: { asset: Asset; auditedCondition: AssetCondition; notes: string }[];
  }>({ missing: [], damaged: [] });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const current = initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        setSession(current);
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
      const loadedAudits = await getAudits();
      setAudits(loadedAudits);
      
      const loadedAssets = await getAssets();
      setAssets(loadedAssets);

      // Default select active cycle if exists
      const active = loadedAudits.find(a => a.status === 'Active');
      if (active) {
        setActiveCycle(active);
        calculateDiscrepancy(active, loadedAssets);
      }
    })();
    return () => unsubscribe();
  }, []);


  const calculateDiscrepancy = (cycle: AuditCycle, currentAssets: Asset[]) => {
    const missing: Asset[] = [];
    const damaged: { asset: Asset; auditedCondition: AssetCondition; notes: string }[] = [];

    currentAssets.forEach(asset => {
      const auditRecord = cycle.checklist[asset.id];
      if (!auditRecord) {
        // Not audited yet
        missing.push(asset);
      } else {
        if (!auditRecord.verified) {
          missing.push(asset);
        }
        // Check if condition has degraded compared to catalog
        const condSeverity: Record<AssetCondition, number> = { 'New': 4, 'Good': 3, 'Fair': 2, 'Poor': 1 };
        if (condSeverity[auditRecord.condition] < condSeverity[asset.condition]) {
          damaged.push({
            asset,
            auditedCondition: auditRecord.condition,
            notes: auditRecord.notes
          });
        }
      }
    });

    setDiscrepancies({ missing, damaged });
  };

  const handleStartAuditCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuditName) return;

    // Ensure only one active cycle at a time
    const hasActive = audits.some(a => a.status === 'Active');
    if (hasActive) {
      alert('Please complete the current active audit cycle before initiating a new one.');
      return;
    }

    const newCycle: AuditCycle = {
      id: `AUD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      name: newAuditName,
      startDate: new Date().toISOString().split('T')[0],
      status: 'Active',
      checklist: {}
    };

    const updated = [newCycle, ...audits];
    await saveAudits(updated);
    setAudits(updated);
    setActiveCycle(newCycle);
    setNewAuditName('');
    calculateDiscrepancy(newCycle, assets);

    await logAction(session?.name || 'Admin', 'Audit Initialized', `Started new audit cycle: "${newAuditName}".`, 'success');
  };

  const handleAuditItem = async (assetId: string, verified: boolean, condition: AssetCondition, notes: string) => {
    if (!activeCycle) return;

    const updatedChecklist = {
      ...activeCycle.checklist,
      [assetId]: { verified, condition, notes }
    };

    const updatedCycle: AuditCycle = {
      ...activeCycle,
      checklist: updatedChecklist
    };

    const updatedAudits = audits.map(a => a.id === activeCycle.id ? updatedCycle : a);
    await saveAudits(updatedAudits);
    setAudits(updatedAudits);
    setActiveCycle(updatedCycle);
    calculateDiscrepancy(updatedCycle, assets);
  };

  const handleCompleteAuditCycle = async () => {
    if (!activeCycle) return;

    if (!window.confirm('Are you sure you want to mark this audit cycle as Completed? This locks verification records and updates missing asset statuses to "Lost".')) return;

    const updatedCycle: AuditCycle = {
      ...activeCycle,
      status: 'Completed'
    };

    // Update missing assets status to 'Lost' and update condition for audited assets
    const updatedAssets = assets.map(asset => {
      const auditRecord = activeCycle.checklist[asset.id];
      if (auditRecord) {
        if (!auditRecord.verified) {
          return {
            ...asset,
            status: 'Lost' as const,
            notes: auditRecord.notes ? `${auditRecord.notes} (Marked Lost during audit ${activeCycle.id})` : `Marked Lost during audit ${activeCycle.id}`
          };
        } else {
          return {
            ...asset,
            condition: auditRecord.condition,
            notes: auditRecord.notes ? `${auditRecord.notes} (Condition checked in audit ${activeCycle.id})` : asset.notes
          };
        }
      }
      return asset;
    });

    await saveAssets(updatedAssets);
    setAssets(updatedAssets);

    const updatedAudits = audits.map(a => a.id === activeCycle.id ? updatedCycle : a);
    await saveAudits(updatedAudits);
    setAudits(updatedAudits);
    setActiveCycle(updatedCycle);

    await logAction(session?.name || 'Admin', 'Audit Closed', `Completed compliance audit cycle "${activeCycle.name}". Missing assets marked as Lost.`, 'info');
    alert('Audit cycle locked. Affected asset statuses updated in database.');
  };

  if (session?.role === 'Employee' || session?.role === 'Department Head') {
    return (
      <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--danger)' }}>
        <h2>Access Blocked</h2>
        <p>You must possess Administrator or Asset Manager permissions to access the Auditing console.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Compliance Audits</h1>
          <p className="page-subtitle">Initiate compliance verification lists and compile discrepancy reports.</p>
        </div>
      </div>

      <div style={styles.layoutSplit}>
        {/* Left column: Audits listing and forms */}
        <div style={styles.leftCol}>
          {/* Active Cycle Panel */}
          {activeCycle ? (
            <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
              <div style={styles.activeHeader}>
                <div>
                  <span style={styles.badgeActive}>Active Audit</span>
                  <h3 style={styles.cycleTitle}>{activeCycle.name}</h3>
                  <span style={styles.metaText}>Started: {activeCycle.startDate}</span>
                </div>
                <button onClick={handleCompleteAuditCycle} className="btn btn-secondary" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>
                  Complete & Lock
                </button>
              </div>

              {/* Checklist list */}
              <div style={styles.checklistWrapper}>
                <h4 style={styles.sectionSubTitle}>Inventory Checklist</h4>
                <div style={styles.checklistContainer}>
                  {assets.map(asset => {
                    const record = activeCycle.checklist[asset.id];
                    const isVerified = record?.verified || false;
                    const auditedCond = record?.condition || asset.condition;

                    return (
                      <div key={asset.id} style={styles.checklistItem}>
                        <div style={styles.itemMeta}>
                          <strong style={{ color: isVerified ? 'var(--success)' : '#fff' }}>
                            [{asset.id}] {asset.name}
                          </strong>
                          <span style={styles.metaText}>Location: {asset.location} | Book Condition: {asset.condition}</span>
                        </div>

                        {session?.role !== 'Employee' ? (
                          <div style={styles.actionsPanel}>
                            <select 
                              value={auditedCond}
                              onChange={(e) => handleAuditItem(asset.id, isVerified, e.target.value as AssetCondition, record?.notes || '')}
                              className="form-select"
                              style={{ width: '110px', padding: '0.35rem 0.5rem', fontSize: '0.85rem' }}
                            >
                              <option value="New">New</option>
                              <option value="Good">Good</option>
                              <option value="Fair">Fair</option>
                              <option value="Poor">Poor</option>
                            </select>
                            
                            <input 
                              type="text" 
                              placeholder="Add audit notes..." 
                              value={record?.notes || ''}
                              onChange={(e) => handleAuditItem(asset.id, isVerified, auditedCond, e.target.value)}
                              className="form-input"
                              style={{ width: '150px', padding: '0.35rem 0.5rem', fontSize: '0.85rem' }}
                            />

                            <button 
                              onClick={() => handleAuditItem(asset.id, !isVerified, auditedCond, record?.notes || '')}
                              className={`btn ${isVerified ? 'btn-secondary' : 'btn-primary'}`}
                              style={{ padding: '0.35rem 0.8rem', fontSize: '0.85rem' }}
                            >
                              {isVerified ? 'Undo' : 'Verify'}
                            </button>
                          </div>
                        ) : (
                          <span className={`badge ${isVerified ? 'badge-success' : 'badge-danger'}`}>
                            {isVerified ? 'Audited' : 'Pending'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" style={{ marginBottom: '1rem' }}>
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" /><path d="M9 12l2 2 4-4" />
              </svg>
              <p>No active compliance audit cycle found.</p>
            </div>
          )}

          {/* Start New Audit */}
          <div className="glass-card">
            <h3 style={styles.sectionTitle}>Initiate Audit Cycle</h3>
            <form onSubmit={handleStartAuditCycle} style={styles.formRow}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <input 
                  type="text" 
                  placeholder="e.g. Q3 Office Electronics Audit" 
                  value={newAuditName} 
                  onChange={(e) => setNewAuditName(e.target.value)} 
                  className="form-input" 
                  required 
                />
              </div>
              <button type="submit" className="btn btn-primary">Start Cycle</button>
            </form>
          </div>
        </div>

        {/* Right column: Discrepancy Report */}
        <div style={styles.rightCol}>
          <div className="glass-card" style={styles.reportCard}>
            <div style={styles.reportHeader}>
              <h3 style={styles.sectionTitle}>Compliance Discrepancies</h3>
              <span className="badge badge-danger">Live Report</span>
            </div>

            {activeCycle ? (
              <div style={styles.reportContent}>
                {/* Missing assets */}
                <div style={styles.reportSection}>
                  <h4 style={{ ...styles.reportSub, color: 'var(--danger)' }}>
                    Missing Assets ({discrepancies.missing.length})
                  </h4>
                  {discrepancies.missing.length === 0 ? (
                    <p style={styles.emptyText}>All assets checked off.</p>
                  ) : (
                    <div style={styles.reportList}>
                      {discrepancies.missing.map(asset => (
                        <div key={asset.id} style={styles.reportListItem}>
                          <strong>{asset.name}</strong>
                          <span style={styles.metaText}>ID: {asset.id} | Location: {asset.location}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Degraded condition assets */}
                <div style={styles.reportSection}>
                  <h4 style={{ ...styles.reportSub, color: 'var(--warning)' }}>
                    Condition Degradations ({discrepancies.damaged.length})
                  </h4>
                  {discrepancies.damaged.length === 0 ? (
                    <p style={styles.emptyText}>No condition discrepancy logged.</p>
                  ) : (
                    <div style={styles.reportList}>
                      {discrepancies.damaged.map(({ asset, auditedCondition, notes }) => (
                        <div key={asset.id} style={styles.reportListItem}>
                          <strong>{asset.name}</strong>
                          <span style={styles.metaText}>Book Value: {asset.condition} → Audited: {auditedCondition}</span>
                          {notes && <p style={styles.auditorNotes}>Notes: {notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p style={styles.emptyText}>Start an audit cycle to compile compliance discrepancy analytics.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  layoutSplit: {
    display: 'grid',
    gridTemplateColumns: '1.8fr 1.2fr',
    gap: '1.5rem',
    alignItems: 'start',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
  },
  rightCol: {
    position: 'sticky',
    top: '90px',
  },
  sectionTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.2rem',
    fontWeight: '700',
    color: '#fff',
  },
  sectionSubTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: '1rem',
    fontWeight: '600',
    color: '#fff',
    marginBottom: '1rem',
  },
  activeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '1rem',
    marginBottom: '1rem',
  },
  badgeActive: {
    backgroundColor: 'var(--primary-glow)',
    color: 'var(--primary)',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    textTransform: 'uppercase',
  },
  cycleTitle: {
    fontSize: '1.3rem',
    fontWeight: '700',
    color: '#fff',
    margin: '0.25rem 0',
  },
  metaText: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
  checklistWrapper: {
    marginTop: '1rem',
  },
  checklistContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    maxHeight: '400px',
    overflowY: 'auto',
  },
  checklistItem: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-glass)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  itemMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  actionsPanel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  formRow: {
    display: 'flex',
    gap: '0.75rem',
    marginTop: '1rem',
  },
  reportCard: {
    padding: '1.5rem',
  },
  reportHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '1rem',
    marginBottom: '1rem',
  },
  reportContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  reportSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  reportSub: {
    fontSize: '0.9rem',
    fontWeight: '700',
    fontFamily: 'var(--font-display)',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  reportList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  reportListItem: {
    background: 'rgba(255, 255, 255, 0.02)',
    borderRadius: '6px',
    padding: '0.5rem 0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
  },
  auditorNotes: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
    marginTop: '0.2rem',
  },
  emptyText: {
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    fontStyle: 'italic',
  }
};
