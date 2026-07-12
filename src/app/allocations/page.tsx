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
  UserSession,
  Employee
} from '@/lib/MockData';
import { dbGetEmployees } from '@/app/actions/employeeActions';
import { 
  dbGetTransferRequests, 
  dbCreateTransferRequest, 
  dbUpdateTransferRequestStatus,
  TransferRequest
} from '@/app/actions/transferActions';

export default function AllocationsPage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [quotaLimit, setQuotaLimit] = useState(3);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [transferRequests, setTransferRequests] = useState<TransferRequest[]>([]);

  // Forms state
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [custodianName, setCustodianName] = useState('');
  const [custodianEmail, setCustodianEmail] = useState('');
  const [transferTargetEmail, setTransferTargetEmail] = useState('');
  const [transferTargetName, setTransferTargetName] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');

  // Tab control
  const [activeTab, setActiveTab] = useState<'assign' | 'transfer'>('assign');

  const loadTransferRequests = () => {
    dbGetTransferRequests().then(setTransferRequests);
  };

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

    getAssets().then(setAssets);
    getOrg().then(orgConfig => setQuotaLimit(orgConfig.allocationLimit));
    dbGetEmployees().then(setEmployees);
    loadTransferRequests();
    return () => unsubscribe();
  }, []);


  const calculateUserAllocationCount = (email: string) => {
    return assets.filter(a => a.status === 'Assigned' && a.assignedEmail?.toLowerCase() === email.toLowerCase()).length;
  };

  const handleAssign = async (e: React.FormEvent) => {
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
          assignedEmail: custodianEmail,
          expectedReturnDate: expectedReturnDate || undefined
        };
      }
      return a;
    });

    await saveAssets(updated);
    setAssets(updated);
    setSelectedAssetId('');
    setCustodianName('');
    setCustodianEmail('');
    setExpectedReturnDate('');

    await logAction(session?.name || 'Admin', 'Asset Allocation', `Assigned ${asset.name} (${asset.id}) to ${custodianName}.`, 'success');
    alert('Asset successfully assigned to custodian!');
  };

  const handleCreateTransferRequest = async () => {
    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset) return;
    if (!custodianEmail || !custodianName) {
      alert("Please select a custodian first.");
      return;
    }
    const req: TransferRequest = {
      id: `TRF-${Math.floor(1000 + Math.random() * 9000)}`,
      assetId: asset.id,
      assetName: asset.name,
      currentHolderEmail: asset.assignedEmail || 'unknown@company.com',
      targetHolderEmail: custodianEmail,
      targetHolderName: custodianName,
      status: 'Pending',
      requestDate: new Date().toISOString().split('T')[0]
    };
    await dbCreateTransferRequest(req);
    await logAction(session?.name || 'User', 'Transfer Requested', `Requested custody of ${asset.name} (${asset.id}) from ${asset.assignedTo} to ${custodianName}.`, 'info');
    alert("Custody Transfer Request submitted successfully!");
    setSelectedAssetId('');
    setCustodianEmail('');
    setCustodianName('');
    loadTransferRequests();
  };

  const handleApproveTransferRequest = async (req: TransferRequest) => {
    const targetCount = calculateUserAllocationCount(req.targetHolderEmail);
    if (targetCount >= quotaLimit) {
      alert(`Approval Blocked: Target Custodian "${req.targetHolderName}" has reached the maximum quota of ${quotaLimit} assets.`);
      return;
    }

    const updated = assets.map(a => {
      if (a.id === req.assetId) {
        return {
          ...a,
          status: 'Assigned' as const,
          assignedTo: req.targetHolderName,
          assignedEmail: req.targetHolderEmail,
          expectedReturnDate: undefined
        };
      }
      return a;
    });
    await saveAssets(updated);
    setAssets(updated);

    await dbUpdateTransferRequestStatus(req.id, 'Approved');
    await logAction(session?.name || 'Admin', 'Transfer Approved', `Approved custody transfer of asset ${req.assetId} to ${req.targetHolderName}.`, 'success');
    alert("Transfer Request Approved!");
    loadTransferRequests();
  };

  const handleRejectTransferRequest = async (reqId: string, assetName: string) => {
    await dbUpdateTransferRequestStatus(reqId, 'Rejected');
    await logAction(session?.name || 'Admin', 'Transfer Rejected', `Rejected custody transfer of ${assetName}.`, 'warning');
    alert("Transfer Request Rejected.");
    loadTransferRequests();
  };

  const handleTransfer = async (e: React.FormEvent) => {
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

    await saveAssets(updated);
    setAssets(updated);
    setSelectedAssetId('');
    setTransferTargetName('');
    setTransferTargetEmail('');

    await logAction(session?.name || 'Admin', 'Custody Transfer', `Transferred custody of ${asset.name} from ${originalCustodian} to ${transferTargetName}.`, 'info');
    alert('Custody transferred successfully!');
  };

  const handleReturnAsset = async (id: string) => {
    const asset = assets.find(a => a.id === id);
    if (!asset) return;

    const notes = window.prompt(`Confirm return of ${asset.name}. Enter condition check-in notes:`, "Returned in good condition.");
    if (notes === null) return;

    const updated = assets.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: 'Available' as const,
          assignedTo: undefined,
          assignedEmail: undefined,
          expectedReturnDate: undefined,
          notes: notes ? `${notes} (Last returned on ${new Date().toISOString().split('T')[0]})` : a.notes
        };
      }
      return a;
    });

    await saveAssets(updated);
    setAssets(updated);
    await logAction(session?.name || 'Admin', 'Inventory Return', `Returned ${asset.name} (${asset.id}) back to storage with notes: ${notes}.`, 'warning');
  };

  const assignedAssets = assets.filter(a => a.status === 'Assigned');
  const availableAssets = assets.filter(a => a.status === 'Available');
  const listableAssets = assets.filter(a => a.status === 'Available' || a.status === 'Assigned');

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
          {session?.role !== 'Operations' ? (
            <div style={{ padding: '2rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" /><path d="M12 16v-4" /><path d="M12 8h.01" />
              </svg>
              <h3 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: '700', margin: 0 }}>View-Only Desk</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.5' }}>
                You have view-only privileges for the allocations logs. New asset assignments and custody transfers are managed by Operations.
              </p>
            </div>
          ) : (
            <>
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
                    <label className="form-label">Select Asset *</label>
                    <select 
                      value={selectedAssetId} 
                      onChange={(e) => setSelectedAssetId(e.target.value)} 
                      className="form-select"
                      required
                    >
                      <option value="">-- Choose Hardware / Device --</option>
                      {listableAssets.map(a => (
                        <option key={a.id} value={a.id}>
                          [{a.id}] {a.name} ({a.status === 'Available' ? 'Available' : `Held by: ${a.assignedTo}`})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedAssetId && assets.find(a => a.id === selectedAssetId)?.status === 'Assigned' && (
                    <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '0.5rem', background: 'rgba(239, 68, 68, 0.08)', padding: '0.75rem', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                      ⚠️ This asset is currently held by <strong>{assets.find(a => a.id === selectedAssetId)?.assignedTo}</strong> ({assets.find(a => a.id === selectedAssetId)?.assignedEmail}). You cannot assign it directly. Please click "Request Custody Transfer" below to submit a transfer request.
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Assign Custodian *</label>
                    <select 
                      value={custodianEmail} 
                      onChange={(e) => {
                        const emp = employees.find(emp => emp.email === e.target.value);
                        if (emp) {
                          setCustodianEmail(emp.email);
                          setCustodianName(emp.name);
                        } else {
                          setCustodianEmail('');
                          setCustodianName('');
                        }
                      }} 
                      className="form-select"
                      required
                    >
                      <option value="">-- Choose Employee --</option>
                      {employees.filter(emp => emp.status === 'Active').map(emp => (
                        <option key={emp.email} value={emp.email}>{emp.name} ({emp.email}) - {emp.department}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Expected Return Date (Optional)</label>
                    <input 
                      type="date" 
                      value={expectedReturnDate} 
                      onChange={(e) => setExpectedReturnDate(e.target.value)} 
                      className="form-input" 
                    />
                  </div>

                  {selectedAssetId && assets.find(a => a.id === selectedAssetId)?.status === 'Assigned' ? (
                    <button type="button" onClick={handleCreateTransferRequest} className="btn btn-warning">
                      Request Custody Transfer
                    </button>
                  ) : (
                    <button type="submit" className="btn btn-primary">
                      Issue Hardware Allocation
                    </button>
                  )}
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

                  <div className="form-group">
                    <label className="form-label">Transfer Target Custodian *</label>
                    <select 
                      value={transferTargetEmail} 
                      onChange={(e) => {
                        const emp = employees.find(emp => emp.email === e.target.value);
                        if (emp) {
                          setTransferTargetEmail(emp.email);
                          setTransferTargetName(emp.name);
                        } else {
                          setTransferTargetEmail('');
                          setTransferTargetName('');
                        }
                      }} 
                      className="form-select"
                      required
                    >
                      <option value="">-- Choose Employee --</option>
                      {employees.filter(emp => emp.status === 'Active').map(emp => (
                        <option key={emp.email} value={emp.email}>{emp.name} ({emp.email}) - {emp.department}</option>
                      ))}
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary">
                    Execute Custody Transfer
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {/* Current Allocations List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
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

          <div className="glass-card">
            <h3 style={styles.cardHeader}>Pending Custody Transfer Requests</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Current Holder</th>
                    <th>Requester</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transferRequests.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No pending transfer requests found.
                      </td>
                    </tr>
                  ) : (
                    transferRequests.map(req => (
                      <tr key={req.id}>
                        <td>
                          <div style={styles.tableNameCell}>
                            <span style={styles.tableName}>{req.assetName}</span>
                            <span style={styles.tableSub}>ID: {req.assetId}</span>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>{req.currentHolderEmail}</td>
                        <td>
                          <div style={styles.tableNameCell}>
                            <span style={styles.tableName}>{req.targetHolderName}</span>
                            <span style={styles.tableSub}>{req.targetHolderEmail}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${
                            req.status === 'Approved' ? 'badge-success' : 
                            req.status === 'Pending' ? 'badge-warning' : 'badge-danger'
                          }`}>
                            {req.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {req.status === 'Pending' && (session?.role === 'Operations' || session?.role === 'Department Head') && (
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                              <button onClick={() => handleApproveTransferRequest(req)} className="btn btn-small btn-success">
                                Approve
                              </button>
                              <button onClick={() => handleRejectTransferRequest(req.id, req.assetName)} className="btn btn-small btn-danger">
                                Reject
                              </button>
                            </div>
                          )}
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
