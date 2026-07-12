export type AssetCategory = 'Hardware' | 'Furniture' | 'Vehicle' | 'Space';
export type AssetStatus = 'Available' | 'Assigned' | 'Reserved' | 'Maintenance';
export type AssetCondition = 'New' | 'Good' | 'Fair' | 'Poor';

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  serialNumber: string;
  location: string;
  condition: AssetCondition;
  status: AssetStatus;
  assignedTo?: string; // User name
  assignedEmail?: string;
  purchaseDate: string;
  lastMaintenance: string;
  notes?: string;
}

export interface Booking {
  id: string;
  resourceId: string; // References asset id
  resourceName: string;
  resourceCategory: AssetCategory;
  requestedBy: string;
  requestedByEmail: string;
  date: string;
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "11:00"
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
  status: 'Open' | 'In Progress' | 'Resolved';
  costEstimate?: number;
  completionDate?: string;
  notes?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
  type: 'info' | 'success' | 'warning' | 'danger';
}

export type UserRole = 'Employee' | 'Operations' | 'Admin';

// Default Seed Data
const INITIAL_ASSETS: Asset[] = [
  {
    id: "AST-1001",
    name: "MacBook Pro 16\" M3 Max",
    category: "Hardware",
    serialNumber: "C02F89DKMD6M",
    location: "HQ - Floor 3 (IT Depot)",
    condition: "New",
    status: "Available",
    purchaseDate: "2026-01-15",
    lastMaintenance: "2026-05-10",
    notes: "Allocated for high-performance engineering workloads."
  },
  {
    id: "AST-1002",
    name: "Dell UltraSharp 38\" Curved Monitor",
    category: "Hardware",
    serialNumber: "CN-0F98DX-7444",
    location: "HQ - Floor 2 (Engineering Panel)",
    condition: "Good",
    status: "Assigned",
    assignedTo: "Sarah Jenkins",
    assignedEmail: "sarah.j@company.com",
    purchaseDate: "2025-08-20",
    lastMaintenance: "2026-02-12"
  },
  {
    id: "AST-2001",
    name: "Ergonomic Mesh Chair (Aeron)",
    category: "Furniture",
    serialNumber: "HM-AER-99882",
    location: "HQ - Floor 4 (Product Team)",
    condition: "Good",
    status: "Assigned",
    assignedTo: "David Chen",
    assignedEmail: "david.c@company.com",
    purchaseDate: "2024-11-10",
    lastMaintenance: "2025-11-10"
  },
  {
    id: "AST-3001",
    name: "Tesla Model Y (Fleet #4)",
    category: "Vehicle",
    serialNumber: "5YJ3E1EB8LF8",
    location: "HQ Underground Parking - Bay 12",
    condition: "Good",
    status: "Reserved",
    purchaseDate: "2025-03-10",
    lastMaintenance: "2026-06-01",
    notes: "Requires charging after long trips. EV Tag #04."
  },
  {
    id: "AST-4001",
    name: "Boardroom Delta (Video Conf)",
    category: "Space",
    serialNumber: "ROOM-DELTA",
    location: "HQ - Floor 5",
    condition: "Good",
    status: "Available",
    purchaseDate: "2023-05-01",
    lastMaintenance: "2026-07-01",
    notes: "Equipped with dual 75\" displays and spatial audio conferencing."
  },
  {
    id: "AST-4002",
    name: "Focus Room 102",
    category: "Space",
    serialNumber: "ROOM-102",
    location: "HQ - Floor 1",
    condition: "Fair",
    status: "Available",
    purchaseDate: "2023-05-01",
    lastMaintenance: "2026-04-15"
  },
  {
    id: "AST-1003",
    name: "iPad Pro 12.9\" (Testing Lab)",
    category: "Hardware",
    serialNumber: "DMPX88DDKD",
    location: "HQ - Floor 3 (QA Lab)",
    condition: "Fair",
    status: "Maintenance",
    purchaseDate: "2025-01-10",
    lastMaintenance: "2026-07-10",
    notes: "Battery issues. Sent for replacement diagnostic."
  }
];

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: "BKG-2001",
    resourceId: "AST-3001",
    resourceName: "Tesla Model Y (Fleet #4)",
    resourceCategory: "Vehicle",
    requestedBy: "Elena Rostova",
    requestedByEmail: "elena.r@company.com",
    date: "2026-07-14",
    startTime: "09:00",
    endTime: "17:00",
    status: "Approved",
    purpose: "Client site visits in North District"
  },
  {
    id: "BKG-2002",
    resourceId: "AST-4001",
    resourceName: "Boardroom Delta (Video Conf)",
    resourceCategory: "Space",
    requestedBy: "Marcus Vance",
    requestedByEmail: "marcus.v@company.com",
    date: "2026-07-13",
    startTime: "14:00",
    endTime: "15:30",
    status: "Pending",
    purpose: "Q3 Project Review with Board of Directors"
  }
];

