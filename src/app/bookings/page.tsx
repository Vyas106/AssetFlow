'use client';

import React, { useEffect, useState } from 'react';
import { 
  getAssets, 
  getBookings, 
  saveBookings, 
  getUserRole, 
  logAction,
  Asset, 
  Booking, 
  UserRole 
} from '@/lib/MockData';

export default function BookingsPage() {
  const [role, setRole] = useState<UserRole>('Employee');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookableAssets, setBookableAssets] = useState<Asset[]>([]);
  
  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [purpose, setPurpose] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');

  useEffect(() => {
    setRole(getUserRole());
    getBookings().then(setBookings);
    
    // Spaces and Vehicles are the typical bookable shared resources
    getAssets().then(loadedAssets => {
      const assets = loadedAssets.filter(a => a.category === 'Space' || a.category === 'Vehicle');
      setBookableAssets(assets);
    });
  }, []);

  const handleCancelBooking = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    const booking = bookings.find(b => b.id === id);
    const updated = bookings.filter(b => b.id !== id);
    await saveBookings(updated);
    setBookings(updated);
    await logAction(role, 'Booking Cancellation', `Cancelled booking ${id} for ${booking?.resourceName}.`, 'warning');
  };

  const handleApprove = async (id: string) => {
    const updated = bookings.map(b => {
      if (b.id === id) {
        return { ...b, status: 'Approved' as const };
      }
      return b;
    });
    await saveBookings(updated);
    setBookings(updated);
    const booking = bookings.find(b => b.id === id);
    await logAction(role, 'Booking Approval', `Approved reservation request ${id} for ${booking?.resourceName}.`, 'success');
  };

  const handleReject = async (id: string) => {
    const updated = bookings.map(b => {
      if (b.id === id) {
        return { ...b, status: 'Rejected' as const };
      }
      return b;
    });
    await saveBookings(updated);
    setBookings(updated);
    const booking = bookings.find(b => b.id === id);
    await logAction(role, 'Booking Rejection', `Rejected reservation request ${id} for ${booking?.resourceName}.`, 'danger');
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAssetId || !bookingDate || !startTime || !endTime || !purpose || !applicantName || !applicantEmail) {
      alert('Please fill out all required fields.');
      return;
    }

    const asset = bookableAssets.find(a => a.id === selectedAssetId);
    if (!asset) return;

    // Time overlap validation
    const parsedStart = parseInt(startTime.replace(':', ''), 10);
    const parsedEnd = parseInt(endTime.replace(':', ''), 10);

    if (parsedStart >= parsedEnd) {
      alert('End time must be after start time.');
      return;
    }

    // Check for overlap on the same resource & date
    const hasOverlap = bookings.some(b => {
      if (b.resourceId !== selectedAssetId || b.date !== bookingDate || b.status === 'Rejected') {
        return false;
      }
      const bStart = parseInt(b.startTime.replace(':', ''), 10);
      const bEnd = parseInt(b.endTime.replace(':', ''), 10);
      // Overlap formula: (start1 < end2) && (end1 > start2)
      return parsedStart < bEnd && parsedEnd > bStart;
    });

    if (hasOverlap) {
      alert(`Conflict Detected: The resource "${asset.name}" is already reserved during this timeframe on ${bookingDate}. Please pick another slot.`);
      return;
    }

    // Success - Create booking
    const newBooking: Booking = {
      id: `BKG-${Math.floor(2000 + Math.random() * 8000)}`,
      resourceId: selectedAssetId,
      resourceName: asset.name,
      resourceCategory: asset.category,
      requestedBy: applicantName,
      requestedByEmail: applicantEmail,
      date: bookingDate,
      startTime: startTime,
      endTime: endTime,
      status: role === 'Admin' || role === 'Operations' ? 'Approved' : 'Pending',
      purpose: purpose
    };

    const updated = [...bookings, newBooking];
    await saveBookings(updated);
    setBookings(updated);
    setIsFormOpen(false);
    await logAction(applicantName, 'Resource Booking Request', `Requested ${asset.name} for ${bookingDate} (${startTime} - ${endTime}).`, 'info');
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Resource Bookings</h1>
          <p className="page-subtitle">Schedule and reserve fleet vehicles, workspaces, and conference rooms.</p>
        </div>
        <button onClick={() => {
          setApplicantName(role === 'Admin' ? 'Administrator' : role === 'Operations' ? 'Ops Manager' : 'Staff Member');
          setApplicantEmail(role === 'Admin' ? 'admin@company.com' : 'ops@company.com');
          setIsFormOpen(true);
        }} className="btn btn-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          Reserve Resource
        </button>
      </div>

      {/* Bookings Table */}
      <div className="glass-card">
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Resource Name</th>
                <th>Category</th>
                <th>Reserved By</th>
                <th>Schedule</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No bookings logged in database.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td style={{ fontWeight: '700', color: 'var(--primary)' }}>{booking.id}</td>
                    <td>
                      <div style={styles.tableNameCell}>
                        <span style={styles.tableName}>{booking.resourceName}</span>
                        <span style={styles.tableSub}>Purpose: {booking.purpose}</span>
                      </div>
                    </td>
                    <td>{booking.resourceCategory}</td>
                    <td>
                      <div style={styles.tableNameCell}>
                        <span style={styles.tableName}>{booking.requestedBy}</span>
                        <span style={styles.tableSub}>{booking.requestedByEmail}</span>
                      </div>
                    </td>
                    <td>
                      <div style={styles.tableNameCell}>
                        <span style={styles.tableName}>{booking.date}</span>
                        <span style={styles.tableSub}>{booking.startTime} - {booking.endTime}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${
                        booking.status === 'Approved' ? 'badge-success' : 
                        booking.status === 'Pending' ? 'badge-warning' : 'badge-danger'
                      }`}>
                        {booking.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={styles.actionButtons}>
                        {role !== 'Employee' && booking.status === 'Pending' && (
                          <>
                            <button onClick={() => handleApprove(booking.id)} style={{ ...styles.actionBtn, color: 'var(--success)' }} title="Approve Booking">
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </button>
                            <button onClick={() => handleReject(booking.id)} style={{ ...styles.actionBtn, color: 'var(--danger)' }} title="Reject Booking">
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          </>
                        )}
                        {(role === 'Admin' || booking.requestedByEmail === applicantEmail) && (
                          <button onClick={() => handleCancelBooking(booking.id)} style={{ ...styles.actionBtn, color: 'var(--text-muted)' }} title="Cancel Booking">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Form Modal */}
      {isFormOpen && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3>Reserve Enterprise Resource</h3>
              <button onClick={() => setIsFormOpen(false)} style={styles.modalCloseBtn}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmitBooking} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Select Resource *</label>
                <select 
                  value={selectedAssetId} 
                  onChange={(e) => setSelectedAssetId(e.target.value)} 
                  className="form-select"
                  required
                >
                  <option value="">-- Choose fleet vehicle or workspace --</option>
                  {bookableAssets.map(asset => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} ({asset.category} - {asset.location})
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Booking Date *</label>
                  <input 
                    type="date" 
                    value={bookingDate} 
                    onChange={(e) => setBookingDate(e.target.value)} 
                    className="form-input" 
                    required 
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Start Time *</label>
                  <select 
                    value={startTime} 
                    onChange={(e) => setStartTime(e.target.value)} 
                    className="form-select"
                  >
                    <option value="08:00">08:00 AM</option>
                    <option value="09:00">09:00 AM</option>
                    <option value="10:00">10:00 AM</option>
                    <option value="11:00">11:00 AM</option>
                    <option value="12:00">12:00 PM</option>
                    <option value="13:00">01:00 PM</option>
                    <option value="14:00">02:00 PM</option>
                    <option value="15:00">03:00 PM</option>
                    <option value="16:00">04:00 PM</option>
                    <option value="17:00">05:00 PM</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">End Time *</label>
                  <select 
                    value={endTime} 
                    onChange={(e) => setEndTime(e.target.value)} 
                    className="form-select"
                  >
                    <option value="09:00">09:00 AM</option>
                    <option value="10:00">10:00 AM</option>
                    <option value="11:00">11:00 AM</option>
                    <option value="12:00">12:00 PM</option>
                    <option value="13:00">01:00 PM</option>
                    <option value="14:00">02:00 PM</option>
                    <option value="15:00">03:00 PM</option>
                    <option value="16:00">04:00 PM</option>
                    <option value="17:00">05:00 PM</option>
                    <option value="18:00">06:00 PM</option>
                  </select>
                </div>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Applicant Full Name *</label>
                  <input 
                    type="text" 
                    value={applicantName} 
                    onChange={(e) => setApplicantName(e.target.value)} 
                    placeholder="Enter name"
                    className="form-input" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Applicant Email *</label>
                  <input 
                    type="email" 
                    value={applicantEmail} 
                    onChange={(e) => setApplicantEmail(e.target.value)} 
                    placeholder="name@company.com"
                    className="form-input" 
                    required 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Booking Purpose *</label>
                <input 
                  type="text" 
                  value={purpose} 
                  onChange={(e) => setPurpose(e.target.value)} 
                  placeholder="e.g. Sales team presentation, Offsite marketing meeting"
                  className="form-input" 
                  required 
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setIsFormOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirm Schedule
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
  actionButtons: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem',
  },
  actionBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '0.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'var(--transition-fast)',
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
    gap: '1rem',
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
