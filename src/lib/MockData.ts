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

// Initial Seeds
const DEFAULT_SESSION: UserSession = {
  name: "Marcus Vance",
  email: "marcus.v@company.com",
  role: "Admin",
  department: "Operations"
};

const DEFAULT_ORG: OrgConfig = {
  companyName: "AssetFlow Corp",
  departments: ["Engineering", "HR", "Operations", "Sales", "Finance"],
  allocationLimit: 3
};

const DEFAULT_AUDITS: AuditCycle[] = [
  {
    id: "AUD-2026-Q2",
    name: "Q2 Hardware Compliance Audit",
    startDate: "2026-06-15",
    status: "Completed",
    checklist: {
      "AST-1001": { verified: true, condition: "New", notes: "Verified in rack bay 1." },
      "AST-1002": { verified: true, condition: "Good", notes: "Assigned to Jenkins." }
    }
  },
  {
    id: "AUD-2026-Q3",
    name: "Q3 Global Inventory Audit",
    startDate: "2026-07-10",
    status: "Active",
    checklist: {
      "AST-1001": { verified: true, condition: "New", notes: "Scanned QR code." }
    }
  }
];

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: "NTF-001",
    timestamp: "2026-07-12T08:00:00Z",
    title: "Pending Booking",
    message: "New booking request pending for Boardroom Delta by Marcus Vance.",
    read: false,
    type: "info"
  },
  {
    id: "NTF-002",
    timestamp: "2026-07-12T08:15:00Z",
    title: "Critical Ticket Status",
    message: "iPad Pro 12.9\" ticket is now marked as In Progress.",
    read: true,
    type: "alert"
  }
];

// Seed state persistence
export function getSavedData<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const saved = localStorage.getItem(`assetflow_${key}`);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch (e) {
    return defaultValue;
  }
}

export function saveData<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`assetflow_${key}`, JSON.stringify(data));
  } catch (e) {}
}

export function initializeDatabase() {
  if (typeof window === 'undefined') return;
  
  if (!localStorage.getItem('assetflow_assets')) {
    localStorage.setItem('assetflow_assets', JSON.stringify([
      { id: "AST-1001", name: "MacBook Pro 16\" M3 Max", category: "Hardware", serialNumber: "C02F89DKMD6M", location: "HQ - Floor 3", condition: "New", status: "Available", purchaseDate: "2026-01-15", lastMaintenance: "2026-05-10" },
      { id: "AST-1002", name: "Dell UltraSharp 38\" Monitor", category: "Hardware", serialNumber: "CN-0F98DX-7444", location: "HQ - Floor 2", condition: "Good", status: "Assigned", assignedTo: "Sarah Jenkins", assignedEmail: "sarah.j@company.com", purchaseDate: "2025-08-20", lastMaintenance: "2026-02-12" },
      { id: "AST-2001", name: "Ergonomic Aeron Chair", category: "Furniture", serialNumber: "HM-AER-99882", location: "HQ - Floor 4", condition: "Good", status: "Assigned", assignedTo: "David Chen", assignedEmail: "david.c@company.com", purchaseDate: "2024-11-10", lastMaintenance: "2025-11-10" },
      { id: "AST-3001", name: "Tesla Model Y (Fleet #4)", category: "Vehicle", serialNumber: "5YJ3E1EB8LF8", location: "HQ Underground Parking", condition: "Good", status: "Reserved", purchaseDate: "2025-03-10", lastMaintenance: "2026-06-01" },
      { id: "AST-4001", name: "Boardroom Delta", category: "Space", serialNumber: "ROOM-DELTA", location: "HQ - Floor 5", condition: "Good", status: "Available", purchaseDate: "2023-05-01", lastMaintenance: "2026-07-01" },
      { id: "AST-4002", name: "Focus Room 102", category: "Space", serialNumber: "ROOM-102", location: "HQ - Floor 1", condition: "Fair", status: "Available", purchaseDate: "2023-05-01", lastMaintenance: "2026-04-15" },
      { id: "AST-1003", name: "iPad Pro 12.9\"", category: "Hardware", serialNumber: "DMPX88DDKD", location: "HQ - Floor 3", condition: "Fair", status: "Maintenance", purchaseDate: "2025-01-10", lastMaintenance: "2026-07-10" }
    ]));
  }
  if (!localStorage.getItem('assetflow_bookings')) {
    localStorage.setItem('assetflow_bookings', JSON.stringify([
      { id: "BKG-2001", resourceId: "AST-3001", resourceName: "Tesla Model Y (Fleet #4)", resourceCategory: "Vehicle", requestedBy: "Elena Rostova", requestedByEmail: "elena.r@company.com", date: "2026-07-14", startTime: "09:00", endTime: "17:00", status: "Approved", purpose: "Client site visits" },
      { id: "BKG-2002", resourceId: "AST-4001", resourceName: "Boardroom Delta", resourceCategory: "Space", requestedBy: "Marcus Vance", requestedByEmail: "marcus.v@company.com", date: "2026-07-13", startTime: "14:00", endTime: "15:30", status: "Pending", purpose: "Q3 Project Review" }
    ]));
  }
  if (!localStorage.getItem('assetflow_tickets')) {
    localStorage.setItem('assetflow_tickets', JSON.stringify([
      { id: "TKT-3001", assetId: "AST-1003", assetName: "iPad Pro 12.9\"", reportedBy: "Alex Wong", reportedDate: "2026-07-10", issueDescription: "Battery drains rapidly; drops from 80% to 10% in less than 30 minutes.", priority: "Medium", status: "In Progress", costEstimate: 120 }
    ]));
  }
  if (!localStorage.getItem('assetflow_logs')) {
    localStorage.setItem('assetflow_logs', JSON.stringify([
      { id: "LOG-001", timestamp: "2026-07-12T08:00:00Z", user: "System", action: "Maintenance Update", details: "iPad Pro 12.9\" status changed to Maintenance.", type: "warning" },
      { id: "LOG-002", timestamp: "2026-07-12T08:15:00Z", user: "Elena Rostova", action: "New Reservation", details: "Requested booking for Tesla Model Y (Fleet #4) on 2026-07-14.", type: "info" }
    ]));
  }
  if (!localStorage.getItem('assetflow_session')) {
    localStorage.setItem('assetflow_session', JSON.stringify(DEFAULT_SESSION));
  }
  if (!localStorage.getItem('assetflow_org')) {
    localStorage.setItem('assetflow_org', JSON.stringify(DEFAULT_ORG));
  }
  if (!localStorage.getItem('assetflow_audits')) {
    localStorage.setItem('assetflow_audits', JSON.stringify(DEFAULT_AUDITS));
  }
  if (!localStorage.getItem('assetflow_notifications')) {
    localStorage.setItem('assetflow_notifications', JSON.stringify(DEFAULT_NOTIFICATIONS));
  }
}

