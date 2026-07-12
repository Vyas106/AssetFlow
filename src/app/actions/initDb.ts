"use server";

import sql from "@/lib/db";

export async function initDatabaseTables() {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("placeholder")) {
    console.warn("DATABASE_URL is a placeholder. Skipping Neon DB setup.");
    return;
  }

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS departments (
        id SERIAL PRIMARY KEY,
        name VARCHAR UNIQUE NOT NULL,
        head VARCHAR,
        parent_dept VARCHAR,
        status VARCHAR DEFAULT 'Active'
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS categories (
        name VARCHAR PRIMARY KEY,
        custom_fields JSONB DEFAULT '{}'::jsonb
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS employee_directory (
        email VARCHAR PRIMARY KEY,
        name VARCHAR NOT NULL,
        department VARCHAR NOT NULL,
        role VARCHAR DEFAULT 'Employee',
        status VARCHAR DEFAULT 'Active'
      )
    `;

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

    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS asset_tag VARCHAR`;
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS acquisition_cost NUMERIC`;
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS is_bookable BOOLEAN DEFAULT FALSE`;
    await sql`ALTER TABLE assets ADD COLUMN IF NOT EXISTS expected_return_date VARCHAR`;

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

    await sql`
      CREATE TABLE IF NOT EXISTS org_config (
        key VARCHAR PRIMARY KEY,
        company_name VARCHAR NOT NULL,
        departments TEXT[] NOT NULL,
        allocation_limit INTEGER NOT NULL
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS audit_cycles (
        id VARCHAR PRIMARY KEY,
        name VARCHAR NOT NULL,
        start_date VARCHAR NOT NULL,
        status VARCHAR NOT NULL,
        checklist JSONB NOT NULL
      )
    `;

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
          ('AST-1001', 'MacBook Pro M3 Max', 'Hardware', 'SN-2938102', 'HQ - Floor 4', 'New', 'Available', '2026-02-15', '2026-02-15'),
          ('AST-1002', 'Dell UltraSharp 32" 4K', 'Hardware', 'SN-8822991', 'HQ - Floor 2', 'Good', 'Assigned', '2025-11-10', '2025-11-10'),
          ('AST-2001', 'Steelcase Gesture Chair', 'Furniture', 'SN-CHAIR-992', 'HQ - Floor 3', 'Good', 'Assigned', '2024-08-01', '2024-08-01'),
          ('AST-3001', 'Tesla Model Y (Fleet #4)', 'Vehicle', 'VIN-5YJ3E1EA', 'HQ - Parking Garage', 'Good', 'Available', '2023-12-10', '2026-05-12'),
          ('AST-4001', 'Boardroom Delta', 'Space', 'ROOM-BD-1', 'HQ - Floor 1', 'New', 'Available', '2023-05-01', '2026-04-15'),
          ('AST-4002', 'Focus Room 102', 'Space', 'ROOM-102', 'HQ - Floor 1', 'Fair', 'Available', '2023-05-01', '2026-04-15'),
          ('AST-1003', 'iPad Pro 12.9"', 'Hardware', 'DMPX88DDKD', 'HQ - Floor 3', 'Fair', 'Maintenance', '2025-01-10', '2026-07-10')
      `;
      await sql`UPDATE assets SET assigned_to = 'Priya Patel', assigned_email = 'priya.p@company.com' WHERE id = 'AST-1002'`;
      await sql`UPDATE assets SET assigned_to = 'Aarav Sharma', assigned_email = 'aarav.s@company.com' WHERE id = 'AST-2001'`;
    }

    const orgCountResult = await sql`SELECT COUNT(*) as count FROM org_config`;
    if (Number(orgCountResult[0].count) === 0) {
      await sql`
        INSERT INTO org_config (key, company_name, departments, allocation_limit)
        VALUES ('main', 'AssetFlow Corp', ARRAY['Engineering', 'HR', 'Operations', 'Sales', 'Finance'], 3)
      `;
    }

    const bookingCountResult = await sql`SELECT COUNT(*) as count FROM bookings`;
    if (Number(bookingCountResult[0].count) === 0) {
      await sql`
        INSERT INTO bookings (id, resource_id, resource_name, resource_category, requested_by, requested_by_email, booking_date, start_time, end_time, status, purpose)
        VALUES 
          ('BKG-2001', 'AST-3001', 'Tesla Model Y (Fleet #4)', 'Vehicle', 'Ananya Nair', 'ananya.n@company.com', '2026-07-14', '09:00', '17:00', 'Approved', 'Client site visits'),
          ('BKG-2002', 'AST-4001', 'Boardroom Delta', 'Space', 'Rahul Verma', 'rahul.v@company.com', '2026-07-13', '14:00', '15:30', 'Pending', 'Q3 Project Review')
      `;
    }

    const ticketCountResult = await sql`SELECT COUNT(*) as count FROM maintenance_tickets`;
    if (Number(ticketCountResult[0].count) === 0) {
      await sql`
        INSERT INTO maintenance_tickets (id, asset_id, asset_name, reported_by, reported_date, issue_description, priority, status, cost_estimate)
        VALUES ('TKT-3001', 'AST-1003', 'iPad Pro 12.9"', 'Vikram Singh', '2026-07-10', 'Battery drains rapidly; drops from 80% to 10% in less than 30 minutes.', 'Medium', 'In Progress', 120)
      `;
    }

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
