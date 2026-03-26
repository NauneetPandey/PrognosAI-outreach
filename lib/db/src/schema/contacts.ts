import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contactStatusEnum = pgEnum("contact_status", [
  "identified",
  "contacted",
  "responded",
  "in_discussion",
  "closed_won",
  "closed_lost",
]);

export const contactsTable = pgTable("contacts", {
  id: serial("id").primaryKey(),
  orgId: integer("org_id").notNull(),
  name: text("name").notNull(),
  role: text("role"),
  email: text("email"),
  phone: text("phone"),
  linkedinUrl: text("linkedin_url"),
  status: contactStatusEnum("status").notNull().default("identified"),
  assignedUserId: integer("assigned_user_id"),
  nextFollowupDate: text("next_followup_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertContactSchema = createInsertSchema(contactsTable).omit({ id: true, createdAt: true });
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contactsTable.$inferSelect;
