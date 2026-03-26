import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";

export const accessRequestStatusEnum = pgEnum("access_request_status", [
  "pending",
  "approved",
  "denied",
]);

export const accessRequestRoleEnum = pgEnum("access_request_role", [
  "editor",
  "viewer",
]);

export const accessRequestsTable = pgTable("access_requests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  personalEmail: text("personal_email").notNull(),
  workEmail: text("work_email"),
  requestedRole: accessRequestRoleEnum("requested_role").notNull().default("viewer"),
  organization: text("organization"),
  reason: text("reason"),
  status: accessRequestStatusEnum("status").notNull().default("pending"),
  reviewedBy: integer("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type AccessRequest = typeof accessRequestsTable.$inferSelect;
