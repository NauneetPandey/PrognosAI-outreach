import { Router } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

const MIGRATION_KEY = "382ac92ceb29216233dcd0b5772b3c009a4720972fd4cd0c";

router.post("/internal/migrate", async (req, res) => {
  if (req.headers["x-migration-key"] !== MIGRATION_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { statements } = req.body as { statements: string[] };
  if (!Array.isArray(statements) || statements.length === 0) {
    res.status(400).json({ error: "Expected { statements: string[] }" });
    return;
  }

  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql.raw(`SET session_replication_role = replica`));
      await tx.execute(sql.raw(
        `TRUNCATE TABLE notifications, access_requests, communications, contact_status_log, contacts, templates, follow_up_config, organisations, users RESTART IDENTITY CASCADE`
      ));

      for (const stmt of statements) {
        await tx.execute(sql.raw(stmt));
      }

      const seqResets = [
        "SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 0) + 1, false)",
        "SELECT setval('organisations_id_seq', COALESCE((SELECT MAX(id) FROM organisations), 0) + 1, false)",
        "SELECT setval('contacts_id_seq', COALESCE((SELECT MAX(id) FROM contacts), 0) + 1, false)",
        "SELECT setval('templates_id_seq', COALESCE((SELECT MAX(id) FROM templates), 0) + 1, false)",
        "SELECT setval('follow_up_config_id_seq', COALESCE((SELECT MAX(id) FROM follow_up_config), 0) + 1, false)",
        "SELECT setval('contact_status_log_id_seq', COALESCE((SELECT MAX(id) FROM contact_status_log), 0) + 1, false)",
        "SELECT setval('communications_id_seq', COALESCE((SELECT MAX(id) FROM communications), 0) + 1, false)",
        "SELECT setval('notifications_id_seq', COALESCE((SELECT MAX(id) FROM notifications), 0) + 1, false)",
        "SELECT setval('access_requests_id_seq', COALESCE((SELECT MAX(id) FROM access_requests), 0) + 1, false)",
      ];
      for (const s of seqResets) {
        await tx.execute(sql.raw(s));
      }

      await tx.execute(sql.raw(`SET session_replication_role = DEFAULT`));
    });

    res.json({ success: true, imported: statements.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Migration failed");
    res.status(500).json({ error: "Migration failed", detail: message });
  }
});

export default router;
