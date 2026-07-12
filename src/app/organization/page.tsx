'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { 
  getOrg, 
  saveOrg, 
  getSession, 
  initializeFirebaseSession,
  getAssets, 
  logAction, 
  OrgConfig, 
  Asset, 
  UserSession 
} from '@/lib/MockData';

export default function OrganizationSetup() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [org, setOrg] = useState<OrgConfig | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  
  // Roster simulation state
  const [roster, setRoster] = useState<{ name: string; email: string; department: string; count: number }[]>([]);
  
  // Forms state
  const [newDept, setNewDept] = useState('');
  const [limit, setLimit] = useState(3);
  const [companyName, setCompanyName] = useState('');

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
    
    const config = getOrg();
    setOrg(config);
    setCompanyName(config.companyName);
    setLimit(config.allocationLimit);
    
    const loadedAssets = getAssets();
    setAssets(loadedAssets);

    // Compute roster of users with assigned assets
    const userMap: Record<string, { email: string; department: string; count: number }> = {
      "Sarah Jenkins": { email: "sarah.j@company.com", department: "Engineering", count: 1 },
      "David Chen": { email: "david.c@company.com", department: "HR", count: 1 },
      "Elena Rostova": { email: "elena.r@company.com", department: "Sales", count: 0 },
      "Marcus Vance": { email: "marcus.v@company.com", department: "Operations", count: 0 }
    };

    // Recalculate dynamic asset counts from database
    loadedAssets.forEach(a => {
      if (a.status === 'Assigned' && a.assignedTo) {
        if (userMap[a.assignedTo]) {
          userMap[a.assignedTo].count = (userMap[a.assignedTo].count || 0) + 1;
        } else {
          userMap[a.assignedTo] = {
            email: a.assignedEmail || 'roster@company.com',
            department: "Engineering",
            count: 1
          };
        }
      }
    });

    const rosterList = Object.entries(userMap).map(([name, data]) => ({
      name,
      ...data
    }));
    setRoster(rosterList);
    return () => unsubscribe();
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;

    const updated: OrgConfig = {
      ...org,
      companyName,
      allocationLimit: limit
    };

    saveOrg(updated);
    setOrg(updated);
    logAction(session?.name || 'Admin', 'Organization Configuration', `Updated corporate parameters. Limit set to ${limit} items per user.`, 'success');
    alert('Organization configuration updated successfully!');
  };

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !newDept) return;

    if (org.departments.includes(newDept)) {
      alert('Department already exists.');
      return;
    }

    const updated: OrgConfig = {
      ...org,
      departments: [...org.departments, newDept]
    };

    saveOrg(updated);
    setOrg(updated);
    setNewDept('');
    logAction(session?.name || 'Admin', 'Department Added', `Created new organization division: ${newDept}.`, 'info');
  };

  const handleRemoveDept = (deptName: string) => {
    if (!org) return;
    if (org.departments.length <= 1) {
      alert('Must maintain at least one department.');
      return;
    }

    const updated: OrgConfig = {
      ...org,
      departments: org.departments.filter(d => d !== deptName)
    };

    saveOrg(updated);
    setOrg(updated);
    logAction(session?.name || 'Admin', 'Department Removed', `Deleted organization division: ${deptName}.`, 'warning');
  };

  if (session?.role !== 'Admin') {
    return (
      <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--danger)' }}>
        <h2>Access Blocked</h2>
        <p>You must possess Administrator permissions to access the Organization Setup console.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Organization Setup</h1>
          <p className="page-subtitle">Configure system governance, thresholds, and view employee custody limits.</p>
        </div>
      </div>

      <div className="grid-cols-2" style={{ marginBottom: '2rem' }}>
        {/* Org Parameters Form */}
        <div className="glass-card">
          <h3 style={styles.cardHeader}>Enterprise Parameters</h3>
          <form onSubmit={handleSaveConfig} style={styles.form}>
            <div className="form-group">
              <label className="form-label">Corporate Org Name</label>
              <input 
                type="text" 
                value={companyName} 
                onChange={(e) => setCompanyName(e.target.value)} 
                className="form-input" 
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Max Active Assets Allowed Per Employee</label>
              <input 
                type="number" 
                value={limit} 
                onChange={(e) => setLimit(parseInt(e.target.value, 10))} 
                className="form-input" 
                min={1} 
                max={10} 
                required 
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Prevents assigning hardware above this threshold to control inventory.
              </span>
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
              Save Core Settings
            </button>
          </form>
        </div>

        {/* Department Management */}
        <div className="glass-card">
          <h3 style={styles.cardHeader}>Business Divisions</h3>
          
          <div style={styles.deptList}>
            {org?.departments.map(dept => (
              <div key={dept} style={styles.deptTag}>
                <span>{dept}</span>
                <button onClick={() => handleRemoveDept(dept)} style={styles.deptDeleteBtn}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddDept} style={{ ...styles.form, marginTop: '1.5rem', display: 'flex', flexDirection: 'row', gap: '0.75rem', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">Add Business Unit</label>
              <input 
                type="text" 
                placeholder="e.g. Marketing" 
                value={newDept} 
                onChange={(e) => setNewDept(e.target.value)} 
                className="form-input" 
                required 
              />
            </div>
            <button type="submit" className="btn btn-secondary">Add</button>
          </form>
        </div>
      </div>

      {/* Staff Roster & Custody limits */}
      <div className="glass-card">
        <h3 style={styles.cardHeader}>Roster Custody Registry</h3>
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Custodian Name</th>
                <th>Corporate Email</th>
                <th>Roster Department</th>
                <th>Assigned Inventory</th>
                <th>Quota Status</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((user) => (
                <tr key={user.email}>
                  <td style={{ fontWeight: '600', color: '#fff' }}>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.department}</td>
                  <td style={{ fontWeight: '700', color: 'var(--primary)' }}>{user.count} items</td>
                  <td>
                    <span className={`badge ${user.count >= limit ? 'badge-danger' : 'badge-success'}`}>
                      {user.count >= limit ? 'Limit Reached' : `${limit - user.count} Slots Left`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  cardHeader: {
    fontFamily: 'var(--font-display)',
    fontSize: '1.2rem',
    fontWeight: '700',
    marginBottom: '1.5rem',
    color: '#fff',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  deptList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    maxHeight: '150px',
    overflowY: 'auto',
  },
  deptTag: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
    padding: '0.4rem 0.8rem',
    borderRadius: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.9rem',
    color: '#fff',
  },
  deptDeleteBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    padding: '0.1rem',
  },
};
