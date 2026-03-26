import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const commTypeEnum = pgEnum("comm_type", [
  "email_sent",
  "email_received",
  "call",
  "meeting",
  "message",
  "letter_sent",
]);

export const communicationsTable = pgTable("communications", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").notNull(),
  type: commTypeEnum("type").notNull(),
  subject: text("subject"),
  body: text("body"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  loggedBy: integer("logged_by").notNull(),
  duration: integer("duration"),
  outcome: text("outcome"),
});

export const insertCommunicationSchema = createInsertSchema(communicationsTable).omit({ id: true });
export type InsertCommunication = z.infer<typeof insertCommunicationSchema>;
export type Communication = typeof communicationsTable.$inferSelect;