import {
  dbGetAssets,
  dbSaveAssets,
  dbGetBookings,
  dbSaveBookings,
  dbGetTickets,
  dbSaveTickets,
  dbGetLogs,
  dbSaveLogs,
  dbGetOrg,
  dbSaveOrg,
  dbGetAudits,
  dbSaveAudits,
  dbGetNotifications,
  dbSaveNotifications
} from "@/app/actions/dbActions";

// Data Getters/Setters
export async function getAssets(): Promise<Asset[]> { 
  return await dbGetAssets(); 
}
export async function saveAssets(assets: Asset[]): Promise<void> { 
  await dbSaveAssets(assets); 
}

export async function getBookings(): Promise<Booking[]> { 
  return await dbGetBookings(); 
}
export async function saveBookings(bookings: Booking[]): Promise<void> { 
  await dbSaveBookings(bookings); 
}

export async function getTickets(): Promise<MaintenanceTicket[]> { 
  return await dbGetTickets(); 
}
export async function saveTickets(tickets: MaintenanceTicket[]): Promise<void> { 
  await dbSaveTickets(tickets); 
}

export async function getLogs(): Promise<ActivityLog[]> { 
  return await dbGetLogs(); 
}
export async function saveLogs(logs: ActivityLog[]): Promise<void> { 
  await dbSaveLogs(logs); 
}

export function getSession(): UserSession { return getSavedData<UserSession>('session', DEFAULT_SESSION); }
export function saveSession(session: UserSession): void { 
  saveData('session', session); 
  // Also save specific profile for user's email
  if (session.email) {
    saveData(`session_${session.email}`, session);
  }
}

export function initializeFirebaseSession(user: { email: string | null; displayName?: string | null }): UserSession {
  if (!user) return DEFAULT_SESSION;
  const email = user.email || 'user@company.com';
  const name = user.displayName || email.split('@')[0];
  
  const savedSession = getSavedData<UserSession>(`session_${email}`, {
    name,
    email,
    role: (email === 'vyasvishal106@gmail.com' || email.includes('admin')) ? 'Admin' : 'Employee',
    department: 'Engineering'
  });
  
  saveData('session', savedSession);
  return savedSession;
}

export async function getOrg(): Promise<OrgConfig> { 
  return await dbGetOrg(); 
}
export async function saveOrg(org: OrgConfig): Promise<void> { 
  await dbSaveOrg(org); 
}

export async function getAudits(): Promise<AuditCycle[]> { 
  return await dbGetAudits(); 
}
export async function saveAudits(audits: AuditCycle[]): Promise<void> { 
  await dbSaveAudits(audits); 
}

export async function getNotifications(): Promise<AppNotification[]> { 
  return await dbGetNotifications(); 
}
export async function saveNotifications(notifications: AppNotification[]): Promise<void> { 
  await dbSaveNotifications(notifications); 
}

export function getUserRole(): UserRole {
  return getSession().role;
}

export async function logAction(user: string, action: string, details: string, type: ActivityLog['type'] = 'info'): Promise<void> {
  const logs = await getLogs();
  const newLog: ActivityLog = {
    id: `LOG-${Date.now()}`,
    timestamp: new Date().toISOString(),
    user,
    action,
    details,
    type
  };
  await saveLogs([newLog, ...logs].slice(0, 100));

  // Also push a notification for alerts or successes
  if (type === 'danger' || type === 'success') {
    const notifications = await getNotifications();
    const newNotif: AppNotification = {
      id: `NTF-${Date.now()}`,
      timestamp: new Date().toISOString(),
      title: action,
      message: details,
      read: false,
      type: type === 'danger' ? 'alert' : 'success'
    };
    await saveNotifications([newNotif, ...notifications]);
  }
}
