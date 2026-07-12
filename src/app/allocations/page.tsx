'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  getAssets, 
  saveAssets, 
  getOrg, 
  getSession, 
  initializeFirebaseSession,
  logAction, 
  Asset, 
  UserSession 
} from '@/lib/MockData';

export default function AllocationsPage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [quotaLimit, setQuotaLimit] = useState(3);

  // Forms state
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [custodianName, setCustodianName] = useState('');
  const [custodianEmail, setCustodianEmail] = useState('');
  const [transferTargetEmail, setTransferTargetEmail] = useState('');
  const [transferTargetName, setTransferTargetName] = useState('');

  // Tab control
  const [activeTab, setActiveTab] = useState<'assign' | 'transfer'>('assign');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const current = initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        setSession(current);
      } else {
        setSession(null);
      }
    });

    setAssets(getAssets());
    setQuotaLimit(getOrg().allocationLimit);
    return () => unsubscribe();
  }, []);


  const calculateUserAllocationCount = (email: string) => {
    return assets.filter(a => a.status === 'Assigned' && a.assignedEmail?.toLowerCase() === email.toLowerCase()).length;
  };

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAssetId || !custodianName || !custodianEmail) {
      alert('Please fill out all required fields.');
      return;
    }

    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset) return;

    // Blocker: Ensure asset is available
    if (asset.status !== 'Available') {
      alert(`Allocation Blocked: Asset "${asset.name}" is currently "${asset.status}" and cannot be assigned.`);
      return;
    }

    // Blocker: Check Quota Limit (Double Allocation / Over allocation block)
    const currentCount = calculateUserAllocationCount(custodianEmail);
    if (currentCount >= quotaLimit) {
      alert(`Allocation Blocked: "${custodianName}" (${custodianEmail}) has reached the maximum quota of ${quotaLimit} active assets. Please transfer or return an asset first.`);
      return;
    }

    // Update Asset
    const updated = assets.map(a => {
      if (a.id === selectedAssetId) {
        return {
          ...a,
          status: 'Assigned' as const,
          assignedTo: custodianName,
          assignedEmail: custodianEmail
        };
      }
      return a;
    });

    saveAssets(updated);
    setAssets(updated);
    setSelectedAssetId('');
    setCustodianName('');
    setCustodianEmail('');

    logAction(session?.name || 'Admin', 'Asset Allocation', `Assigned ${asset.name} (${asset.id}) to ${custodianName}.`, 'success');
    alert('Asset successfully assigned to custodian!');
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAssetId || !transferTargetName || !transferTargetEmail) {
      alert('Please fill out all fields.');
      return;
    }

    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset) return;

    // Blocker: Ensure asset is currently assigned
    if (asset.status !== 'Assigned') {
      alert(`Transfer Blocked: Only currently Assigned assets can be transferred.`);
      return;
    }

    // Blocker: Check Quota Limit of target
    const currentCount = calculateUserAllocationCount(transferTargetEmail);
    if (currentCount >= quotaLimit) {
      alert(`Transfer Blocked: Target Custodian "${transferTargetName}" has reached the quota limit of ${quotaLimit} assets.`);
      return;
    }

    const originalCustodian = asset.assignedTo || 'Previous Owner';

    // Update Asset
    const updated = assets.map(a => {
      if (a.id === selectedAssetId) {
        return {
          ...a,
          assignedTo: transferTargetName,
          assignedEmail: transferTargetEmail
        };
      }
      return a;
    });

    saveAssets(updated);
    setAssets(updated);
    setSelectedAssetId('');
    setTransferTargetName('');
    setTransferTargetEmail('');

    logAction(session?.name || 'Admin', 'Custody Transfer', `Transferred custody of ${asset.name} from ${originalCustodian} to ${transferTargetName}.`, 'info');
    alert('Custody transferred successfully!');
  };

  const handleReturnAsset = (id: string) => {
    const asset = assets.find(a => a.id === id);
    if (!asset) return;

    if (!window.confirm(`Confirm return of ${asset.name} to the active inventory?`)) return;

    const updated = assets.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: 'Available' as const,
          assignedTo: undefined,
          assignedEmail: undefined
        };
      }
      return a;
    });

    saveAssets(updated);
    setAssets(updated);
    logAction(session?.name || 'Admin', 'Inventory Return', `Returned ${asset.name} (${asset.id}) back to storage.`, 'warning');
  };

  const assignedAssets = assets.filter(a => a.status === 'Assigned');
  const availableAssets = assets.filter(a => a.status === 'Available');

  if (session?.role === 'Employee') {
    return (
      <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--danger)' }}>
        <h2>Access Blocked</h2>
        <p>You must possess Administrator or Operations Manager permissions to allocate resources.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Custody Allocations & Transfers</h1>
          <p className="page-subtitle">Assign physical hardware, manage corporate allocations, and execute custody transfers.</p>
        </div>
      </div>

      <div style={styles.layoutSplit}>
        {/* Forms Card */}
        <div className="glass-card">
          <div style={styles.tabHeader}>
            <button 
              onClick={() => { setActiveTab('assign'); setSelectedAssetId(''); }} 
              style={activeTab === 'assign' ? { ...styles.tabBtn, ...styles.tabBtnActive } : styles.tabBtn}
            >
              New Allocation
            </button>
            <button 
              onClick={() => { setActiveTab('transfer'); setSelectedAssetId(''); }} 
              style={activeTab === 'transfer' ? { ...styles.tabBtn, ...styles.tabBtnActive } : styles.tabBtn}
            >
              Custody Transfer
            </button>
          </div>

          {activeTab === 'assign' ? (
            <form onSubmit={handleAssign} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Select Available Asset *</label>
                <select 
                  value={selectedAssetId} 
                  onChange={(e) => setSelectedAssetId(e.target.value)} 
                  className="form-select"
                  required
                >
                  <option value="">-- Choose Hardware / Device --</option>
                  {availableAssets.map(a => (
                    <option key={a.id} value={a.id}>
                      [{a.id}] {a.name} ({a.location})
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Custodian Name *</label>
                  <input 
                    type="text" 
                    placeholder="Enter name"
                    value={custodianName} 
                    onChange={(e) => setCustodianName(e.target.value)} 
                    className="form-input" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Custodian Email *</label>
                  <input 
                    type="email" 
                    placeholder="name@company.com"
                    value={custodianEmail} 
                    onChange={(e) => setCustodianEmail(e.target.value)} 
                    className="form-input" 
                    required 
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary">
                Issue Hardware Allocation
              </button>
            </form>
          ) : (
            <form onSubmit={handleTransfer} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Select Assigned Asset *</label>
                <select 
                  value={selectedAssetId} 
                  onChange={(e) => setSelectedAssetId(e.target.value)} 
                  className="form-select"
                  required
                >
                  <option value="">-- Choose Currently Assigned Item --</option>
                  {assignedAssets.map(a => (
                    <option key={a.id} value={a.id}>
                      [{a.id}] {a.name} (Held by: {a.assignedTo})
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Target Custodian Name *</label>
                  <input 
                    type="text" 
                    placeholder="Enter new owner"
                    value={transferTargetName} 
                    onChange={(e) => setTransferTargetName(e.target.value)} 
                    className="form-input" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Target Custodian Email *</label>
                  <input 
                    type="email" 
                    placeholder="new.owner@company.com"
                    value={transferTargetEmail} 
                    onChange={(e) => setTransferTargetEmail(e.target.value)} 
                    className="form-input" 
                    required 
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary">
                Execute Custody Transfer
              </button>
            </form>
          )}
        </div>

        {/* Current Allocations List */}
        <div className="glass-card">
          <h3 style={styles.cardHeader}>Current Active Custody Records</h3>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Custodian</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignedAssets.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No active custody records found.
                    </td>
                  </tr>
                ) : (
                  assignedAssets.map(asset => (
                    <tr key={asset.id}>
                      <td>
                        <div style={styles.tableNameCell}>
                          <span style={styles.tableName}>{asset.name}</span>
                          <span style={styles.tableSub}>ID: {asset.id} | Serial: {asset.serialNumber}</span>
                        </div>
                      </td>
                      <td>
                        <div style={styles.tableNameCell}>
                          <span style={styles.tableName}>{asset.assignedTo}</span>
                          <span style={styles.tableSub}>{asset.assignedEmail}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button onClick={() => handleReturnAsset(asset.id)} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                          Return to Depot
                        </button>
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
  layoutSplit: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1.5rem',
    alignItems: 'start',
  },
  cardHeader: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.2rem',
    fontWeight: '700',
    marginBottom: '1.5rem',
    color: '#fff',
  },
  tabHeader: {
    display: 'flex',
    gap: '1rem',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '0.75rem',
    marginBottom: '1.5rem',
  },
  tabBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    fontSize: '0.95rem',
    cursor: 'pointer',
    padding: '0.5rem 0.75rem',
    borderRadius: '6px',
    transition: 'var(--transition-fast)',
  },
  tabBtnActive: {
    color: '#fff',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-glass)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  formRow: {
    display: 'flex',
    gap: '1rem',
  },
  tableNameCell: {
    display: 'flex',
    flexDirection: 'column',
  },
  tableName: {
    fontWeight: '600',
    color: '#fff',
  },
  tableSub: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
};
