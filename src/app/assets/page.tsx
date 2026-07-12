'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  getAssets, 
  saveAssets, 
  getUserRole, 
  getSession,
  logAction, 
  Asset, 
  AssetCategory, 
  AssetStatus, 
  AssetCondition,
  UserRole,
  UserSession
} from '@/lib/MockData';
import { dbGetCategories } from '@/app/actions/employeeActions';

// Inner component that handles search params
function AssetsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<UserRole>('Employee');
  const [session, setSession] = useState<UserSession | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [dbCategories, setDbCategories] = useState<string[]>([]);
  
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  
  // Selected Asset for details
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  
  // Modals / Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  
  // New/Edit form fields
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<string>('Hardware');
  const [formSerial, setFormSerial] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formCondition, setFormCondition] = useState<AssetCondition>('New');
  const [formStatus, setFormStatus] = useState<AssetStatus>('Available');
  const [formAssignedTo, setFormAssignedTo] = useState('');
  const [formAssignedEmail, setFormAssignedEmail] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formCost, setFormCost] = useState('');
  const [formIsBookable, setFormIsBookable] = useState(false);

  useEffect(() => {
    const activeSession = getSession();
    setSession(activeSession);
    const activeRole = activeSession.role;
    setRole(activeRole);
    
    getAssets().then(setAssets);
    dbGetCategories().then(cats => setDbCategories(cats.map(c => c.name)));
    
    // Automatically trigger "New Asset" form if redirecting from dashboard with action=new
    if (searchParams.get('action') === 'new' && activeRole === 'Operations') {
      openAddForm();
    }
  }, [searchParams]);

  const openAddForm = () => {
    setEditingAsset(null);
    setFormName('');
    setFormCategory('Hardware');
    setFormSerial('');
    setFormLocation('');
    setFormCondition('New');
    setFormStatus('Available');
    setFormAssignedTo('');
    setFormAssignedEmail('');
    setFormNotes('');
    setFormCost('');
    setFormIsBookable(false);
    setIsFormOpen(true);
  };

  const openEditForm = (asset: Asset) => {
    setEditingAsset(asset);
    setFormName(asset.name);
    setFormCategory(asset.category);
    setFormSerial(asset.serialNumber);
    setFormLocation(asset.location);
    setFormCondition(asset.condition);
    setFormStatus(asset.status);
    setFormAssignedTo(asset.assignedTo || '');
    setFormAssignedEmail(asset.assignedEmail || '');
    setFormNotes(asset.notes || '');
    setFormCost(asset.acquisitionCost !== undefined ? String(asset.acquisitionCost) : '');
    setFormIsBookable(asset.isBookable || false);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this asset from catalog?')) return;
    const updated = assets.filter(a => a.id !== id);
    await saveAssets(updated);
    setAssets(updated);
    if (selectedAsset?.id === id) {
      setSelectedAsset(null);
    }
    await logAction(role, 'Asset Deletion', `Deleted asset ID ${id} from database.`, 'danger');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formSerial || !formLocation) {
      alert('Please fill out all required fields.');
      return;
    }

    if (editingAsset) {
      // Edit mode
      const updated = assets.map(a => {
        if (a.id === editingAsset.id) {
          return {
            ...a,
            name: formName,
            category: formCategory,
            serialNumber: formSerial,
            location: formLocation,
            condition: formCondition,
            status: formStatus,
            assignedTo: formStatus === 'Assigned' ? formAssignedTo : undefined,
            assignedEmail: formStatus === 'Assigned' ? formAssignedEmail : undefined,
            notes: formNotes,
            acquisitionCost: formCost ? parseFloat(formCost) : undefined,
            isBookable: formIsBookable
          };
        }
        return a;
      });
      await saveAssets(updated);
      setAssets(updated);
      setSelectedAsset(updated.find(a => a.id === editingAsset.id) || null);
      await logAction(role, 'Asset Update', `Updated asset ${editingAsset.id} (${formName}).`, 'info');
    } else {
      // Add mode
      const nextId = assets.length + 1001;
      const assetTag = `AF-${String(nextId).padStart(4, '0')}`;
      const newAsset: Asset = {
        id: assetTag,
        assetTag: assetTag,
        name: formName,
        category: formCategory,
        serialNumber: formSerial,
        location: formLocation,
        condition: formCondition,
        status: formStatus,
        assignedTo: formStatus === 'Assigned' ? formAssignedTo : undefined,
        assignedEmail: formStatus === 'Assigned' ? formAssignedEmail : undefined,
        purchaseDate: new Date().toISOString().split('T')[0],
        lastMaintenance: new Date().toISOString().split('T')[0],
        notes: formNotes,
        acquisitionCost: formCost ? parseFloat(formCost) : undefined,
        isBookable: formIsBookable
      };
      const updated = [...assets, newAsset];
      await saveAssets(updated);
      setAssets(updated);
      await logAction(role, 'Asset Creation', `Registered new asset ${newAsset.id} (${newAsset.name}).`, 'success');
    }

    setIsFormOpen(false);
  };

  // Filtered Assets
  const filteredAssets = assets.filter(asset => {
    // Employee view limit: Only own assets
    if (role === 'Employee' && asset.assignedEmail?.toLowerCase() !== session?.email?.toLowerCase()) {
      return false;
    }
    const matchesSearch = asset.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          asset.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          asset.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || asset.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || asset.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Enterprise Assets</h1>
          <p className="page-subtitle">Track hardware, office furnishings, fleets, and workspaces.</p>
        </div>
        {role === 'Operations' && (
          <button onClick={openAddForm} className="btn btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Register Asset
          </button>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="glass-card" style={styles.toolbar}>
        <div style={styles.searchWrapper}>
          <svg style={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input 
            type="text" 
            placeholder="Search by ID, name, or serial number..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        
        <div style={styles.filtersWrapper}>
          <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="form-select"
            >
              <option value="All">All Categories</option>
              {dbCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
            <select 
              value={selectedStatus} 
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="form-select"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Assigned">Assigned</option>
              <option value="Reserved">Reserved</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        </div>
      </div>

      <div style={styles.layoutSplit}>
        {/* Assets List */}
        <div className="glass-card" style={styles.listCard}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Asset Name</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Condition</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No assets found matching filters.
                    </td>
                  </tr>
                ) : (
                  filteredAssets.map((asset) => (
                    <tr 
                      key={asset.id} 
                      onClick={() => setSelectedAsset(asset)}
                      style={{ cursor: 'pointer', background: selectedAsset?.id === asset.id ? 'rgba(255,255,255,0.03)' : 'transparent' }}
                    >
                      <td style={{ fontWeight: '700', color: 'var(--primary)' }}>{asset.id}</td>
                      <td>
                        <div style={styles.tableNameCell}>
                          <span style={styles.tableName}>{asset.name}</span>
                          <span style={styles.tableSub}>{asset.location}</span>
                        </div>
                      </td>
                      <td>{asset.category}</td>
                      <td>
                        <span className={`badge ${
                          asset.status === 'Available' ? 'badge-success' : 
                          asset.status === 'Assigned' ? 'badge-info' : 
                          asset.status === 'Reserved' ? 'badge-warning' : 'badge-danger'
                        }`}>
                          {asset.status}
                        </span>
                      </td>
                      <td>{asset.condition}</td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div style={styles.actionButtons}>
                          <button onClick={() => setSelectedAsset(asset)} style={styles.actionBtn} title="View Details">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                          {role === 'Operations' && (
                            <>
                              <button onClick={() => openEditForm(asset)} style={styles.actionBtn} title="Edit Asset">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                </svg>
                              </button>
                              <button onClick={() => handleDelete(asset.id)} style={{ ...styles.actionBtn, color: 'var(--danger)' }} title="Delete Asset">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                              </button>
                            </>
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

        {/* Selected Asset Details / QR code Panel */}
        <div className="glass-card" style={styles.detailCard}>
          {selectedAsset ? (
            <div style={styles.detailWrapper}>
              <div style={styles.detailHeader}>
                <span style={styles.detailCategory}>{selectedAsset.category}</span>
                <h3 style={styles.detailName}>{selectedAsset.name}</h3>
                <span style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '0.9rem' }}>{selectedAsset.id}</span>
              </div>

              {/* simulated QR code card */}
              <div style={styles.qrContainer}>
                <div style={styles.qrMock}>
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
                    <rect x="2" y="2" width="6" height="6" /><rect x="16" y="2" width="6" height="6" /><rect x="2" y="16" width="6" height="6" />
                    <path d="M9 5h6v2H9V5zm7 11h2v6h-2v-6zm3-5h3v2h-3v-2zm-8 8h3v3h-3v-3zm0-8h3v3h-3v-3z" />
                  </svg>
                </div>
                <div style={styles.qrMeta}>
                  <span style={styles.qrLabel}>Asset Tag Verification</span>
                  <span style={styles.qrSub}>Scan code with tablet device to audit asset condition instantly.</span>
                </div>
              </div>

              <div style={styles.detailInfoGrid}>
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Serial Number</span>
                  <span style={styles.infoVal}>{selectedAsset.serialNumber}</span>
                </div>
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Location</span>
                  <span style={styles.infoVal}>{selectedAsset.location}</span>
                </div>
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Status</span>
                  <span className={`badge ${
                    selectedAsset.status === 'Available' ? 'badge-success' : 
                    selectedAsset.status === 'Assigned' ? 'badge-info' : 
                    selectedAsset.status === 'Reserved' ? 'badge-warning' : 'badge-danger'
                  }`} style={{ alignSelf: 'flex-start' }}>
                    {selectedAsset.status}
                  </span>
                </div>
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Condition</span>
                  <span style={styles.infoVal}>{selectedAsset.condition}</span>
                </div>
                {selectedAsset.status === 'Assigned' && selectedAsset.assignedTo && (
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Assigned Custodian</span>
                    <span style={styles.infoVal}>{selectedAsset.assignedTo} ({selectedAsset.assignedEmail})</span>
                  </div>
                )}
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Purchase Date</span>
                  <span style={styles.infoVal}>{selectedAsset.purchaseDate}</span>
                </div>
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Last Audit/Maint.</span>
                  <span style={styles.infoVal}>{selectedAsset.lastMaintenance}</span>
                </div>
                {selectedAsset.acquisitionCost !== undefined && (
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Acquisition Cost</span>
                    <span style={styles.infoVal}>${selectedAsset.acquisitionCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div style={styles.infoRow}>
                  <span style={styles.infoLabel}>Booking Type</span>
                  <span style={styles.infoVal}>{selectedAsset.isBookable ? 'Shared / Bookable' : 'Direct Custody'}</span>
                </div>
              </div>

              {selectedAsset.notes && (
                <div style={styles.notesContainer}>
                  <span style={styles.notesLabel}>Notes / Instructions</span>
                  <p style={styles.notesText}>{selectedAsset.notes}</p>
                </div>
              )}

              <div style={styles.detailActions}>
                {role === 'Employee' && selectedAsset.status !== 'Maintenance' && (
                  <button onClick={() => router.push(`/maintenance?report=${selectedAsset.id}`)} className="btn btn-danger" style={{ width: '100%' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    Report Issue
                  </button>
                )}
                {role === 'Operations' && (
                  <button onClick={() => openEditForm(selectedAsset)} className="btn btn-secondary" style={{ width: '100%' }}>
                    Modify Asset Info
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div style={styles.emptyDetail}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
              <p>Select an asset from catalog to inspect details, verify audits, or manage records.</p>
            </div>
          )}
        </div>
      </div>

      {/* Overlay Modal for Register/Edit Form */}
      {isFormOpen && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h3>{editingAsset ? 'Modify Asset Profile' : 'Register New Asset'}</h3>
              <button onClick={() => setIsFormOpen(false)} style={styles.modalCloseBtn}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSave} style={styles.form}>
              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Asset Name *</label>
                  <input 
                    type="text" 
                    value={formName} 
                    onChange={(e) => setFormName(e.target.value)} 
                    placeholder="e.g. Dell Latitude 5440"
                    className="form-input" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ width: '180px' }}>
                  <label className="form-label">Category *</label>
                  <select 
                    value={formCategory} 
                    onChange={(e) => setFormCategory(e.target.value)} 
                    className="form-select"
                  >
                    {dbCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Serial Number / Asset Tag *</label>
                  <input 
                    type="text" 
                    value={formSerial} 
                    onChange={(e) => setFormSerial(e.target.value)} 
                    placeholder="e.g. SN-998822"
                    className="form-input" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Location / Storage Bay *</label>
                  <input 
                    type="text" 
                    value={formLocation} 
                    onChange={(e) => setFormLocation(e.target.value)} 
                    placeholder="e.g. HQ - Floor 3 (IT)"
                    className="form-input" 
                    required 
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Asset Condition *</label>
                  <select 
                    value={formCondition} 
                    onChange={(e) => setFormCondition(e.target.value as AssetCondition)} 
                    className="form-select"
                  >
                    <option value="New">New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Poor">Poor</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Availability Status *</label>
                  <select 
                    value={formStatus} 
                    onChange={(e) => setFormStatus(e.target.value as AssetStatus)} 
                    className="form-select"
                  >
                    <option value="Available">Available</option>
                    <option value="Assigned">Assigned</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              {formStatus === 'Assigned' && (
                <div style={styles.formRow}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Custodian Name *</label>
                    <input 
                      type="text" 
                      value={formAssignedTo} 
                      onChange={(e) => setFormAssignedTo(e.target.value)} 
                      placeholder="Sarah Jenkins"
                      className="form-input" 
                      required 
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="form-label">Custodian Email *</label>
                    <input 
                      type="email" 
                      value={formAssignedEmail} 
                      onChange={(e) => setFormAssignedEmail(e.target.value)} 
                      placeholder="sarah.j@company.com"
                      className="form-input" 
                      required 
                    />
                  </div>
                </div>
              )}

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Acquisition Cost ($)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="e.g. 1299.99"
                    value={formCost} 
                    onChange={(e) => setFormCost(e.target.value)} 
                    className="form-input" 
                  />
                </div>
                <div className="form-group" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.8rem' }}>
                  <input 
                    type="checkbox" 
                    id="isBookableCheckbox"
                    checked={formIsBookable} 
                    onChange={(e) => setFormIsBookable(e.target.checked)} 
                    style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                  />
                  <label htmlFor="isBookableCheckbox" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
                    Shared / Bookable Resource
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Internal notes / audit record details</label>
                <textarea 
                  value={formNotes} 
                  onChange={(e) => setFormNotes(e.target.value)} 
                  placeholder="Notes on usage limits, power ratings, key ownership instructions."
                  className="form-textarea"
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setIsFormOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAsset ? 'Save Changes' : 'Register Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Wrapper to support Suspense for useSearchParams()
export default function AssetsPage() {
  return (
    <Suspense fallback={<div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>Loading Inventory Panel...</div>}>
      <AssetsContent />
    </Suspense>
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
  filtersWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  layoutSplit: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '1.5rem',
    alignItems: 'start',
  },
  listCard: {
    padding: '1.25rem',
  },
  detailCard: {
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
  actionButtons: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
  },
  actionBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '0.4rem',
    borderRadius: '4px',
    transition: 'var(--transition-fast)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  detailHeader: {
    display: 'flex',
    flexDirection: 'column',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '1rem',
  },
  detailCategory: {
    fontSize: '0.8rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em',
  },
  detailName: {
    fontSize: '1.4rem',
    fontWeight: '700',
    color: '#fff',
    margin: '0.25rem 0',
  },
  qrContainer: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-glass)',
    borderRadius: '10px',
    padding: '0.8rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  qrMock: {
    background: '#fff',
    borderRadius: '6px',
    padding: '0.4rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  qrMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
  },
  qrLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#fff',
  },
  qrSub: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    lineHeight: '1.2',
  },
  detailInfoGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.9rem',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
  },
  infoLabel: {
    color: 'var(--text-secondary)',
  },
  infoVal: {
    color: '#fff',
    fontWeight: '500',
  },
  notesContainer: {
    background: 'rgba(99, 102, 241, 0.03)',
    border: '1px dashed rgba(99, 102, 241, 0.25)',
    borderRadius: '8px',
    padding: '0.8rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  notesLabel: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--primary)',
  },
  notesText: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
  },
  detailActions: {
    marginTop: '0.5rem',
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
    maxWidth: '650px',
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
