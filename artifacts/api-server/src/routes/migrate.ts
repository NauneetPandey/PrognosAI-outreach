import { Router } from "express";
import { pool } from "@workspace/db";

const router = Router();

const MIGRATION_KEY = "382ac92ceb29216233dcd0b5772b3c009a4720972fd4cd0c";

const TABLE_ORDER = [
  "organisations",
  "users",
  "contacts",
  "templates",
  "follow_up_config",
  "contact_status_log",
  "communications",
  "notifications",
  "access_requests",
];

router.post("/internal/migrate", async (req, res) => {
  if (req.headers["x-migration-key"] !== MIGRATION_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const data = req.body as Record<string, Record<string, unknown>[]>;
  if (!data || typeof data !== "object") {
    res.status(400).json({ error: "Expected JSON object with table data" });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET session_replication_role = replica");

    await client.query(`
      TRUNCATE TABLE notifications, access_requests, communications,
        contact_status_log, contacts, templates, follow_up_config,
        organisations, users RESTART IDENTITY CASCADE
    `);

    let totalRows = 0;

    for (const table of TABLE_ORDER) {
      const rows = data[table];
      if (!rows || rows.length === 0) continue;

      for (const row of rows) {
        const keys = Object.keys(row);
        const values = keys.map((k) => row[k]);
        const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
        const cols = keys.map((k) => `"${k}"`).join(", ");
        await client.query(
          `INSERT INTO ${table} (${cols}) VALUES (${placeholders})`,
          values
        );
        totalRows++;
      }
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
      await client.query(s);
    }

    await client.query("SET session_replication_role = DEFAULT");
    await client.query("COMMIT");

    res.json({ success: true, totalRows });
  } catch (err: unknown) {
    await client.query("ROLLBACK").catch(() => {});
    const message = err instanceof Error ? err.message : String(err);
    req.log.error({ err }, "Migration failed");
    res.status(500).json({ error: "Migration failed", detail: message });
  } finally {
    client.release();
  }
});

export default router;
