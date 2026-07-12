"use server";

import sql from "@/lib/db";
import { OrgConfig, AssetCategoryDetail, Employee } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

// TYPES & INTERFACES
export interface Department {
  id?: number;
  name: string;
  head?: string;
  parentDept?: string;
  status: 'Active' | 'Inactive';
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
