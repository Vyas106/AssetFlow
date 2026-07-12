"use server";

import sql from "@/lib/db";
import { Employee, AssetCategoryDetail } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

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
