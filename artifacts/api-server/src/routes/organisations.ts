import { Router } from "express";
import { db, organisationsTable, contactsTable } from "@workspace/db";
import { eq, sql, ilike, and } from "drizzle-orm";
import { requireAuth, requireEditor, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

function extractDomain(website: string | null | undefined): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

router.get("/organisations", async (req, res) => {
  try {
    const { category, search } = req.query as Record<string, string>;

    const validCategories = ["research", "government", "hospital", "lab"];
    const conditions = [];

    if (category && validCategories.includes(category)) {
      conditions.push(eq(organisationsTable.category, category as "research" | "government" | "hospital" | "lab"));
    }
    if (search) {
      conditions.push(ilike(organisationsTable.name, `%${search}%`));
    }

    const orgs = await db
      .select({
        id: organisationsTable.id,
        name: organisationsTable.name,
        category: organisationsTable.category,
        website: organisationsTable.website,
        notes: organisationsTable.notes,
        createdBy: organisationsTable.createdBy,
        createdAt: organisationsTable.createdAt,
        contactCount: sql<number>`(select count(*) from contacts where contacts.org_id = organisations.id)::int`,
      })
      .from(organisationsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    res.json(orgs);
  } catch (err) {
    req.log.error({ err }, "List orgs error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.post("/organisations", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, category, website, notes } = req.body;
    if (!name || !category) {
      res.status(400).json({ error: "BadRequest", message: "Name and category required" });
      return;
    }

    const domain = extractDomain(website);
    if (domain) {
      const existing = await db.select().from(organisationsTable)
        .where(ilike(organisationsTable.website, `%${domain}%`))
        .limit(1);
      if (existing.length > 0) {
        const ex = existing[0];
        const [{ cnt }] = await db.select({ cnt: sql<number>`count(*)::int` })
          .from(contactsTable)
          .where(eq(contactsTable.orgId, ex.id));
        res.status(409).json({
          error: "DuplicateDomain",
          existingOrg: { ...ex, contactCount: Number(cnt) },
        });
        return;
      }
    }

    const [org] = await db.insert(organisationsTable).values({
      name,
      category,
      website: website || null,
      notes: notes || null,
      createdBy: req.user!.userId,
    }).returning();

    res.status(201).json({ ...org, contactCount: 0 });
  } catch (err) {
    req.log.error({ err }, "Create org error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.get("/organisations/:id", async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid organisation id" });
      return;
    }
    const [org] = await db.select().from(organisationsTable).where(eq(organisationsTable.id, id)).limit(1);
    if (!org) {
      res.status(404).json({ error: "NotFound" });
      return;
    }
    const [{ cnt }] = await db.select({ cnt: sql<number>`count(*)::int` })
      .from(contactsTable)
      .where(eq(contactsTable.orgId, id));
    res.json({ ...org, contactCount: Number(cnt) });
  } catch (err) {
    req.log.error({ err }, "Get org error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/organisations/:id", requireEditor, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid organisation id" });
      return;
    }
    const { name, category, website, notes } = req.body;
    const [org] = await db.update(organisationsTable)
      .set({ name, category, website: website || null, notes: notes || null })
      .where(eq(organisationsTable.id, id))
      .returning();
    if (!org) {
      res.status(404).json({ error: "NotFound" });
      return;
    }
    const [{ cnt }] = await db.select({ cnt: sql<number>`count(*)::int` })
      .from(contactsTable)
      .where(eq(contactsTable.orgId, id));
    res.json({ ...org, contactCount: Number(cnt) });
  } catch (err) {
    req.log.error({ err }, "Update org error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.delete("/organisations/:id", requireEditor, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid organisation id" });
      return;
    }
    await db.delete(organisationsTable).where(eq(organisationsTable.id, id));
    res.json({ success: true, message: "Organisation deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete org error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
