import { pgTable, serial, text, integer } from "drizzle-orm/pg-core";

export const followUpConfigTable = pgTable("follow_up_config", {
  id: serial("id").primaryKey(),
  track: text("track").notNull().unique(),
  defaultIntervalDays: integer("default_interval_days").notNull().default(7),
  updatedBy: integer("updated_by"),
});

export type FollowUpConfig = typeof followUpConfigTable.$inferSelect;
