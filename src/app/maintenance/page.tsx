'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  getAssets, 
  saveAssets,
  getTickets, 
  saveTickets, 
  getSession, 
  initializeFirebaseSession,
  logAction,
  Asset, 
  MaintenanceTicket, 
  UserSession 
} from '@/lib/MockData';

export default function MaintenanceKanban() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  // Create issue form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');

  // Update ticket cost / notes state
  const [editingTicket, setEditingTicket] = useState<MaintenanceTicket | null>(null);
  const [costInput, setCostInput] = useState(0);
  const [notesInput, setNotesInput] = useState('');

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

    getTickets().then(setTickets);
    getAssets().then(setAssets);
    return () => unsubscribe();
  }, []);


  const moveTicketStatus = async (ticketId: string, newStatus: MaintenanceTicket['status'], techName?: string) => {
    const updatedTickets = tickets.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: newStatus,
          technician: techName || t.technician,
          completionDate: newStatus === 'Resolved' ? new Date().toISOString().split('T')[0] : t.completionDate
        };
      }
      return t;
    });

    await saveTickets(updatedTickets);
    setTickets(updatedTickets);

    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    if (newStatus === 'Approved') {
      // Flip asset status to Maintenance on approval
      const updatedAssets = assets.map(a => {
        if (a.id === ticket.assetId) {
          return {
            ...a,
            status: 'Maintenance' as const
          };
        }
        return a;
      });
      await saveAssets(updatedAssets);
      setAssets(updatedAssets);
      await logAction(session?.name || 'Asset Manager', 'Ticket Approved', `Approved maintenance request for ${ticket.assetName}. Asset is now in Maintenance.`, 'warning');
    } else if (newStatus === 'Rejected') {
      await logAction(session?.name || 'Asset Manager', 'Ticket Rejected', `Rejected maintenance request for ${ticket.assetName}.`, 'danger');
    } else if (newStatus === 'In Progress' && techName) {
      await logAction(session?.name || 'Asset Manager', 'Technician Assigned', `Assigned technician ${techName} to ticket ${ticket.id}.`, 'info');
    } else if (newStatus === 'Resolved') {
      // Revert asset back to Available in inventory
      const updatedAssets = assets.map(a => {
        if (a.id === ticket.assetId) {
          return {
            ...a,
            status: 'Available' as const,
            lastMaintenance: new Date().toISOString().split('T')[0]
          };
        }
        return a;
      });
      await saveAssets(updatedAssets);
      setAssets(updatedAssets);
      await logAction(session?.name || 'Technician', 'Ticket Resolved', `Maintenance ticket ${ticket.id} resolved. ${ticket.assetName} returned to active inventory.`, 'success');
    } else {
      await logAction(session?.name || 'Technician', 'Ticket Shift', `Moved ticket ${ticket.id} to status: ${newStatus}.`, 'info');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId || !issueDescription) {
      alert('Please fill out all fields.');
      return;
    }

    const asset = assets.find(a => a.id === selectedAssetId);
    if (!asset) return;

    const newTicket: MaintenanceTicket = {
      id: `TKT-${Math.floor(3000 + Math.random() * 7000)}`,
      assetId: selectedAssetId,
      assetName: asset.name,
      reportedBy: session?.name || 'Staff Member',
      reportedDate: new Date().toISOString().split('T')[0],
      issueDescription: issueDescription,
      priority: priority,
      status: 'Pending'
    };

    const updatedTickets = [...tickets, newTicket];
    await saveTickets(updatedTickets);
    setTickets(updatedTickets);

    setIsFormOpen(false);
    setSelectedAssetId('');
    setIssueDescription('');
    
    await logAction(session?.name || 'Staff', 'Issue Reported', `Filed pending maintenance ticket for ${asset.name} (${selectedAssetId}).`, 'danger');
  };

  const handleSaveLogs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicket) return;

    const updated = tickets.map(t => {
      if (t.id === editingTicket.id) {
        return {
          ...t,
          costEstimate: costInput,
          notes: notesInput
        };
      }
      return t;
    });

    await saveTickets(updated);
    setTickets(updated);
    setEditingTicket(null);
    await logAction(session?.name || 'Admin', 'Ticket Updates Logged', `Logged cost estimate ($${costInput}) for maintenance ticket ${editingTicket.id}.`, 'info');
  };

  const openLogModal = (ticket: MaintenanceTicket) => {
    setEditingTicket(ticket);
    setCostInput(ticket.costEstimate || 0);
    setNotesInput(ticket.notes || '');
  };

  const handleAssignTechnician = async (ticketId: string) => {
    const tech = window.prompt("Enter technician name/agency to assign:");
    if (!tech) return;
    await moveTicketStatus(ticketId, 'In Progress', tech);
  };

  // Filter columns
  const pendingTickets = tickets.filter(t => t.status === 'Pending');
  const approvedTickets = tickets.filter(t => t.status === 'Approved');
  const inProgressTickets = tickets.filter(t => t.status === 'In Progress');
  const resolvedTickets = tickets.filter(t => t.status === 'Resolved');

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Maintenance Workflow Kanban</h1>
          <p className="page-subtitle">File repair requests and manage technician lifecycle columns.</p>
        </div>
        <button onClick={() => setIsFormOpen(true)} className="btn btn-danger">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          File Fault Report
        </button>
      </div>

      {/* Kanban Board Layout */}
      <div style={{ ...styles.board, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.25rem' }}>
        
        {/* COLUMN 1: PENDING (Awaiting Approval) */}
        <div style={styles.column}>
          <div style={{ ...styles.columnHeader, borderTopColor: 'var(--danger)' }}>
            <span style={styles.columnTitle}>Awaiting Approval</span>
            <span style={styles.columnBadge}>{pendingTickets.length}</span>
          </div>
          <div style={styles.cardContainer}>
            {pendingTickets.map(ticket => (
              <div key={ticket.id} className="glass-card" style={styles.ticketCard}>
                <div style={styles.ticketMeta}>
                  <span style={{ color: 'var(--danger)', fontWeight: '700' }}>{ticket.id}</span>
                  <span className={`badge ${ticket.priority === 'High' ? 'badge-danger' : ticket.priority === 'Medium' ? 'badge-warning' : 'badge-info'}`}>
                    {ticket.priority}
                  </span>
                </div>
                <strong style={styles.ticketName}>{ticket.assetName}</strong>
                <p style={styles.ticketDesc}>{ticket.issueDescription}</p>
                <div style={styles.ticketReporter}>
                  <span>Reported by: <strong>{ticket.reportedBy}</strong></span>
                  <span>Date: {ticket.reportedDate}</span>
                </div>
                
                {session?.role === 'Operations' && (
                  <div style={{ ...styles.cardActions, gap: '0.4rem', marginTop: '1rem' }}>
                    <button onClick={() => moveTicketStatus(ticket.id, 'Approved')} className="btn btn-small btn-success" style={{ flex: 1 }}>
                      Approve
                    </button>
                    <button onClick={() => moveTicketStatus(ticket.id, 'Rejected')} className="btn btn-small btn-danger" style={{ flex: 1 }}>
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* COLUMN 2: APPROVED (Awaiting Assignment) */}
        <div style={styles.column}>
          <div style={{ ...styles.columnHeader, borderTopColor: 'var(--info)' }}>
            <span style={styles.columnTitle}>Awaiting Assignment</span>
            <span style={styles.columnBadge}>{approvedTickets.length}</span>
          </div>
          <div style={styles.cardContainer}>
            {approvedTickets.map(ticket => (
              <div key={ticket.id} className="glass-card" style={styles.ticketCard}>
                <div style={styles.ticketMeta}>
                  <span style={{ color: 'var(--info)', fontWeight: '700' }}>{ticket.id}</span>
                  <span className={`badge ${ticket.priority === 'High' ? 'badge-danger' : ticket.priority === 'Medium' ? 'badge-warning' : 'badge-info'}`}>
                    {ticket.priority}
                  </span>
                </div>
                <strong style={styles.ticketName}>{ticket.assetName}</strong>
                <p style={styles.ticketDesc}>{ticket.issueDescription}</p>
                <div style={styles.ticketReporter}>
                  <span>Reported by: <strong>{ticket.reportedBy}</strong></span>
                  <span>Date: {ticket.reportedDate}</span>
                </div>
                
                {session?.role === 'Operations' && (
                  <div style={{ ...styles.cardActions, marginTop: '1rem' }}>
                    <button onClick={() => handleAssignTechnician(ticket.id)} className="btn btn-small btn-primary" style={{ width: '100%' }}>
                      Assign Technician
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* COLUMN 3: IN PROGRESS (Active repairs) */}
        <div style={styles.column}>
          <div style={{ ...styles.columnHeader, borderTopColor: 'var(--warning)' }}>
            <span style={styles.columnTitle}>Under Active Repair</span>
            <span style={styles.columnBadge}>{inProgressTickets.length}</span>
          </div>
          <div style={styles.cardContainer}>
            {inProgressTickets.map(ticket => (
              <div key={ticket.id} className="glass-card" style={styles.ticketCard}>
                <div style={styles.ticketMeta}>
                  <span style={{ color: 'var(--warning)', fontWeight: '700' }}>{ticket.id}</span>
                  <span className={`badge ${ticket.priority === 'High' ? 'badge-danger' : ticket.priority === 'Medium' ? 'badge-warning' : 'badge-info'}`}>
                    {ticket.priority}
                  </span>
                </div>
                <strong style={styles.ticketName}>{ticket.assetName}</strong>
                <p style={styles.ticketDesc}>{ticket.issueDescription}</p>
                {ticket.technician && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    🔧 Technician: <strong>{ticket.technician}</strong>
                  </div>
                )}
                {ticket.costEstimate !== undefined && (
                  <span style={styles.costTag}>Cost Est: ${ticket.costEstimate}</span>
                )}
                <div style={styles.ticketReporter}>
                  <span>Reported by: <strong>{ticket.reportedBy}</strong></span>
                  <span>Date: {ticket.reportedDate}</span>
                </div>
                
                {session?.role === 'Operations' && (
                  <div style={styles.cardActions}>
                    <button onClick={() => openLogModal(ticket)} style={styles.logBtn}>Log Maint.</button>
                    <button onClick={() => moveTicketStatus(ticket.id, 'Resolved')} style={styles.actionBtn}>
                      Mark Resolved
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* COLUMN 4: RESOLVED */}
        <div style={styles.column}>
          <div style={{ ...styles.columnHeader, borderTopColor: 'var(--success)' }}>
            <span style={styles.columnTitle}>Completed & Restored</span>
            <span style={styles.columnBadge}>{resolvedTickets.length}</span>
          </div>
          <div style={styles.cardContainer}>
            {resolvedTickets.map(ticket => (
              <div key={ticket.id} className="glass-card" style={{ ...styles.ticketCard, opacity: 0.85 }}>
                <div style={styles.ticketMeta}>
                  <span style={{ color: 'var(--success)', fontWeight: '700' }}>{ticket.id}</span>
                  <span className="badge badge-success">Resolved</span>
                </div>
                <strong style={styles.ticketName}>{ticket.assetName}</strong>
                <p style={styles.ticketDesc}>{ticket.issueDescription}</p>
                {ticket.technician && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Technician: {ticket.technician}
                  </div>
                )}
                <div style={styles.ticketReporter}>
                  <span>Resolved Cost: <strong>${ticket.costEstimate || 0}</strong></span>
                  <span>Completed: {ticket.completionDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Report Modal */}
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
                  <option value="">-- Choose asset from inventory --</option>
                  {assets.filter(a => a.status !== 'Maintenance').map(asset => (
                    <option key={asset.id} value={asset.id}>
                      [{asset.id}] {asset.name} - {asset.location}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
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

              <div className="form-group">
                <label className="form-label">Issue Details & Symptoms *</label>
                <textarea 
                  value={issueDescription} 
                  onChange={(e) => setIssueDescription(e.target.value)} 
                  placeholder="Describe failure details..."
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

      {/* Editing Maintenance Logs Modal */}
      {editingTicket && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3>Log Maintenance Parameters: {editingTicket.id}</h3>
              <button onClick={() => setEditingTicket(null)} style={styles.modalCloseBtn}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSaveLogs} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Repair Cost Estimate ($) *</label>
                <input 
                  type="number" 
                  value={costInput} 
                  onChange={(e) => setCostInput(parseInt(e.target.value, 10))} 
                  className="form-input" 
                  min={0}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Technician Diagnostic Notes</label>
                <textarea 
                  value={notesInput} 
                  onChange={(e) => setNotesInput(e.target.value)} 
                  placeholder="Parts replaced, calibration stats, testing notes..."
                  className="form-textarea"
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setEditingTicket(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Logs
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  board: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1.5rem',
    alignItems: 'start',
    minHeight: '600px',
  },
  column: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-glass)',
    borderRadius: '16px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    minHeight: '550px',
  },
  columnHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '3px solid',
    paddingTop: '0.75rem',
  },
  columnTitle: {
    fontFamily: 'var(--font-display)',
    fontWeight: '700',
    fontSize: '1rem',
    color: '#fff',
  },
  columnBadge: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  cardContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    overflowY: 'auto',
    maxHeight: '500px',
  },
  ticketCard: {
    padding: '1rem',
    background: 'rgba(18, 16, 35, 0.8)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  ticketMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.8rem',
  },
  ticketName: {
    color: '#fff',
    fontSize: '0.95rem',
  },
  ticketDesc: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.35',
  },
  ticketReporter: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    borderTop: '1px solid rgba(255,255,255,0.03)',
    paddingTop: '0.5rem',
  },
  costTag: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--primary)',
    background: 'var(--primary-glow)',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    alignSelf: 'flex-start',
  },
  cardActions: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '0.5rem',
    marginTop: '0.25rem',
  },
  logBtn: {
    background: 'transparent',
    border: '1px solid var(--border-glass)',
    borderRadius: '6px',
    color: 'var(--text-secondary)',
    fontSize: '0.75rem',
    fontWeight: '600',
    padding: '0.35rem 0.6rem',
    cursor: 'pointer',
  },
  actionBtn: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
    borderRadius: '6px',
    color: '#fff',
    fontSize: '0.75rem',
    fontWeight: '600',
    padding: '0.35rem 0.6rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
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
    maxWidth: '550px',
    padding: '2rem',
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
