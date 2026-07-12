"use server";

import sql from "@/lib/db";
import { 
  Asset, 
  Booking, 
  MaintenanceTicket, 
  ActivityLog, 
  OrgConfig, 
  AuditCycle, 
  AppNotification 
} from "@/lib/MockData";

export async function initDatabaseTables() {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("placeholder")) {
    console.warn("DATABASE_URL is a placeholder. Skipping Neon DB setup.");
    return;
  }

  try {
    // Departments table
    await sql`
      CREATE TABLE IF NOT EXISTS departments (
        id SERIAL PRIMARY KEY,
        name VARCHAR UNIQUE NOT NULL,
        head VARCHAR,
        parent_dept VARCHAR,
        status VARCHAR DEFAULT 'Active'
      )
    `;

    // Categories table
    await sql`
      CREATE TABLE IF NOT EXISTS categories (
        name VARCHAR PRIMARY KEY,
        custom_fields JSONB DEFAULT '{}'::jsonb
      )
    `;

    // Employee directory table
    await sql`
      CREATE TABLE IF NOT EXISTS employee_directory (
        email VARCHAR PRIMARY KEY,
        name VARCHAR NOT NULL,
        department VARCHAR NOT NULL,
        role VARCHAR DEFAULT 'Employee',
        status VARCHAR DEFAULT 'Active'
      )
    `;

    // 1. Create assets table
    await sql`
      CREATE TABLE IF NOT EXISTS assets (
        id VARCHAR PRIMARY KEY,
        name VARCHAR NOT NULL,
        category VARCHAR NOT NULL,
        serial_number VARCHAR NOT NULL,
        location VARCHAR NOT NULL,
        condition VARCHAR NOT NULL,
        status VARCHAR NOT NULL,
        assigned_to VARCHAR,
        assigned_email VARCHAR,
        purchase_date VARCHAR NOT NULL,
        last_maintenance VARCHAR NOT NULL,
        notes TEXT,
        asset_tag VARCHAR,
        acquisition_cost NUMERIC,
        is_bookable BOOLEAN DEFAULT FALSE,
        expected_return_date VARCHAR
      )
    `;

    // Ensure columns exist on legacy databases
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS asset_tag VARCHAR`;
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS acquisition_cost NUMERIC`;
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS is_bookable BOOLEAN DEFAULT FALSE`;
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS expected_return_date VARCHAR`;

    // 2. Create bookings table
    await sql`
      CREATE TABLE IF NOT EXISTS bookings (
        id VARCHAR PRIMARY KEY,
        resource_id VARCHAR NOT NULL,
        resource_name VARCHAR NOT NULL,
        resource_category VARCHAR NOT NULL,
        requested_by VARCHAR NOT NULL,
        requested_by_email VARCHAR NOT NULL,
        booking_date VARCHAR NOT NULL,
        start_time VARCHAR NOT NULL,
        end_time VARCHAR NOT NULL,
        status VARCHAR NOT NULL,
        purpose VARCHAR NOT NULL
      )
    `;

    // 3. Create maintenance_tickets table
    await sql`
      CREATE TABLE IF NOT EXISTS maintenance_tickets (
        id VARCHAR PRIMARY KEY,
        asset_id VARCHAR NOT NULL,
        asset_name VARCHAR NOT NULL,
        reported_by VARCHAR NOT NULL,
        reported_date VARCHAR NOT NULL,
        issue_description TEXT NOT NULL,
        priority VARCHAR NOT NULL,
        status VARCHAR NOT NULL,
        cost_estimate NUMERIC,
        completion_date VARCHAR,
        notes TEXT,
        technician VARCHAR
      )
    `;

    await sql`ALTER TABLE maintenance_tickets ADD COLUMN IF NOT EXISTS technician VARCHAR`;

    // Create transfer_requests table
    await sql`
      CREATE TABLE IF NOT EXISTS transfer_requests (
        id VARCHAR PRIMARY KEY,
        asset_id VARCHAR NOT NULL,
        asset_name VARCHAR NOT NULL,
        current_holder_email VARCHAR NOT NULL,
        target_holder_email VARCHAR NOT NULL,
        target_holder_name VARCHAR NOT NULL,
        status VARCHAR NOT NULL DEFAULT 'Pending',
        request_date VARCHAR NOT NULL
      )
    `;

    // 4. Create activity_logs table
    await sql`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id VARCHAR PRIMARY KEY,
        timestamp VARCHAR NOT NULL,
        user_name VARCHAR NOT NULL,
        action VARCHAR NOT NULL,
        details TEXT NOT NULL,
        type VARCHAR NOT NULL
      )
    `;

    // 5. Create org_config table
    await sql`
      CREATE TABLE IF NOT EXISTS org_config (
        key VARCHAR PRIMARY KEY,
        company_name VARCHAR NOT NULL,
        departments TEXT[] NOT NULL,
        allocation_limit INTEGER NOT NULL
      )
    `;

    // 6. Create audit_cycles table
    await sql`
      CREATE TABLE IF NOT EXISTS audit_cycles (
        id VARCHAR PRIMARY KEY,
        name VARCHAR NOT NULL,
        start_date VARCHAR NOT NULL,
        status VARCHAR NOT NULL,
        checklist JSONB NOT NULL
      )
    `;

    // 7. Create notifications table
    await sql`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR PRIMARY KEY,
        timestamp VARCHAR NOT NULL,
        title VARCHAR NOT NULL,
        message TEXT NOT NULL,
        read BOOLEAN NOT NULL,
        type VARCHAR NOT NULL
      )
    `;
    
    // Seed default data if assets table is empty
    const assetCountResult = await sql`SELECT COUNT(*) as count FROM assets`;
    if (Number(assetCountResult[0].count) === 0) {
      await sql`
        INSERT INTO assets (id, name, category, serial_number, location, condition, status, purchase_date, last_maintenance)
        VALUES 
          ('AST-1001', 'MacBook Pro 16" M3 Max', 'Hardware', 'C02F89DKMD6M', 'HQ - Floor 3', 'New', 'Available', '2026-01-15', '2026-05-10'),
          ('AST-1002', 'Dell UltraSharp 38" Monitor', 'Hardware', 'CN-0F98DX-7444', 'HQ - Floor 2', 'Good', 'Assigned', '2025-08-20', '2026-02-12'),
          ('AST-2001', 'Ergonomic Aeron Chair', 'Furniture', 'HM-AER-99882', 'HQ - Floor 4', 'Good', 'Assigned', '2024-11-10', '2025-11-10'),
          ('AST-3001', 'Tesla Model Y (Fleet #4)', 'Vehicle', '5YJ3E1EB8LF8', 'HQ Underground Parking', 'Good', 'Reserved', '2025-03-10', '2026-06-01'),
          ('AST-4001', 'Boardroom Delta', 'Space', 'ROOM-DELTA', 'HQ - Floor 5', 'Good', 'Available', '2023-05-01', '2026-07-01'),
          ('AST-4002', 'Focus Room 102', 'Space', 'ROOM-102', 'HQ - Floor 1', 'Fair', 'Available', '2023-05-01', '2026-04-15'),
          ('AST-1003', 'iPad Pro 12.9"', 'Hardware', 'DMPX88DDKD', 'HQ - Floor 3', 'Fair', 'Maintenance', '2025-01-10', '2026-07-10')
      `;
      await sql`UPDATE assets SET assigned_to = 'Priya Patel', assigned_email = 'priya.p@company.com' WHERE id = 'AST-1002'`;
      await sql`UPDATE assets SET assigned_to = 'Aarav Sharma', assigned_email = 'aarav.s@company.com' WHERE id = 'AST-2001'`;
    }

    // Seed default org if empty
    const orgCountResult = await sql`SELECT COUNT(*) as count FROM org_config`;
    if (Number(orgCountResult[0].count) === 0) {
      await sql`
        INSERT INTO org_config (key, company_name, departments, allocation_limit)
        VALUES ('main', 'AssetFlow Corp', ARRAY['Engineering', 'HR', 'Operations', 'Sales', 'Finance'], 3)
      `;
    }

    // Seed default bookings if empty
    const bookingCountResult = await sql`SELECT COUNT(*) as count FROM bookings`;
    if (Number(bookingCountResult[0].count) === 0) {
      await sql`
        INSERT INTO bookings (id, resource_id, resource_name, resource_category, requested_by, requested_by_email, booking_date, start_time, end_time, status, purpose)
        VALUES 
          ('BKG-2001', 'AST-3001', 'Tesla Model Y (Fleet #4)', 'Vehicle', 'Ananya Nair', 'ananya.n@company.com', '2026-07-14', '09:00', '17:00', 'Approved', 'Client site visits'),
          ('BKG-2002', 'AST-4001', 'Boardroom Delta', 'Space', 'Rahul Verma', 'rahul.v@company.com', '2026-07-13', '14:00', '15:30', 'Pending', 'Q3 Project Review')
      `;
    }

    // Seed default tickets if empty
    const ticketCountResult = await sql`SELECT COUNT(*) as count FROM maintenance_tickets`;
    if (Number(ticketCountResult[0].count) === 0) {
      await sql`
        INSERT INTO maintenance_tickets (id, asset_id, asset_name, reported_by, reported_date, issue_description, priority, status, cost_estimate)
        VALUES ('TKT-3001', 'AST-1003', 'iPad Pro 12.9"', 'Vikram Singh', '2026-07-10', 'Battery drains rapidly; drops from 80% to 10% in less than 30 minutes.', 'Medium', 'In Progress', 120)
      `;
    }

    // Seed default audits if empty
    const auditCountResult = await sql`SELECT COUNT(*) as count FROM audit_cycles`;
    if (Number(auditCountResult[0].count) === 0) {
      const audit1 = {
        id: "AUD-2026-Q2",
        name: "Q2 Hardware Compliance Audit",
        startDate: "2026-06-15",
        status: "Completed",
        checklist: JSON.stringify({
          "AST-1001": { verified: true, condition: "New", notes: "Verified in rack bay 1." },
          "AST-1002": { verified: true, condition: "Good", notes: "Assigned to Priya Patel." }
        })
      };
      const audit2 = {
        id: "AUD-2026-Q3",
        name: "Q3 Global Inventory Audit",
        startDate: "2026-07-10",
        status: "Active",
        checklist: JSON.stringify({
          "AST-1001": { verified: true, condition: "New", notes: "Scanned QR code." }
        })
      };
      await sql`
        INSERT INTO audit_cycles (id, name, start_date, status, checklist)
        VALUES 
          (${audit1.id}, ${audit1.name}, ${audit1.startDate}, ${audit1.status}, ${audit1.checklist}::jsonb),
          (${audit2.id}, ${audit2.name}, ${audit2.startDate}, ${audit2.status}, ${audit2.checklist}::jsonb)
      `;
    }

    // Seed default departments if empty
    const deptCount = await sql`SELECT COUNT(*) as count FROM departments`;
    if (Number(deptCount[0].count) === 0) {
      await sql`
        INSERT INTO departments (name, head, parent_dept, status)
        VALUES 
          ('Engineering', 'Rahul Verma', NULL, 'Active'),
          ('HR', 'Aarav Sharma', NULL, 'Active'),
          ('Operations', 'Priya Patel', NULL, 'Active'),
          ('Sales', 'Ananya Nair', NULL, 'Active'),
          ('Finance', 'Rajesh Gupta', NULL, 'Active')
      `;
    }

    // Seed default categories if empty
    const catCount = await sql`SELECT COUNT(*) as count FROM categories`;
    if (Number(catCount[0].count) === 0) {
      await sql`
        INSERT INTO categories (name, custom_fields)
        VALUES 
          ('Hardware', '{"Warranty Period": "string"}'::jsonb),
          ('Furniture', '{"Material": "string"}'::jsonb),
          ('Vehicle', '{"Mileage Limit": "string", "Insurance ID": "string"}'::jsonb),
          ('Space', '{"Capacity": "number", "AV Equipment": "string"}'::jsonb)
      `;
    }

    // Seed default employees if empty
    const empCount = await sql`SELECT COUNT(*) as count FROM employee_directory`;
    if (Number(empCount[0].count) === 0) {
      await sql`
        INSERT INTO employee_directory (email, name, department, role, status)
        VALUES 
          ('rahul.v@company.com', 'Rahul Verma', 'Operations', 'Admin', 'Active'),
          ('priya.p@company.com', 'Priya Patel', 'Engineering', 'Operations', 'Active'),
          ('aarav.s@company.com', 'Aarav Sharma', 'HR', 'Employee', 'Active'),
          ('ananya.n@company.com', 'Ananya Nair', 'Sales', 'Employee', 'Active'),
          ('vikram.s@company.com', 'Vikram Singh', 'Engineering', 'Employee', 'Active')
      `;
    }

  } catch (err) {
    console.error("Failed to initialize database tables:", err);
  }
}