const INITIAL_TICKETS: MaintenanceTicket[] = [
  {
    id: "TKT-3001",
    assetId: "AST-1003",
    assetName: "iPad Pro 12.9\" (Testing Lab)",
    reportedBy: "Alex Wong",
    reportedDate: "2026-07-10",
    issueDescription: "Battery drains rapidly; drops from 80% to 10% in less than 30 minutes.",
    priority: "Medium",
    status: "In Progress",
    costEstimate: 120,
    notes: "Authorized repair center dispatch. Scheduled pickup."
  }
];

const INITIAL_LOGS: ActivityLog[] = [
  {
    id: "LOG-001",
    timestamp: "2026-07-12T08:00:00Z",
    user: "System",
    action: "Maintenance Update",
    details: "iPad Pro 12.9\" status changed to Maintenance.",
    type: "warning"
  },
  {
    id: "LOG-002",
    timestamp: "2026-07-12T08:15:00Z",
    user: "Elena Rostova",
    action: "New Reservation",
    details: "Requested booking for Tesla Model Y (Fleet #4) on 2026-07-14.",
    type: "info"
  },
  {
    id: "LOG-003",
    timestamp: "2026-07-12T08:30:00Z",
    user: "Admin",
    action: "Approval",
    details: "Booking BKG-2001 for Tesla Model Y approved.",
    type: "success"
  }
];

// LocalStorage helpers with hydration fallback
export function getSavedData<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const saved = localStorage.getItem(`assetflow_${key}`);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch (e) {
    console.error(`Error loading state ${key}`, e);
    return defaultValue;
  }
}

export function saveData<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`assetflow_${key}`, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving state ${key}`, e);
  }
}

export function initializeDatabase() {
  if (typeof window === 'undefined') return;
  if (!localStorage.getItem('assetflow_assets')) {
    saveData('assets', INITIAL_ASSETS);
  }
  if (!localStorage.getItem('assetflow_bookings')) {
    saveData('bookings', INITIAL_BOOKINGS);
  }
  if (!localStorage.getItem('assetflow_tickets')) {
    saveData('tickets', INITIAL_TICKETS);
  }
  if (!localStorage.getItem('assetflow_logs')) {
    saveData('logs', INITIAL_LOGS);
  }
  if (!localStorage.getItem('assetflow_user_role')) {
    saveData('user_role', 'Admin');
  }
}

export function getAssets(): Asset[] {
  return getSavedData<Asset[]>('assets', INITIAL_ASSETS);
}

export function saveAssets(assets: Asset[]): void {
  saveData('assets', assets);
}

export function getBookings(): Booking[] {
  return getSavedData<Booking[]>('bookings', INITIAL_BOOKINGS);
}

export function saveBookings(bookings: Booking[]): void {
  saveData('bookings', bookings);
}

export function getTickets(): MaintenanceTicket[] {
  return getSavedData<MaintenanceTicket[]>('tickets', INITIAL_TICKETS);
}

export function saveTickets(tickets: MaintenanceTicket[]): void {
  saveData('tickets', tickets);
}

export function getLogs(): ActivityLog[] {
  return getSavedData<ActivityLog[]>('logs', INITIAL_LOGS);
}

export function saveLogs(logs: ActivityLog[]): void {
  saveData('logs', logs);
}

export function getUserRole(): UserRole {
  return getSavedData<UserRole>('user_role', 'Admin');
}

export function saveUserRole(role: UserRole): void {
  saveData('user_role', role);
}

export function logAction(user: string, action: string, details: string, type: ActivityLog['type'] = 'info'): void {
  const logs = getLogs();
  const newLog: ActivityLog = {
    id: `LOG-${Date.now()}`,
    timestamp: new Date().toISOString(),
    user,
    action,
    details,
    type
  };
  saveLogs([newLog, ...logs].slice(0, 100)); // Limit to last 100 logs
}
