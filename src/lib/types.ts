export type AssetCategory = 'Hardware' | 'Furniture' | 'Vehicle' | 'Space';
export type AssetStatus = 'Available' | 'Assigned' | 'Reserved' | 'Maintenance' | 'Lost' | 'Retired' | 'Disposed';
export type AssetCondition = 'New' | 'Good' | 'Fair' | 'Poor';

export interface Asset {
  id: string;
  name: string;
  category: string;
  serialNumber: string;
  location: string;
  condition: AssetCondition;
  status: AssetStatus;
  assignedTo?: string;
  assignedEmail?: string;
  purchaseDate: string;
  lastMaintenance: string;
  notes?: string;
  assetTag?: string;
  acquisitionCost?: number;
  isBookable?: boolean;
  expectedReturnDate?: string;
}

export interface Booking {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceCategory: string;
  requestedBy: string;
  requestedByEmail: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  purpose: string;
}

export interface MaintenanceTicket {
  id: string;
  assetId: string;
  assetName: string;
  reportedBy: string;
  reportedDate: string;
  issueDescription: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'Approved' | 'Rejected' | 'In Progress' | 'Resolved';
  costEstimate?: number;
  completionDate?: string;
  notes?: string;
  technician?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
  type: 'info' | 'success' | 'warning' | 'danger';
}

export type UserRole = 'Employee' | 'Operations' | 'Admin' | 'Department Head';

export interface UserSession {
  name: string;
  email: string;
  role: UserRole;
  department: string;
}

export interface OrgConfig {
  companyName: string;
  departments: string[];
  allocationLimit: number;
}

export interface AuditCycle {
  id: string;
  name: string;
  startDate: string;
  status: 'Active' | 'Completed';
  checklist: Record<string, { verified: boolean; condition: AssetCondition; notes: string }>; // Keyed by Asset ID
}

export interface AppNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  read: boolean;
  type: 'info' | 'alert' | 'success';
}

export interface Employee {
  email: string;
  name: string;
  department: string;
  role: 'Employee' | 'Operations' | 'Admin' | 'Department Head';
  status: 'Active' | 'Inactive';
}

export interface AssetCategoryDetail {
  name: string;
  customFields: Record<string, string>;
}