// ASSETS API
export async function dbGetAssets(): Promise<Asset[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM assets ORDER BY id ASC`;
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      category: r.category as any,
      serialNumber: r.serial_number,
      location: r.location,
      condition: r.condition as any,
      status: r.status as any,
      assignedTo: r.assigned_to || undefined,
      assignedEmail: r.assigned_email || undefined,
      purchaseDate: r.purchase_date,
      lastMaintenance: r.last_maintenance,
      notes: r.notes || undefined,
      assetTag: r.asset_tag || undefined,
      acquisitionCost: r.acquisition_cost ? Number(r.acquisition_cost) : undefined,
      isBookable: r.is_bookable || false,
      expectedReturnDate: r.expected_return_date || undefined
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveAssets(assets: Asset[]) {
  try {
    await sql`DELETE FROM assets`;
    for (const a of assets) {
      await sql`
        INSERT INTO assets (id, name, category, serial_number, location, condition, status, assigned_to, assigned_email, purchase_date, last_maintenance, notes, asset_tag, acquisition_cost, is_bookable, expected_return_date)
        VALUES (
          ${a.id}, ${a.name}, ${a.category}, ${a.serialNumber}, ${a.location}, 
          ${a.condition}, ${a.status}, ${a.assignedTo || null}, ${a.assignedEmail || null}, 
          ${a.purchaseDate}, ${a.lastMaintenance}, ${a.notes || null},
          ${a.assetTag || null}, ${a.acquisitionCost || null}, ${a.isBookable || false}, ${a.expectedReturnDate || null}
        )
      `;
    }
  } catch (e) {
    console.error("Failed to save assets to DB:", e);
  }
}

export async function dbDeleteAsset(id: string) {
  try {
    await sql`DELETE FROM assets WHERE id = ${id}`;
  } catch (e) {
    console.error("Failed to delete asset:", e);
  }
}

// BOOKINGS API
export async function dbGetBookings(): Promise<Booking[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM bookings ORDER BY booking_date DESC, start_time DESC`;
    return rows.map(r => ({
      id: r.id,
      resourceId: r.resource_id,
      resourceName: r.resource_name,
      resourceCategory: r.resource_category as any,
      requestedBy: r.requested_by,
      requestedByEmail: r.requested_by_email,
      date: r.booking_date,
      startTime: r.start_time,
      endTime: r.end_time,
      status: r.status as any,
      purpose: r.purpose
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveBookings(bookings: Booking[]) {
  try {
    await sql`DELETE FROM bookings`;
    for (const b of bookings) {
      await sql`
        INSERT INTO bookings (id, resource_id, resource_name, resource_category, requested_by, requested_by_email, booking_date, start_time, end_time, status, purpose)
        VALUES (
          ${b.id}, ${b.resourceId}, ${b.resourceName}, ${b.resourceCategory}, ${b.requestedBy}, 
          ${b.requestedByEmail}, ${b.date}, ${b.startTime}, ${b.endTime}, ${b.status}, ${b.purpose}
        )
      `;
    }
  } catch (e) {
    console.error("Failed to save bookings to DB:", e);
  }
}

// TICKETS API
export async function dbGetTickets(): Promise<MaintenanceTicket[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM maintenance_tickets ORDER BY reported_date DESC`;
    return rows.map(r => ({
      id: r.id,
      assetId: r.asset_id,
      assetName: r.asset_name,
      reportedBy: r.reported_by,
      reportedDate: r.reported_date,
      issueDescription: r.issue_description,
      priority: r.priority as any,
      status: r.status as any,
      costEstimate: r.cost_estimate ? Number(r.cost_estimate) : undefined,
      completionDate: r.completion_date || undefined,
      notes: r.notes || undefined,
      technician: r.technician || undefined
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveTickets(tickets: MaintenanceTicket[]) {
  try {
    await sql`DELETE FROM maintenance_tickets`;
    for (const t of tickets) {
      await sql`
        INSERT INTO maintenance_tickets (id, asset_id, asset_name, reported_by, reported_date, issue_description, priority, status, cost_estimate, completion_date, notes, technician)
        VALUES (
          ${t.id}, ${t.assetId}, ${t.assetName}, ${t.reportedBy}, ${t.reportedDate}, 
          ${t.issueDescription}, ${t.priority}, ${t.status}, ${t.costEstimate || null}, 
          ${t.completionDate || null}, ${t.notes || null}, ${t.technician || null}
        )
      `;
    }
  } catch (e) {
    console.error("Failed to save tickets to DB:", e);
  }
}

// ACTIVITY LOGS API
export async function dbGetLogs(): Promise<ActivityLog[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 100`;
    return rows.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      user: r.user_name,
      action: r.action,
      details: r.details,
      type: r.type as any
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveLogs(logs: ActivityLog[]) {
  try {
    await sql`DELETE FROM activity_logs`;
    for (const l of logs) {
      await sql`
        INSERT INTO activity_logs (id, timestamp, user_name, action, details, type)
        VALUES (${l.id}, ${l.timestamp}, ${l.user}, ${l.action}, ${l.details}, ${l.type})
      `;
    }
  } catch (e) {
    console.error("Failed to save logs to DB:", e);
  }
}

// ORG CONFIG API
export async function dbGetOrg(): Promise<OrgConfig> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM org_config WHERE key = 'main'`;
    if (rows.length > 0) {
      return {
        companyName: rows[0].company_name,
        departments: rows[0].departments,
        allocationLimit: Number(rows[0].allocation_limit)
      };
    }
  } catch (e) {
    console.error(e);
  }
  return {
    companyName: "AssetFlow Corp",
    departments: ["Engineering", "HR", "Operations", "Sales", "Finance"],
    allocationLimit: 3
  };
}

export async function dbSaveOrg(org: OrgConfig) {
  try {
    await sql`
      INSERT INTO org_config (key, company_name, departments, allocation_limit)
      VALUES ('main', ${org.companyName}, ${org.departments}, ${org.allocationLimit})
      ON CONFLICT (key) DO UPDATE SET 
        company_name = EXCLUDED.company_name,
        departments = EXCLUDED.departments,
        allocation_limit = EXCLUDED.allocation_limit
    `;
  } catch (e) {
    console.error("Failed to save org config to DB:", e);
  }
}

// AUDITS API
export async function dbGetAudits(): Promise<AuditCycle[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM audit_cycles ORDER BY start_date DESC`;
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      startDate: r.start_date,
      status: r.status as any,
      checklist: r.checklist
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveAudits(audits: AuditCycle[]) {
  try {
    await sql`DELETE FROM audit_cycles`;
    for (const a of audits) {
      await sql`
        INSERT INTO audit_cycles (id, name, start_date, status, checklist)
        VALUES (${a.id}, ${a.name}, ${a.startDate}, ${a.status}, ${JSON.stringify(a.checklist)}::jsonb)
      `;
    }
  } catch (e) {
    console.error("Failed to save audits to DB:", e);
  }
}

// NOTIFICATIONS API
export async function dbGetNotifications(): Promise<AppNotification[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM notifications ORDER BY timestamp DESC`;
    return rows.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      title: r.title,
      message: r.message,
      read: r.read,
      type: r.type as any
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveNotifications(notifications: AppNotification[]) {
  try {
    await sql`DELETE FROM notifications`;
    for (const n of notifications) {
      await sql`
        INSERT INTO notifications (id, timestamp, title, message, read, type)
        VALUES (${n.id}, ${n.timestamp}, ${n.title}, ${n.message}, ${n.read}, ${n.type})
      `;
    }
  } catch (e) {
    console.error("Failed to save notifications to DB:", e);
  }
}

// TYPES & INTERFACES
export interface Department {
  id?: number;
  name: string;
  head?: string;
  parentDept?: string;
  status: 'Active' | 'Inactive';
}

export interface AssetCategoryDetail {
  name: string;
  customFields: Record<string, string>;
}

export interface Employee {
  email: string;
  name: string;
  department: string;
  role: 'Employee' | 'Operations' | 'Admin' | 'Department Head';
  status: 'Active' | 'Inactive';
}

// DEPARTMENTS SERVER ACTIONS
export async function dbGetDepartments(): Promise<Department[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM departments ORDER BY name ASC`;
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      head: r.head || undefined,
      parentDept: r.parent_dept || undefined,
      status: r.status as any
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveDepartment(dept: Department) {
  try {
    if (dept.id) {
      await sql`
        UPDATE departments 
        SET name = ${dept.name}, head = ${dept.head || null}, parent_dept = ${dept.parentDept || null}, status = ${dept.status}
        WHERE id = ${dept.id}
      `;
    } else {
      await sql`
        INSERT INTO departments (name, head, parent_dept, status)
        VALUES (${dept.name}, ${dept.head || null}, ${dept.parentDept || null}, ${dept.status})
      `;
    }
  } catch (e) {
    console.error("Failed to save department:", e);
  }
}

export async function dbDeleteDepartment(id: number) {
  try {
    await sql`DELETE FROM departments WHERE id = ${id}`;
  } catch (e) {
    console.error("Failed to delete department:", e);
  }
}

// CATEGORIES SERVER ACTIONS
export async function dbGetCategories(): Promise<AssetCategoryDetail[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM categories ORDER BY name ASC`;
    return rows.map(r => ({
      name: r.name,
      customFields: r.custom_fields || {}
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveCategory(cat: AssetCategoryDetail) {
  try {
    await sql`
      INSERT INTO categories (name, custom_fields)
      VALUES (${cat.name}, ${JSON.stringify(cat.customFields)}::jsonb)
      ON CONFLICT (name) DO UPDATE SET custom_fields = EXCLUDED.custom_fields
    `;
  } catch (e) {
    console.error("Failed to save category:", e);
  }
}

export async function dbDeleteCategory(name: string) {
  try {
    await sql`DELETE FROM categories WHERE name = ${name}`;
  } catch (e) {
    console.error("Failed to delete category:", e);
  }
}

// EMPLOYEES SERVER ACTIONS
export async function dbGetEmployees(): Promise<Employee[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM employee_directory ORDER BY name ASC`;
    return rows.map(r => ({
      email: r.email,
      name: r.name,
      department: r.department,
      role: r.role as any,
      status: r.status as any
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveEmployee(emp: Employee) {
  try {
    await sql`
      INSERT INTO employee_directory (email, name, department, role, status)
      VALUES (${emp.email}, ${emp.name}, ${emp.department}, ${emp.role}, ${emp.status})
      ON CONFLICT (email) DO UPDATE SET 
        name = EXCLUDED.name,
        department = EXCLUDED.department,
        role = EXCLUDED.role,
        status = EXCLUDED.status
    `;
  } catch (e) {
    console.error("Failed to save employee:", e);
  }
}

export async function dbPromoteEmployee(email: string, role: 'Employee' | 'Operations' | 'Admin' | 'Department Head') {
  try {
    await sql`UPDATE employee_directory SET role = ${role} WHERE email = ${email}`;
  } catch (e) {
    console.error("Failed to promote employee:", e);
  }
}

export async function dbUpdateEmployeeStatus(email: string, status: 'Active' | 'Inactive') {
  try {
    await sql`UPDATE employee_directory SET status = ${status} WHERE email = ${email}`;
  } catch (e) {
    console.error("Failed to update employee status:", e);
  }
}

// TRANSFER REQUESTS SERVER ACTIONS
export interface TransferRequest {
  id: string;
  assetId: string;
  assetName: string;
  currentHolderEmail: string;
  targetHolderEmail: string;
  targetHolderName: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestDate: string;
}

export async function dbGetTransferRequests(): Promise<TransferRequest[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM transfer_requests ORDER BY request_date DESC`;
    return rows.map(r => ({
      id: r.id,
      assetId: r.asset_id,
      assetName: r.asset_name,
      currentHolderEmail: r.current_holder_email,
      targetHolderEmail: r.target_holder_email,
      targetHolderName: r.target_holder_name,
      status: r.status as any,
      requestDate: r.request_date
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbCreateTransferRequest(req: TransferRequest) {
  try {
    await sql`
      INSERT INTO transfer_requests (id, asset_id, asset_name, current_holder_email, target_holder_email, target_holder_name, status, request_date)
      VALUES (${req.id}, ${req.assetId}, ${req.assetName}, ${req.currentHolderEmail}, ${req.targetHolderEmail}, ${req.targetHolderName}, ${req.status}, ${req.requestDate})
    `;
  } catch (e) {
    console.error("Failed to create transfer request:", e);
  }
}

export async function dbUpdateTransferRequestStatus(id: string, status: 'Approved' | 'Rejected') {
  try {
    await sql`UPDATE transfer_requests SET status = ${status} WHERE id = ${id}`;
  } catch (e) {
    console.error("Failed to update transfer request status:", e);
  }
}
