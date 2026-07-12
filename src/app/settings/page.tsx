'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  UserSession,
  Employee
} from '@/lib/MockData';
import {
  dbGetDepartments,
  Department
} from '@/app/actions/orgActions';
import {
  dbGetEmployees,
  dbSaveEmployee,
  dbPromoteEmployee,
  dbUpdateEmployeeStatus
} from '@/app/actions/employeeActions';

export default function SettingsPage() {
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'general' | 'team' | 'database'>('general');

  // DB Loaded States
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [org, setOrg] = useState<OrgConfig | null>(null);

  // General Settings State
  const [companyName, setCompanyName] = useState('');
  const [limit, setLimit] = useState(3);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Onboard Employee State
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empDept, setEmpDept] = useState('');
  const [empRole, setEmpRole] = useState<'Employee' | 'Operations' | 'Admin' | 'Department Head'>('Employee');
  const [onboardError, setOnboardError] = useState('');
  const [onboardSuccess, setOnboardSuccess] = useState(false);

  // Search/Filter State
  const [searchTerm, setSearchTerm] = useState('');

  // Database Reset State
  const [dbResetting, setDbResetting] = useState(false);
  const [dbResetSuccess, setDbResetSuccess] = useState(false);

  const loadAllData = async () => {
    try {
      const [depts, emps, config, loadedAssets] = await Promise.all([
        dbGetDepartments(),
        dbGetEmployees(),
        getOrg(),
        getAssets()
      ]);
      setDepartments(depts);
      setEmployees(emps);
      setOrg(config);
      setCompanyName(config.companyName);
      setLimit(config.allocationLimit);
      setAssets(loadedAssets);
    } catch (err) {
      console.error("Failed to load settings data:", err);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const current = initializeFirebaseSession({
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        setSession(current);
        if (current.role !== 'Admin') {
          router.push('/');
        } else {
          loadAllData().then(() => setLoading(false));
        }
      } else {
        const isMockLoggedIn = localStorage.getItem('assetflow_mock_logged_in') === 'true';
        if (isMockLoggedIn) {
          const current = getSession();
          setSession(current);
          if (current.role !== 'Admin') {
            router.push('/');
          } else {
            loadAllData().then(() => setLoading(false));
          }
        } else {
          router.push('/login');
        }
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(false);
    try {
      const updated = {
        companyName,
        departments: departments.map(d => d.name),
        allocationLimit: limit
      };
      saveOrg(updated);
      setSaveSuccess(true);
      logAction(session?.email || 'Admin', 'Update Settings', `Updated company settings: Name = ${companyName}, Limit = ${limit}`, 'success');
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardError('');
    setOnboardSuccess(false);

    if (!empName || !empEmail || !empDept) {
      setOnboardError('Please fill in name, email, and department.');
      return;
    }

    if (employees.some(emp => emp.email.toLowerCase() === empEmail.toLowerCase())) {
      setOnboardError('This email is already onboarded in the roster.');
      return;
    }

    try {
      await dbSaveEmployee({
        name: empName,
        email: empEmail,
        department: empDept,
        role: empRole,
        status: 'Active'
      });

      logAction(session?.email || 'Admin', 'Onboard Staff', `Successfully onboarded ${empName} (${empRole}) in ${empDept}.`, 'success');
      
      setEmpName('');
      setEmpEmail('');
      setEmpDept('');
      setEmpRole('Employee');
      setOnboardSuccess(true);
      
      const emps = await dbGetEmployees();
      setEmployees(emps);

      setTimeout(() => setOnboardSuccess(false), 3000);
    } catch (err: any) {
      setOnboardError(err.message || 'Failed to onboard employee.');
    }
  };

  const handlePromoteRole = async (email: string, name: string, role: any) => {
    try {
      await dbPromoteEmployee(email, role);
      logAction(session?.email || 'Admin', 'Change Privilege', `Modified ${name}'s role to ${role}.`, 'warning');
      const emps = await dbGetEmployees();
      setEmployees(emps);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleEmployeeStatus = async (emp: Employee) => {
    try {
      const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
      await dbUpdateEmployeeStatus(emp.email, nextStatus);
      logAction(session?.email || 'Admin', 'Toggle Staff Status', `Changed status of ${emp.name} to ${nextStatus}.`, 'warning');
      const emps = await dbGetEmployees();
      setEmployees(emps);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetDatabase = async () => {
    if (!window.confirm("Are you sure you want to re-seed the database? This will restore all default assets, departments, and employee directory records.")) {
      return;
    }

    setDbResetting(true);
    setDbResetSuccess(false);

    try {
      const { initDatabaseTables } = await import('@/app/actions/initDb');
      // Clear data tables manually before re-seeding if desired
      // For simplicity, running initDatabaseTables will seed missing rows
      await initDatabaseTables();
      await loadAllData();
      
      setDbResetSuccess(true);
      logAction(session?.email || 'Admin', 'Database Seed', 'Triggered database structure verify and data re-seeding.', 'success');
      setTimeout(() => setDbResetSuccess(false), 3000);
    } catch (err) {
      console.error("DB Seed failed:", err);
      alert("Failed to initialize database tables.");
    } finally {
      setDbResetting(false);
    }
  };

  const getAssignedCount = (email: string) => {
    return assets.filter(a => a.assignedEmail?.toLowerCase() === email.toLowerCase() && a.status === 'Assigned').length;
  };

  // Filtered employees list
  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>
        Loading System Parameters...
      </div>
    );
  }

  return (
    <div>
      {/* Styles */}
      <style>{`
        .settings-grid {
          display: grid;
          grid-template-columns: 240px 1fr;
          gap: 2rem;
          margin-top: 1rem;
        }
        @media (max-width: 768px) {
          .settings-grid {
            grid-template-columns: 1fr;
          }
        }
        .settings-sidebar {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .settings-sidebar-btn {
          background: transparent;
          border: 1px solid transparent;
          color: var(--text-secondary);
          padding: 0.85rem 1rem;
          border-radius: 8px;
          text-align: left;
          cursor: pointer;
          font-weight: 600;
          font-size: 0.9rem;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .settings-sidebar-btn:hover {
          background: rgba(255,255,255,0.03);
          color: #ffffff;
        }
        .settings-sidebar-btn.active {
          background: rgba(255,255,255,0.06);
          border-color: rgba(255,255,255,0.1);
          color: #ffffff;
        }
        .role-badge {
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .role-badge-admin { background: rgba(239, 68, 68, 0.08); color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.2); }
        .role-badge-manager { background: rgba(14, 165, 233, 0.08); color: var(--info); border: 1px solid rgba(14, 165, 233, 0.2); }
        .role-badge-head { background: rgba(139, 92, 246, 0.08); color: #8b5cf6; border: 1px solid rgba(139, 92, 246, 0.2); }
        .role-badge-employee { background: rgba(16, 185, 129, 0.08); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.2); }
        select option {
          background-color: #0c0a1c !important;
          color: #ffffff !important;
        }
      `}</style>

      {/* Header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Control Settings</h1>
          <p className="page-subtitle">Configure organizational policies and manage system privileges</p>
        </div>
      </div>

      <div className="settings-grid">
        {/* Sidebar Nav */}
        <div className="settings-sidebar">
          <button 
            onClick={() => setActiveTab('general')} 
            className={`settings-sidebar-btn ${activeTab === 'general' ? 'active' : ''}`}
          >
            🏢 General Parameters
          </button>
          <button 
            onClick={() => setActiveTab('team')} 
            className={`settings-sidebar-btn ${activeTab === 'team' ? 'active' : ''}`}
          >
            👥 Team & Roster Setup
          </button>
          <button 
            onClick={() => setActiveTab('database')} 
            className={`settings-sidebar-btn ${activeTab === 'database' ? 'active' : ''}`}
          >
            ⚡ Database Maintenance
          </button>
        </div>

        {/* Content Area */}
        <div className="settings-content">
          
          {/* TAB A: GENERAL CONFIG */}
          {activeTab === 'general' && (
            <div className="glass-card" style={{ maxWidth: '550px' }}>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>Enterprise Parameters</h3>
              
              {saveSuccess && (
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--success)', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  ✓ Core configurations updated successfully.
                </div>
              )}

              <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Prevents assigning physical assets above this limit to prevent custody hoarding.
                  </span>
                </div>

                <button type="submit" className="bw-btn" style={{ width: '180px', marginTop: '0.5rem' }}>
                  Save Core Settings
                </button>
              </form>
            </div>
          )}

          {/* TAB B: TEAM & ROSTER PRIVILEGES */}
          {activeTab === 'team' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {/* Onboard Roster Staff */}
              <div className="glass-card">
                <h3 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>Onboard New Employee</h3>
                
                {onboardError && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                    {onboardError}
                  </div>
                )}

                {onboardSuccess && (
                  <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--success)', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                    ✓ Staff member onboarded successfully.
                  </div>
                )}

                <form onSubmit={handleAddEmployee} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
                  <div className="form-group" style={{ flex: 1.2, minWidth: '180px', marginBottom: 0 }}>
                    <label className="form-label">Employee Name</label>
                    <input 
                      type="text" 
                      value={empName} 
                      onChange={(e) => setEmpName(e.target.value)} 
                      className="form-input" 
                      placeholder="Raj Patel" 
                      required 
                    />
                  </div>

                  <div className="form-group" style={{ flex: 1.5, minWidth: '200px', marginBottom: 0 }}>
                    <label className="form-label">Corporate Email</label>
                    <input 
                      type="email" 
                      value={empEmail} 
                      onChange={(e) => setEmpEmail(e.target.value)} 
                      className="form-input" 
                      placeholder="raj.p@company.com" 
                      required 
                    />
                  </div>

                  <div className="form-group" style={{ width: '160px', marginBottom: 0 }}>
                    <label className="form-label">Department</label>
                    <select value={empDept} onChange={(e) => setEmpDept(e.target.value)} className="form-select" required>
                      <option value="">-- Choose --</option>
                      {departments.map(d => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ width: '160px', marginBottom: 0 }}>
                    <label className="form-label">System Role</label>
                    <select value={empRole} onChange={(e) => setEmpRole(e.target.value as any)} className="form-select" required>
                      <option value="Employee">Employee</option>
                      <option value="Operations">Asset Manager</option>
                      <option value="Department Head">Department Head</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <button type="submit" className="bw-btn" style={{ width: '140px', height: '38px' }}>
                    Onboard Staff
                  </button>
                </form>
              </div>

              {/* Roster Privilege Roster */}
              <div className="glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <h3 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Corporate Roster</h3>
                  
                  {/* Search input */}
                  <input 
                    type="text" 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)} 
                    placeholder="Search name, email, department..." 
                    className="form-input" 
                    style={{ width: '260px', padding: '0.4rem 0.75rem', fontSize: '0.85rem', height: '32px' }} 
                  />
                </div>

                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email Address</th>
                        <th>Department</th>
                        <th>System Privilege</th>
                        <th>Quota Custody</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEmployees.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No staff members found matching criteria.</td>
                        </tr>
                      ) : (
                        filteredEmployees.map((emp) => {
                          const count = getAssignedCount(emp.email);
                          const limitCount = org?.allocationLimit || 3;
                          
                          // Determine role badge class
                          let badgeClass = 'role-badge-employee';
                          if (emp.role === 'Admin') badgeClass = 'role-badge-admin';
                          else if (emp.role === 'Operations') badgeClass = 'role-badge-manager';
                          else if (emp.role === 'Department Head') badgeClass = 'role-badge-head';

                          return (
                            <tr key={emp.email}>
                              <td style={{ fontWeight: '600', color: '#fff' }}>{emp.name}</td>
                              <td>{emp.email}</td>
                              <td>{emp.department}</td>
                              <td>
                                <span className={`role-badge ${badgeClass}`}>
                                  {emp.role === 'Operations' ? 'Asset Manager' : emp.role}
                                </span>
                              </td>
                              <td style={{ fontWeight: '700' }}>
                                <span style={{ color: count >= limitCount ? 'var(--danger)' : '#fff' }}>
                                  {count} / {limitCount} assets
                                </span>
                              </td>
                              <td>
                                <span className={`badge ${emp.status === 'Active' ? 'badge-success' : 'badge-danger'}`}>
                                  {emp.status}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                  <select 
                                    value={emp.role} 
                                    onChange={(e) => handlePromoteRole(emp.email, emp.name, e.target.value as any)}
                                    className="form-select"
                                    style={{ width: '130px', padding: '0.2rem 0.5rem', fontSize: '0.85rem', height: '28px' }}
                                  >
                                    <option value="Employee">Employee</option>
                                    <option value="Operations">Asset Manager</option>
                                    <option value="Department Head">Dept Head</option>
                                    <option value="Admin">Admin</option>
                                  </select>
                                  <button 
                                    onClick={() => handleToggleEmployeeStatus(emp)} 
                                    className="btn btn-secondary"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', borderRadius: '6px' }}
                                  >
                                    {emp.status === 'Active' ? 'Suspend' : 'Activate'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB C: DATABASE MAINTENANCE */}
          {activeTab === 'database' && (
            <div className="glass-card" style={{ maxWidth: '550px' }}>
              <h3 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>Database Management</h3>
              
              {dbResetSuccess && (
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--success)', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  ✓ Database tables re-seeded with mock assets successfully.
                </div>
              )}

              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1.5rem' }}>
                Verify database structures or seed standard corporate mock dataset records (Assets, Bookings, Tickets, and Employees) back into the active database.
              </p>

              <button 
                onClick={handleResetDatabase} 
                className="bw-btn" 
                style={{ width: '220px', background: '#dc2626', color: '#ffffff' }}
                disabled={dbResetting}
              >
                {dbResetting ? 'Initializing Tables...' : '⚡ Verify & Re-Seed Database'}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
