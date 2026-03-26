import { db, usersTable } from "@workspace/db";
import { hashPassword } from "./auth.js";
import type { Logger } from "pino";

const ADMIN_EMAIL = "admin@prognosai.in";
const ADMIN_PASSWORD = "prognosai2024";
const ADMIN_NAME = "Admin";

export async function ensureAdminExists(log: Logger): Promise<void> {
  try {
    const existing = await db.select({ id: usersTable.id }).from(usersTable).limit(1);
    if (existing.length > 0) {
      log.info("Admin check: users exist, skipping auto-seed");
      return;
    }

    log.info("No users found — creating default admin account");
    await db.insert(usersTable).values({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      passwordHash: hashPassword(ADMIN_PASSWORD),
      role: "master",
    });
    log.info({ email: ADMIN_EMAIL }, "Default admin account created");
  } catch (err) {
    log.error({ err }, "Failed to ensure admin exists — continuing startup anyway");
  }
}
