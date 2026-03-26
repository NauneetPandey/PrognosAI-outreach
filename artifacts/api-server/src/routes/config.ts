import { Router } from "express";
import { db, followUpConfigTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireMaster, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/config/followup", async (req, res) => {
  try {
    const configs = await db.select().from(followUpConfigTable);
    res.json(configs);
  } catch (err) {
    req.log.error({ err }, "Get followup config error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/config/followup", requireMaster, async (req: AuthenticatedRequest, res) => {
  try {
    const { configs } = req.body;
    if (!Array.isArray(configs)) {
      res.status(400).json({ error: "BadRequest", message: "configs array required" });
      return;
    }

    const results = [];
    for (const { track, defaultIntervalDays } of configs) {
      const existing = await db.select().from(followUpConfigTable).where(eq(followUpConfigTable.track, track)).limit(1);
      if (existing.length > 0) {
        const [updated] = await db.update(followUpConfigTable)
          .set({ defaultIntervalDays, updatedBy: req.user!.userId })
          .where(eq(followUpConfigTable.track, track))
          .returning();
        results.push(updated);
      } else {
        const [created] = await db.insert(followUpConfigTable)
          .values({ track, defaultIntervalDays, updatedBy: req.user!.userId })
          .returning();
        results.push(created);
      }
    }

    res.json(results);
  } catch (err) {
    req.log.error({ err }, "Update followup config error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.get("/config/api-status", async (req, res) => {
  res.json({
    anthropic: !!process.env["ANTHROPIC_API_KEY"],
    gemini: !!process.env["GEMINI_API_KEY"],
    hunterIo: !!process.env["HUNTER_API_KEY"],
    smtpConfigured: !!(process.env["HOSTINGER_SMTP_HOST"] && process.env["HOSTINGER_SMTP_PASSWORD"]),
  });
});

export default router;
