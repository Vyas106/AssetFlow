'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  getLogs, 
  saveLogs, 
  getSession, 
  initializeFirebaseSession,
  ActivityLog, 
  UserSession 
} from '@/lib/MockData';

export default function LogsPage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('All');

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

    getLogs().then(setLogs);
    return () => unsubscribe();
  }, []);

  const handleClearLogs = async () => {
    if (!window.confirm('Are you sure you want to purge all system logs? This action is irreversible.')) return;
    await saveLogs([]);
    setLogs([]);
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.details.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.action.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'All' || log.type === selectedType;
    return matchesSearch && matchesType;
  });

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">System Audit Trail</h1>
          <p className="page-subtitle">Inspect historical activity records, security triggers, and compliance actions.</p>
        </div>
        {session?.role === 'Admin' && logs.length > 0 && (
          <button onClick={handleClearLogs} className="btn btn-danger">
            Purge Logs
          </button>
        )}
      </div>

      {/* Filter toolbar */}
      <div className="glass-card" style={styles.toolbar}>
        <div style={styles.searchWrapper}>
          <svg style={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input 
            type="text" 
            placeholder="Search logs by auditor, action keyword, description..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        
        <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
          <select 
            value={selectedType} 
            onChange={(e) => setSelectedType(e.target.value)}
            className="form-select"
          >
            <option value="All">All Types</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="danger">Alerts</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="glass-card">
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Operator</th>
                <th>Action Category</th>
                <th>Record Details</th>
                <th>Audit Severity</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No audit records match the current filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td style={{ fontWeight: '600', color: '#fff' }}>{log.user}</td>
                    <td>{log.action}</td>
                    <td style={{ fontSize: '0.9rem' }}>{log.details}</td>
                    <td>
                      <span className={`badge ${
                        log.type === 'success' ? 'badge-success' : 
                        log.type === 'warning' ? 'badge-warning' : 
                        log.type === 'danger' ? 'badge-danger' : 'badge-info'
                      }`}>
                        {log.type === 'danger' ? 'Alert' : log.type}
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
  );
}

const styles: Record<string, React.CSSProperties> = {
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1.5rem',
    flexWrap: 'wrap',
    padding: '1rem 1.5rem',
    marginBottom: '1.5rem',
  },
  searchWrapper: {
    position: 'relative',
    flex: '1',
    maxWidth: '500px',
  },
  searchIcon: {
    position: 'absolute',
    left: '1rem',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-muted)',
    pointerEvents: 'none',
  },
};
