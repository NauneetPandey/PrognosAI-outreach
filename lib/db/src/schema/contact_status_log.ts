import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const contactStatusLogTable = pgTable("contact_status_log", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").notNull(),
  oldStatus: text("old_status"),
  newStatus: text("new_status").notNull(),
  changedBy: integer("changed_by").notNull(),
  changedAt: timestamp("changed_at").notNull().defaultNow(),
});

export type ContactStatusLog = typeof contactStatusLogTable.$inferSelect;
