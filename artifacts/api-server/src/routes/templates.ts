import { Router } from "express";
import { db, templatesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireEditor, requireMaster, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/templates", async (req, res) => {
  try {
    const { track, mode } = req.query as Record<string, string>;
    let templates = await db.select().from(templatesTable);
    if (track) templates = templates.filter(t => t.track === track || t.track === "all");
    if (mode) templates = templates.filter(t => t.mode === mode);
    res.json(templates.map(t => ({
      ...t,
      variablesList: JSON.parse(t.variablesList || "[]"),
    })));
  } catch (err) {
    req.log.error({ err }, "List templates error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.post("/templates", requireMaster, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, track, mode, subjectTemplate, bodyTemplate, variablesList } = req.body;
    if (!name || !track || !mode || !bodyTemplate) {
      res.status(400).json({ error: "BadRequest", message: "name, track, mode, bodyTemplate required" });
      return;
    }
    const [template] = await db.insert(templatesTable).values({
      name,
      track,
      mode,
      subjectTemplate: subjectTemplate || null,
      bodyTemplate,
      variablesList: JSON.stringify(variablesList || []),
      createdBy: req.user!.userId,
    }).returning();
    res.status(201).json({ ...template, variablesList: JSON.parse(template.variablesList || "[]") });
  } catch (err) {
    req.log.error({ err }, "Create template error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/templates/:id", requireMaster, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid template id" });
      return;
    }
    const { name, track, mode, subjectTemplate, bodyTemplate, variablesList } = req.body as Record<string, unknown>;
    if (!name || !track || !mode || !bodyTemplate) {
      res.status(400).json({ error: "BadRequest", message: "name, track, mode, bodyTemplate required" });
      return;
    }
    const [template] = await db.update(templatesTable).set({
      name: String(name), track: track as "research" | "government" | "clinical_lab" | "all", mode: mode as "informal" | "formal",
      subjectTemplate: typeof subjectTemplate === "string" && subjectTemplate ? subjectTemplate : null,
      bodyTemplate: String(bodyTemplate),
      variablesList: JSON.stringify(Array.isArray(variablesList) ? variablesList : []),
      updatedAt: new Date(),
    }).where(eq(templatesTable.id, id)).returning();
    if (!template) {
      res.status(404).json({ error: "NotFound" });
      return;
    }
    res.json({ ...template, variablesList: JSON.parse(template.variablesList || "[]") });
  } catch (err) {
    req.log.error({ err }, "Update template error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.delete("/templates/:id", requireMaster, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    await db.delete(templatesTable).where(eq(templatesTable.id, id));
    res.json({ success: true, message: "Template deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete template error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
