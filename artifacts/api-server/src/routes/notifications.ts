import { Router } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/notifications", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const notifications = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.userId, userId))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(50);

    const unreadCount = notifications.filter(n => !n.isRead).length;
    res.json({ unreadCount, notifications });
  } catch (err) {
    req.log.error({ err }, "List notifications error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/notifications/:id/read", async (req: AuthenticatedRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid notification id" });
      return;
    }
    const userId = req.user!.userId;
    // Scope update to the authenticated user's notifications only (prevents IDOR)
    await db.update(notificationsTable)
      .set({ isRead: true })
      .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, userId)));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Mark notification read error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/notifications/read-all", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    await db.update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.userId, userId));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Mark all read error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
