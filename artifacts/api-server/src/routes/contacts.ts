import { Router } from "express";
import {
  db, contactsTable, organisationsTable, usersTable,
  communicationsTable, contactStatusLogTable, notificationsTable
} from "@workspace/db";
import { eq, sql, desc, and, ilike, inArray } from "drizzle-orm";
import { requireAuth, requireEditor, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/contacts", async (req, res) => {
  try {
    const { orgId, status, assignedUserId, search, track } = req.query as Record<string, string>;

    const conditions = [];

    if (orgId) {
      const parsedOrgId = parseInt(orgId, 10);
      if (!isNaN(parsedOrgId)) {
        conditions.push(eq(contactsTable.orgId, parsedOrgId));
      }
    }

    if (status) {
      const validStatuses = ["identified", "contacted", "responded", "in_discussion", "closed_won", "closed_lost"];
      if (validStatuses.includes(status)) {
        conditions.push(eq(contactsTable.status, status as "identified" | "contacted" | "responded" | "in_discussion" | "closed_won" | "closed_lost"));
      }
    }

    if (assignedUserId) {
      const parsedUserId = parseInt(assignedUserId, 10);
      if (!isNaN(parsedUserId)) {
        conditions.push(eq(contactsTable.assignedUserId, parsedUserId));
      }
    }

    if (search) {
      conditions.push(ilike(contactsTable.name, `%${search}%`));
    }

    if (track) {
      const trackToCats: Record<string, ("research" | "government" | "hospital" | "lab")[]> = {
        research: ["research"],
        government: ["government"],
        clinical: ["hospital", "lab"],
      };
      const trackCats = trackToCats[track];
      if (trackCats) {
        conditions.push(inArray(organisationsTable.category, trackCats));
      }
    }

    const contacts = await db
      .select({
        id: contactsTable.id,
        orgId: contactsTable.orgId,
        name: contactsTable.name,
        role: contactsTable.role,
        email: contactsTable.email,
        phone: contactsTable.phone,
        linkedinUrl: contactsTable.linkedinUrl,
        status: contactsTable.status,
        assignedUserId: contactsTable.assignedUserId,
        nextFollowupDate: contactsTable.nextFollowupDate,
        notes: contactsTable.notes,
        createdAt: contactsTable.createdAt,
        orgName: organisationsTable.name,
        orgCategory: organisationsTable.category,
        assignedUserName: usersTable.name,
      })
      .from(contactsTable)
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .leftJoin(usersTable, eq(contactsTable.assignedUserId, usersTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    res.json(contacts);
  } catch (err) {
    req.log.error({ err }, "List contacts error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.post("/contacts", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { orgId, name, role, email, phone, linkedinUrl, status, assignedUserId, nextFollowupDate, notes } = req.body;
    if (!orgId || !name) {
      res.status(400).json({ error: "BadRequest", message: "orgId and name required" });
      return;
    }
    const [contact] = await db.insert(contactsTable).values({
      orgId, name, role: role || null, email: email || null, phone: phone || null,
      linkedinUrl: linkedinUrl || null, status: status || "identified",
      assignedUserId: assignedUserId || null, nextFollowupDate: nextFollowupDate || null,
      notes: notes || null,
    }).returning();

    await db.insert(contactStatusLogTable).values({
      contactId: contact.id,
      oldStatus: null,
      newStatus: contact.status,
      changedBy: req.user!.userId,
    });

    res.status(201).json(contact);
  } catch (err) {
    req.log.error({ err }, "Create contact error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.get("/contacts/:id", async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid contact id" });
      return;
    }

    const [contact] = await db
      .select({
        id: contactsTable.id,
        orgId: contactsTable.orgId,
        name: contactsTable.name,
        role: contactsTable.role,
        email: contactsTable.email,
        phone: contactsTable.phone,
        linkedinUrl: contactsTable.linkedinUrl,
        status: contactsTable.status,
        assignedUserId: contactsTable.assignedUserId,
        nextFollowupDate: contactsTable.nextFollowupDate,
        notes: contactsTable.notes,
        createdAt: contactsTable.createdAt,
        orgName: organisationsTable.name,
        orgCategory: organisationsTable.category,
        assignedUserName: usersTable.name,
      })
      .from(contactsTable)
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .leftJoin(usersTable, eq(contactsTable.assignedUserId, usersTable.id))
      .where(eq(contactsTable.id, id))
      .limit(1);

    if (!contact) {
      res.status(404).json({ error: "NotFound" });
      return;
    }

    const comms = await db
      .select({
        id: communicationsTable.id,
        contactId: communicationsTable.contactId,
        type: communicationsTable.type,
        subject: communicationsTable.subject,
        body: communicationsTable.body,
        timestamp: communicationsTable.timestamp,
        loggedBy: communicationsTable.loggedBy,
        duration: communicationsTable.duration,
        outcome: communicationsTable.outcome,
        loggedByName: usersTable.name,
      })
      .from(communicationsTable)
      .leftJoin(usersTable, eq(communicationsTable.loggedBy, usersTable.id))
      .where(eq(communicationsTable.contactId, id))
      .orderBy(desc(communicationsTable.timestamp));

    const statusLog = await db
      .select({
        id: contactStatusLogTable.id,
        oldStatus: contactStatusLogTable.oldStatus,
        newStatus: contactStatusLogTable.newStatus,
        changedBy: contactStatusLogTable.changedBy,
        changedAt: contactStatusLogTable.changedAt,
        changedByName: usersTable.name,
      })
      .from(contactStatusLogTable)
      .leftJoin(usersTable, eq(contactStatusLogTable.changedBy, usersTable.id))
      .where(eq(contactStatusLogTable.contactId, id))
      .orderBy(desc(contactStatusLogTable.changedAt));

    res.json({
      ...contact,
      communications: comms.map(c => ({ ...c, loggedByName: c.loggedByName ?? "Unknown" })),
      statusLog: statusLog.map(s => ({ ...s, changedByName: s.changedByName ?? "Unknown" })),
    });
  } catch (err) {
    req.log.error({ err }, "Get contact error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/contacts/:id", requireEditor, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid contact id" });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const updates: Partial<typeof contactsTable.$inferInsert> = {};
    if ("name" in body && typeof body.name === "string") updates.name = body.name;
    if ("role" in body) updates.role = typeof body.role === "string" && body.role ? body.role : null;
    if ("email" in body) updates.email = typeof body.email === "string" && body.email ? body.email : null;
    if ("phone" in body) updates.phone = typeof body.phone === "string" && body.phone ? body.phone : null;
    if ("linkedinUrl" in body) updates.linkedinUrl = typeof body.linkedinUrl === "string" && body.linkedinUrl ? body.linkedinUrl : null;
    if ("assignedUserId" in body) updates.assignedUserId = body.assignedUserId != null ? Number(body.assignedUserId) : null;
    if ("nextFollowupDate" in body) updates.nextFollowupDate = body.nextFollowupDate != null ? String(body.nextFollowupDate) : null;
    if ("notes" in body) updates.notes = typeof body.notes === "string" && body.notes ? body.notes : null;

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: "BadRequest", message: "No valid fields provided" });
      return;
    }

    const [contact] = await db.update(contactsTable).set(updates).where(eq(contactsTable.id, id)).returning();
    if (!contact) {
      res.status(404).json({ error: "NotFound" });
      return;
    }
    res.json(contact);
  } catch (err) {
    req.log.error({ err }, "Update contact error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.delete("/contacts/:id", requireEditor, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid contact id" });
      return;
    }
    await db.delete(contactsTable).where(eq(contactsTable.id, id));
    res.json({ success: true, message: "Contact deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete contact error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/contacts/:id/status", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid contact id" });
      return;
    }
    const { status } = req.body;
    const validStatuses = ["identified", "contacted", "responded", "in_discussion", "closed_won", "closed_lost"];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid status value" });
      return;
    }

    const [current] = await db.select().from(contactsTable).where(eq(contactsTable.id, id)).limit(1);
    if (!current) {
      res.status(404).json({ error: "NotFound" });
      return;
    }

    const [updated] = await db.update(contactsTable)
      .set({ status })
      .where(eq(contactsTable.id, id))
      .returning();

    await db.insert(contactStatusLogTable).values({
      contactId: id,
      oldStatus: current.status,
      newStatus: status,
      changedBy: req.user!.userId,
    });

    if (current.assignedUserId && current.assignedUserId !== req.user!.userId) {
      await db.insert(notificationsTable).values({
        userId: current.assignedUserId,
        message: `Status for ${current.name} changed from ${current.status} to ${status}`,
        contactId: id,
      });
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update contact status error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
