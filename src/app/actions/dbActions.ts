// Proxy file for database actions re-exports
export { initDatabaseTables } from "./initDb";
export { dbGetAssets, dbSaveAssets, dbDeleteAsset } from "./assetActions";
export { dbGetBookings, dbSaveBookings } from "./bookingActions";
export { dbGetTickets, dbSaveTickets } from "./ticketActions";
export { dbGetLogs, dbSaveLogs, dbGetNotifications, dbSaveNotifications } from "./logActions";
export { dbGetTransferRequests, dbCreateTransferRequest, dbUpdateTransferRequestStatus } from "./transferActions";
export type { TransferRequest } from "./transferActions";
export { dbGetAudits, dbSaveAudits } from "./auditActions";
export {
  dbGetOrg,
  dbSaveOrg,
  dbGetDepartments,
  dbSaveDepartment,
  dbDeleteDepartment
} from "./orgActions";
export type { Department } from "./orgActions";
export {
  dbGetCategories,
  dbSaveCategory,
  dbDeleteCategory,
  dbGetEmployees,
  dbSaveEmployee,
  dbPromoteEmployee,
  dbUpdateEmployeeStatus
} from "./employeeActions";
export type { AssetCategoryDetail, Employee } from "@/lib/types";
