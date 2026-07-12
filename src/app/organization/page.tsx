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
  UserSession,
  AssetCategoryDetail,
  Employee
} from '@/lib/MockData';
import {
  dbGetDepartments,
  dbSaveDepartment,
  dbDeleteDepartment,
  Department
} from '@/app/actions/orgActions';
import {
  dbGetCategories,
  dbSaveCategory,
  dbDeleteCategory,
  dbGetEmployees,
  dbSaveEmployee,
  dbPromoteEmployee,
  dbUpdateEmployeeStatus
} from '@/app/actions/employeeActions';

export default function OrganizationSetup() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [org, setOrg] = useState<OrgConfig | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  
  // Tab control: 'departments' | 'categories' | 'employees' | 'settings'
  const [activeTab, setActiveTab] = useState<'departments' | 'categories' | 'employees' | 'settings'>('departments');

  // DB Loaded States
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<AssetCategoryDetail[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Settings State
  const [companyName, setCompanyName] = useState('');
  const [limit, setLimit] = useState(3);

  // Department Forms State
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptHead, setDeptHead] = useState('');
  const [deptParent, setDeptParent] = useState('');
  const [deptStatus, setDeptStatus] = useState<'Active' | 'Inactive'>('Active');

  // Category Forms State
  const [catName, setCatName] = useState('');
  const [customFieldName, setCustomFieldName] = useState('');
  const [customFieldType, setCustomFieldType] = useState('string');
  const [tempFields, setTempFields] = useState<Record<string, string>>({});

  // Employee Forms State
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empDept, setEmpDept] = useState('');
  const [empRole, setEmpRole] = useState<'Employee' | 'Operations' | 'Admin'>('Employee');

  const loadAllData = async () => {
    const [depts, cats, emps, config, loadedAssets] = await Promise.all([
      dbGetDepartments(),
      dbGetCategories(),
      dbGetEmployees(),
      getOrg(),
      getAssets()
    ]);
    setDepartments(depts);
    setCategories(cats);
    setEmployees(emps);
    setOrg(config);
    setCompanyName(config.companyName);
    setLimit(config.allocationLimit);
    setAssets(loadedAssets);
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
    
    loadAllData();
    return () => unsubscribe();
  }, []);

  // Settings Handlers
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    const updated: OrgConfig = {
      ...org,
      companyName,
      allocationLimit: limit
    };
    await saveOrg(updated);
    setOrg(updated);
    await logAction(session?.name || 'Admin', 'Organization Configuration', `Updated corporate parameters. Limit set to ${limit} items per user.`, 'success');
    alert('Organization configuration updated successfully!');
  };

  // Department Handlers
  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName) return;

    const deptPayload: Department = {
      id: editingDept?.id,
      name: deptName,
      head: deptHead || undefined,
      parentDept: deptParent || undefined,
      status: deptStatus
    };

    await dbSaveDepartment(deptPayload);
    await logAction(session?.name || 'Admin', 'Department Registry Update', `Saved department "${deptName}" (${deptStatus}).`, 'info');
    
    // Reset state
    setEditingDept(null);
    setDeptName('');
    setDeptHead('');
    setDeptParent('');
    setDeptStatus('Active');
    
    // Reload
    loadAllData();
  };

  const handleEditDeptClick = (dept: Department) => {
    setEditingDept(dept);
    setDeptName(dept.name);
    setDeptHead(dept.head || '');
    setDeptParent(dept.parentDept || '');
    setDeptStatus(dept.status);
  };

  const handleDeleteDept = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete department "${name}"?`)) return;
    await dbDeleteDepartment(id);
    await logAction(session?.name || 'Admin', 'Department Removed', `Deleted department "${name}".`, 'warning');
    loadAllData();
  };

  // Category Handlers
  const handleAddTempField = () => {
    if (!customFieldName) return;
    setTempFields({
      ...tempFields,
      [customFieldName]: customFieldType
    });
    setCustomFieldName('');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName) return;

    await dbSaveCategory({
      name: catName,
      customFields: tempFields
    });
    await logAction(session?.name || 'Admin', 'Category Added', `Created asset category "${catName}".`, 'success');

    setCatName('');
    setTempFields({});
    loadAllData();
  };

  const handleDeleteCategory = async (name: string) => {
    if (!window.confirm(`Are you sure you want to delete category "${name}"?`)) return;
    await dbDeleteCategory(name);
    await logAction(session?.name || 'Admin', 'Category Removed', `Deleted asset category "${name}".`, 'warning');
    loadAllData();
  };

  // Employee Handlers
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName || !empEmail || !empDept) return;

    await dbSaveEmployee({
      name: empName,
      email: empEmail,
      department: empDept,
      role: empRole,
      status: 'Active'
    });
    await logAction(session?.name || 'Admin', 'Staff Onboarded', `Added "${empName}" (${empEmail}) to ${empDept} as ${empRole}.`, 'success');

    setEmpName('');
    setEmpEmail('');
    setEmpDept('');
    setEmpRole('Employee');
    loadAllData();
  };

  const handleToggleEmployeeStatus = async (emp: Employee) => {
    const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    await dbUpdateEmployeeStatus(emp.email, nextStatus);
    await logAction(session?.name || 'Admin', 'User Status Toggle', `Marked employee "${emp.name}" as ${nextStatus}.`, 'warning');
    loadAllData();
  };

  const handlePromoteRole = async (email: string, name: string, nextRole: Employee['role']) => {
    await dbPromoteEmployee(email, nextRole);
    await logAction(session?.name || 'Admin', 'Privilege Promotion', `Promoted "${name}" to role: ${nextRole}.`, 'success');
    loadAllData();
  };

  // Compute stats for registry
  const getAssignedCount = (email: string) => {
    return assets.filter(a => a.status === 'Assigned' && a.assignedEmail?.toLowerCase() === email.toLowerCase()).length;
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
          <h1 className="page-title">Organization Workspace</h1>
          <p className="page-subtitle">Manage business units, master data categories, employee rosters, and governance thresholds.</p>
        </div>
      </div>

      {/* Tabs Menu */}
      <div style={styles.tabsContainer}>
        <button 
          onClick={() => setActiveTab('departments')} 
          style={activeTab === 'departments' ? { ...styles.tabBtn, ...styles.activeTabBtn } : styles.tabBtn}
        >
          Departments
        </button>
        <button 
          onClick={() => setActiveTab('categories')} 
          style={activeTab === 'categories' ? { ...styles.tabBtn, ...styles.activeTabBtn } : styles.tabBtn}
        >
          Asset Categories
        </button>
        <button 
          onClick={() => setActiveTab('employees')} 
          style={activeTab === 'employees' ? { ...styles.tabBtn, ...styles.activeTabBtn } : styles.tabBtn}
        >
          Employee Directory
        </button>
        <button 
          onClick={() => setActiveTab('settings')} 
          style={activeTab === 'settings' ? { ...styles.tabBtn, ...styles.activeTabBtn } : styles.tabBtn}
        >
          System Settings
        </button>
      </div>

      {/* TAB A: DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="grid-cols-3" style={{ alignItems: 'flex-start' }}>
          <div className="glass-card" style={{ gridColumn: 'span 1' }}>
            <h3 style={styles.cardHeader}>{editingDept ? 'Edit Business Unit' : 'Create Business Unit'}</h3>
            <form onSubmit={handleSaveDept} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Department Name</label>
                <input 
                  type="text" 
                  value={deptName} 
                  onChange={(e) => setDeptName(e.target.value)} 
                  className="form-input" 
                  placeholder="e.g. Quality Assurance"
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department Head</label>
                <select value={deptHead} onChange={(e) => setDeptHead(e.target.value)} className="form-select">
                  <option value="">-- Assign Head (Optional) --</option>
                  {employees.map(e => (
                    <option key={e.email} value={e.name}>{e.name} ({e.email})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Parent Division</label>
                <select value={deptParent} onChange={(e) => setDeptParent(e.target.value)} className="form-select">
                  <option value="">-- None (Root Level) --</option>
                  {departments.filter(d => d.name !== deptName).map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Division Status</label>
                <select 
                  value={deptStatus} 
                  onChange={(e) => setDeptStatus(e.target.value as any)} 
                  className="form-select"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {editingDept ? 'Update' : 'Register'}
                </button>
                {editingDept && (
                  <button 
                    type="button" 
                    className="btn" 
                    style={{ background: 'rgba(255,255,255,0.08)' }}
                    onClick={() => {
                      setEditingDept(null);
                      setDeptName('');
                      setDeptHead('');
                      setDeptParent('');
                      setDeptStatus('Active');
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="glass-card" style={{ gridColumn: 'span 2' }}>
            <h3 style={styles.cardHeader}>Registered Business units</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Unit Name</th>
                    <th>Department Head</th>
                    <th>Parent division</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept) => (
                    <tr key={dept.id}>
                      <td style={{ fontWeight: '600', color: '#fff' }}>{dept.name}</td>
                      <td>{dept.head || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                      <td>{dept.parentDept || <span style={{ color: 'var(--text-muted)' }}>Root</span>}</td>
                      <td>
                        <span className={`badge ${dept.status === 'Active' ? 'badge-success' : 'badge-danger'}`}>
                          {dept.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => handleEditDeptClick(dept)} className="btn btn-small btn-secondary">
                            Edit
                          </button>
                          <button onClick={() => dept.id && handleDeleteDept(dept.id, dept.name)} className="btn btn-small btn-danger">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB B: ASSET CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid-cols-3" style={{ alignItems: 'flex-start' }}>
          <div className="glass-card" style={{ gridColumn: 'span 1' }}>
            <h3 style={styles.cardHeader}>Create Asset Category</h3>
            <form onSubmit={handleSaveCategory} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Category Name</label>
                <input 
                  type="text" 
                  value={catName} 
                  onChange={(e) => setCatName(e.target.value)} 
                  className="form-input" 
                  placeholder="e.g. Heavy Machinery"
                  required 
                />
              </div>

              {/* Dynamic Field Adder */}
              <div style={styles.fieldBuilder}>
                <label className="form-label" style={{ marginBottom: '0.5rem' }}>Category Custom Properties</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="text" 
                    value={customFieldName} 
                    onChange={(e) => setCustomFieldName(e.target.value)} 
                    placeholder="e.g. Warranty" 
                    className="form-input" 
                    style={{ flex: 1 }} 
                  />
                  <select 
                    value={customFieldType} 
                    onChange={(e) => setCustomFieldType(e.target.value)} 
                    className="form-select" 
                    style={{ width: '100px' }}
                  >
                    <option value="string">Text</option>
                    <option value="number">Number</option>
                  </select>
                  <button type="button" onClick={handleAddTempField} className="btn btn-secondary">
                    Add
                  </button>
                </div>
                
                {/* Render added fields */}
                {Object.keys(tempFields).length > 0 && (
                  <div style={styles.tempFieldsBox}>
                    {Object.entries(tempFields).map(([name, type]) => (
                      <div key={name} style={styles.tempFieldRow}>
                        <span>{name} ({type === 'string' ? 'Text' : 'Number'})</span>
                        <button 
                          type="button" 
                          onClick={() => {
                            const clone = { ...tempFields };
                            delete clone[name];
                            setTempFields(clone);
                          }} 
                          style={styles.fieldRemoveBtn}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary">
                Register Category
              </button>
            </form>
          </div>

          <div className="glass-card" style={{ gridColumn: 'span 2' }}>
            <h3 style={styles.cardHeader}>Asset category inventory</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Custom properties schema</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.name}>
                      <td style={{ fontWeight: '600', color: '#fff' }}>{cat.name}</td>
                      <td>
                        {Object.keys(cat.customFields).length === 0 ? (
                          <span style={{ color: 'var(--text-muted)' }}>None defined</span>
                        ) : (
                          Object.entries(cat.customFields).map(([name, type]) => (
                            <span key={name} style={styles.fieldSchemaTag}>
                              {name} ({type})
                            </span>
                          ))
                        )}
                      </td>
                      <td>
                        <button onClick={() => handleDeleteCategory(cat.name)} className="btn btn-small btn-danger">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB C: EMPLOYEE DIRECTORY */}
      {activeTab === 'employees' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Add Employee Form */}
          <div className="glass-card">
            <h3 style={styles.cardHeader}>Onboard New Employee</h3>
            <form onSubmit={handleAddEmployee} style={{ ...styles.form, flexDirection: 'row', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
              <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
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

              <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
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

              <div className="form-group" style={{ width: '180px', marginBottom: 0 }}>
                <label className="form-label">Department</label>
                <select value={empDept} onChange={(e) => setEmpDept(e.target.value)} className="form-select" required>
                  <option value="">-- Choose --</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ width: '150px', marginBottom: 0 }}>
                <label className="form-label">System Role</label>
                <select value={empRole} onChange={(e) => setEmpRole(e.target.value as any)} className="form-select" required>
                  <option value="Employee">Employee</option>
                  <option value="Operations">Asset Manager</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary">Onboard Staff</button>
            </form>
          </div>

          {/* Directory Table */}
          <div className="glass-card">
            <h3 style={styles.cardHeader}>Corporate Roster</h3>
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
                    <th>Action Operations</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => {
                    const count = getAssignedCount(emp.email);
                    return (
                      <tr key={emp.email}>
                        <td style={{ fontWeight: '600', color: '#fff' }}>{emp.name}</td>
                        <td>{emp.email}</td>
                        <td>{emp.department}</td>
                        <td>
                          <span style={{ 
                            padding: '0.2rem 0.5rem', 
                            borderRadius: '4px', 
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            backgroundColor: emp.role === 'Admin' ? 'var(--danger-glow)' : emp.role === 'Operations' ? 'var(--info-glow)' : 'var(--success-glow)',
                            color: emp.role === 'Admin' ? 'var(--danger)' : emp.role === 'Operations' ? 'var(--info)' : 'var(--success)'
                          }}>
                            {emp.role === 'Operations' ? 'Asset Manager' : emp.role}
                          </span>
                        </td>
                        <td style={{ fontWeight: '700' }}>
                          <span style={{ color: count >= (org?.allocationLimit || 3) ? 'var(--danger)' : 'var(--primary)' }}>
                            {count} / {org?.allocationLimit || 3} assets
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
                              style={{ width: '130px', padding: '0.2rem' }}
                            >
                              <option value="Employee">Employee</option>
                              <option value="Operations">Asset Manager</option>
                              <option value="Admin">Admin</option>
                            </select>
                            <button 
                              onClick={() => handleToggleEmployeeStatus(emp)} 
                              className={`btn btn-small ${emp.status === 'Active' ? 'btn-danger' : 'btn-secondary'}`}
                            >
                              {emp.status === 'Active' ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB D: SYSTEM SETTINGS */}
      {activeTab === 'settings' && (
        <div className="glass-card" style={{ maxWidth: '500px' }}>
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
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Prevents assigning physical inventory above this threshold to control hardware allocations.
              </span>
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }}>
              Save Core Settings
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  tabsContainer: {
    display: 'flex',
    gap: '0.5rem',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '1rem',
    marginBottom: '2rem',
  },
  tabBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    padding: '0.6rem 1.2rem',
    fontSize: '0.95rem',
    fontWeight: '600',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'var(--transition-fast)',
  },
  activeTabBtn: {
    background: 'rgba(255, 255, 255, 0.08)',
    color: '#fff',
    border: '1px solid var(--border-glass)',
  },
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
  fieldBuilder: {
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-glass)',
    padding: '1rem',
    borderRadius: '8px',
  },
  tempFieldsBox: {
    marginTop: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  tempFieldRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(255,255,255,0.04)',
    padding: '0.4rem 0.8rem',
    borderRadius: '6px',
    fontSize: '0.85rem',
    color: '#fff',
  },
  fieldRemoveBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--danger)',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
  fieldSchemaTag: {
    display: 'inline-block',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-glass)',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    marginRight: '0.5rem',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  }
};
