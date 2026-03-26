import { Router } from "express";
import { db, communicationsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireEditor, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.post("/communications", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { contactId, type, subject, body, timestamp, duration, outcome } = req.body;
    if (!contactId || !type) {
      res.status(400).json({ error: "BadRequest", message: "contactId and type required" });
      return;
    }
    const [comm] = await db.insert(communicationsTable).values({
      contactId,
      type,
      subject: subject || null,
      body: body || null,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      loggedBy: req.user!.userId,
      duration: duration || null,
      outcome: outcome || null,
    }).returning();

    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, comm.loggedBy)).limit(1);

    res.status(201).json({ ...comm, loggedByName: user?.name || "Unknown" });
  } catch (err) {
    req.log.error({ err }, "Create communication error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.delete("/communications/:id", requireEditor, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    await db.delete(communicationsTable).where(eq(communicationsTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete communication error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
