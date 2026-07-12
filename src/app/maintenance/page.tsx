'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  getAssets, 
  saveAssets,
  getTickets, 
  saveTickets, 
  getUserRole, 
  logAction,
  Asset, 
  MaintenanceTicket, 
  UserRole 
} from '@/lib/MockData';

function MaintenanceContent() {
  const searchParams = useSearchParams();
  const [role, setRole] = useState<UserRole>('Employee');
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  
  // Modal / Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [reporterName, setReporterName] = useState('');

  // Update Ticket State
  const [selectedTicket, setSelectedTicket] = useState<MaintenanceTicket | null>(null);
  const [updateStatus, setUpdateStatus] = useState<'Open' | 'In Progress' | 'Resolved'>('Open');
  const [costEstimate, setCostEstimate] = useState<number>(0);
  const [ticketNotes, setTicketNotes] = useState('');

  useEffect(() => {
    const activeRole = getUserRole();
    setRole(activeRole);
    setTickets(getTickets());
    
    const loadedAssets = getAssets();
    setAssets(loadedAssets);

    // If redirected from assets page with a preselected asset ID
    const preselectedAsset = searchParams.get('report');
    if (preselectedAsset) {
      setSelectedAssetId(preselectedAsset);
      setReporterName(activeRole === 'Admin' ? 'Administrator' : activeRole === 'Operations' ? 'Ops Manager' : 'Staff Member');
      setIsFormOpen(true);
    }
  }, [searchParams]);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId || !issueDescription || !reporterName) {
      alert('Please fill out all required fields.');
      return;
    }

    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset) return;

    // Create ticket
    const newTicket: MaintenanceTicket = {
      id: `TKT-${Math.floor(3000 + Math.random() * 7000)}`,
      assetId: selectedAssetId,
      assetName: asset.name,
      reportedBy: reporterName,
      reportedDate: new Date().toISOString().split('T')[0],
      issueDescription: issueDescription,
      priority: priority,
      status: 'Open'
    };

    // Update tickets
    const updatedTickets = [...tickets, newTicket];
    saveTickets(updatedTickets);
    setTickets(updatedTickets);

    // Update Asset Status to "Maintenance"
    const updatedAssets = assets.map(a => {
      if (a.id === selectedAssetId) {
        return { ...a, status: 'Maintenance' as const };
      }
      return a;
    });
    saveAssets(updatedAssets);
    setAssets(updatedAssets);

    setIsFormOpen(false);
    setIssueDescription('');
    logAction(reporterName, 'Report Issue', `Reported fault on ${asset.name} (${selectedAssetId}) - status set to Maintenance.`, 'danger');
  };

  const handleUpdateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    const updatedTickets = tickets.map(t => {
      if (t.id === selectedTicket.id) {
        return {
          ...t,
          status: updateStatus,
          costEstimate: costEstimate || undefined,
          notes: ticketNotes,
          completionDate: updateStatus === 'Resolved' ? new Date().toISOString().split('T')[0] : undefined
        };
      }
      return t;
    });
    saveTickets(updatedTickets);
    setTickets(updatedTickets);

    // If resolved, return the asset status back to "Available"
    if (updateStatus === 'Resolved') {
      const updatedAssets = assets.map(a => {
        if (a.id === selectedTicket.assetId) {
          return { ...a, status: 'Available' as const, lastMaintenance: new Date().toISOString().split('T')[0] };
        }
        return a;
      });
      saveAssets(updatedAssets);
      setAssets(updatedAssets);
      logAction(role, 'Issue Resolved', `Maintenance ticket ${selectedTicket.id} resolved. Asset ${selectedTicket.assetId} returned to Available catalog.`, 'success');
    } else {
      logAction(role, 'Ticket Update', `Maintenance ticket ${selectedTicket.id} updated to status "${updateStatus}".`, 'info');
    }

    setSelectedTicket(null);
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Maintenance Tickets</h1>
          <p className="page-subtitle">File fault reports, track repair progress, and log lifecycle audit costs.</p>
        </div>
        <button onClick={() => {
          setSelectedAssetId('');
          setReporterName(role === 'Admin' ? 'Administrator' : role === 'Operations' ? 'Ops Manager' : 'Staff Member');
          setIsFormOpen(true);
        }} className="btn btn-danger">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          Report Fault
        </button>
      </div>

      <div style={styles.layoutSplit}>
        {/* Ticket List */}
        <div className="glass-card" style={styles.listCard}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Asset Target</th>
                  <th>Description</th>
                  <th>Reported By</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No active maintenance tickets logged.
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket) => (
                    <tr 
                      key={ticket.id}
                      onClick={() => {
                        if (role !== 'Employee') {
                          setSelectedTicket(ticket);
                          setUpdateStatus(ticket.status);
                          setCostEstimate(ticket.costEstimate || 0);
                          setTicketNotes(ticket.notes || '');
                        }
                      }}
                      style={{ cursor: role !== 'Employee' ? 'pointer' : 'default', background: selectedTicket?.id === ticket.id ? 'rgba(255,255,255,0.03)' : 'transparent' }}
                    >
                      <td style={{ fontWeight: '700', color: 'var(--danger)' }}>{ticket.id}</td>
                      <td>
                        <div style={styles.tableNameCell}>
                          <span style={styles.tableName}>{ticket.assetName}</span>
                          <span style={styles.tableSub}>ID: {ticket.assetId}</span>
                        </div>
                      </td>
                      <td>
                        <p style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.9rem' }}>
                          {ticket.issueDescription}
                        </p>
                      </td>
                      <td>
                        <div style={styles.tableNameCell}>
                          <span style={styles.tableName}>{ticket.reportedBy}</span>
                          <span style={styles.tableSub}>On {ticket.reportedDate}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${
                          ticket.priority === 'High' ? 'badge-danger' : 
                          ticket.priority === 'Medium' ? 'badge-warning' : 'badge-info'
                        }`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          ticket.status === 'Resolved' ? 'badge-success' : 
                          ticket.status === 'In Progress' ? 'badge-warning' : 'badge-danger'
                        }`}>
                          {ticket.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {role !== 'Employee' ? (
                          <span style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600' }}>Manage</span>
                        ) : (
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Locked</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Update Ticket Sidebar Panel (Admin/Operations) */}
        {role !== 'Employee' && (
          <div className="glass-card" style={styles.updateCard}>
            {selectedTicket ? (
              <form onSubmit={handleUpdateTicket} style={styles.form}>
                <div style={styles.detailHeader}>
                  <span style={{ ...styles.detailCategory, color: 'var(--danger)' }}>Update Ticket Logs</span>
                  <h3 style={styles.detailName}>{selectedTicket.id}</h3>
                  <span style={styles.tableSub}>{selectedTicket.assetName} ({selectedTicket.assetId})</span>
                </div>

                <div className="form-group">
                  <label className="form-label">Update Ticket Status</label>
                  <select 
                    value={updateStatus} 
                    onChange={(e) => setUpdateStatus(e.target.value as any)} 
                    className="form-select"
                  >
                    <option value="Open">Open (Awaiting Technician)</option>
                    <option value="In Progress">In Progress (Diagnostics)</option>
                    <option value="Resolved">Resolved (Back to Catalog)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Repair Cost Estimate ($)</label>
                  <input 
                    type="number" 
                    value={costEstimate} 
                    onChange={(e) => setCostEstimate(parseInt(e.target.value, 10))} 
                    className="form-input" 
                    placeholder="e.g. 150" 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Resolution details / Technician notes</label>
                  <textarea 
                    value={ticketNotes} 
                    onChange={(e) => setTicketNotes(e.target.value)} 
                    className="form-textarea" 
                    placeholder="Describe parts replaced or notes on failure diagnostics..."
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                  Apply Record Update
                </button>
              </form>
            ) : (
              <div style={styles.emptyDetail}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                </svg>
                <p>Select any ticket from the records log list to update repair details, log technician notes, or mark resolved.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Report Issue Modal Overlay */}
      {isFormOpen && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3>Submit Fault & Maintenance Report</h3>
              <button onClick={() => setIsFormOpen(false)} style={styles.modalCloseBtn}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateTicket} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Faulty Asset Target *</label>
                <select 
                  value={selectedAssetId} 
                  onChange={(e) => setSelectedAssetId(e.target.value)} 
                  className="form-select"
                  required
                >
                  <option value="">-- Choose asset from catalog --</option>
                  {assets.filter(a => a.status !== 'Maintenance').map(asset => (
                    <option key={asset.id} value={asset.id}>
                      [{asset.id}] {asset.name} - {asset.location}
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Reported By *</label>
                  <input 
                    type="text" 
                    value={reporterName} 
                    onChange={(e) => setReporterName(e.target.value)} 
                    placeholder="Enter name"
                    className="form-input" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ width: '180px' }}>
                  <label className="form-label">Ticket Priority *</label>
                  <select 
                    value={priority} 
                    onChange={(e) => setPriority(e.target.value as any)} 
                    className="form-select"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Issue Details & Diagnostic Symptoms *</label>
                <textarea 
                  value={issueDescription} 
                  onChange={(e) => setIssueDescription(e.target.value)} 
                  placeholder="Please describe what is broken, error messages displayed, battery swelling, structural cracks, etc."
                  className="form-textarea"
                  required
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setIsFormOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={<div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>Loading Ticket Panel...</div>}>
      <MaintenanceContent />
    </Suspense>
  );
}

const styles: Record<string, React.CSSProperties> = {
  layoutSplit: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '1.5rem',
    alignItems: 'start',
  },
  listCard: {
    padding: '1.25rem',
  },
  updateCard: {
    padding: '1.5rem',
    position: 'sticky',
    top: '90px',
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
  detailHeader: {
    display: 'flex',
    flexDirection: 'column',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '1rem',
    marginBottom: '1rem',
  },
  detailCategory: {
    fontSize: '0.8rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  detailName: {
    fontSize: '1.4rem',
    fontWeight: '700',
    color: '#fff',
    margin: '0.25rem 0',
  },
  emptyDetail: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '3rem 1.5rem',
    color: 'var(--text-muted)',
    gap: '1rem',
    fontSize: '0.9rem',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    backdropFilter: 'blur(4px)',
    zIndex: 2000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.5rem',
  },
  modalContent: {
    width: '100%',
    maxWidth: '600px',
    padding: '2rem',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '0.75rem',
  },
  modalCloseBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '0.25rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  formRow: {
    display: 'flex',
    gap: '1rem',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '1rem',
    marginTop: '1.5rem',
    borderTop: '1px solid var(--border-glass)',
    paddingTop: '1rem',
  }
};
