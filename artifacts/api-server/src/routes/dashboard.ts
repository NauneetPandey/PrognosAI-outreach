import { Router } from "express";
import { db, contactsTable, communicationsTable, organisationsTable, usersTable } from "@workspace/db";
import { eq, lte, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/dashboard/actions", async (req: AuthenticatedRequest, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];

    const dueContacts = await db
      .select({
        id: contactsTable.id,
        name: contactsTable.name,
        status: contactsTable.status,
        nextFollowupDate: contactsTable.nextFollowupDate,
        orgName: organisationsTable.name,
        orgCategory: organisationsTable.category,
        assignedUserId: contactsTable.assignedUserId,
      })
      .from(contactsTable)
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .where(sql`${contactsTable.nextFollowupDate} <= ${today} AND ${contactsTable.status} NOT IN ('closed_won', 'closed_lost')`)
      .limit(20);

    const followupsDue = dueContacts.map((c) => ({
      contactId: c.id,
      contactName: c.name,
      orgName: c.orgName || "",
      status: c.status,
      nextFollowupDate: c.nextFollowupDate,
      track: c.orgCategory || "research",
    }));

    res.json({ followupsDue, unrespondedReplies: [] });
  } catch (err) {
    req.log.error({ err }, "Dashboard actions error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.get("/dashboard/pipeline", async (req, res) => {
  try {
    const statusCounts = await db
      .select({
        category: organisationsTable.category,
        status: contactsTable.status,
        count: sql<number>`count(*)::int`,
      })
      .from(contactsTable)
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .groupBy(organisationsTable.category, contactsTable.status);

    const emptyTrack = () => ({
      identified: 0, contacted: 0, responded: 0,
      inDiscussion: 0, closedWon: 0, closedLost: 0,
    });

    const trackMap: Record<string, Record<string, string>> = {
      research: { identified: "identified", contacted: "contacted", responded: "responded", in_discussion: "inDiscussion", closed_won: "closedWon", closed_lost: "closedLost" },
      government: { identified: "identified", contacted: "contacted", responded: "responded", in_discussion: "inDiscussion", closed_won: "closedWon", closed_lost: "closedLost" },
      clinical: { identified: "identified", contacted: "contacted", responded: "responded", in_discussion: "inDiscussion", closed_won: "closedWon", closed_lost: "closedLost" },
    };

    const research = emptyTrack();
    const government = emptyTrack();
    const clinical = emptyTrack();

    for (const row of statusCounts) {
      const cat = row.category;
      const status = row.status;
      const count = Number(row.count);

      const statusKey = status === "in_discussion" ? "inDiscussion" : status === "closed_won" ? "closedWon" : status === "closed_lost" ? "closedLost" : status;

      if (cat === "research") (research as any)[statusKey] = count;
      else if (cat === "government") (government as any)[statusKey] = count;
      else if (cat === "hospital" || cat === "lab") (clinical as any)[statusKey] = ((clinical as any)[statusKey] || 0) + count;
    }

    res.json({ research, government, clinical });
  } catch (err) {
    req.log.error({ err }, "Dashboard pipeline error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.get("/dashboard/activity", async (req, res) => {
  try {
    const comms = await db
      .select({
        id: communicationsTable.id,
        type: communicationsTable.type,
        subject: communicationsTable.subject,
        timestamp: communicationsTable.timestamp,
        loggedBy: communicationsTable.loggedBy,
        contactId: communicationsTable.contactId,
        contactName: contactsTable.name,
        orgName: organisationsTable.name,
        userName: usersTable.name,
      })
      .from(communicationsTable)
      .leftJoin(contactsTable, eq(communicationsTable.contactId, contactsTable.id))
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .leftJoin(usersTable, eq(communicationsTable.loggedBy, usersTable.id))
      .orderBy(desc(communicationsTable.timestamp))
      .limit(10);

    const items = comms.map((c) => ({
      id: c.id,
      type: c.type,
      description: c.subject || `${c.type} logged`,
      contactId: c.contactId,
      contactName: c.contactName,
      orgName: c.orgName,
      userId: c.loggedBy,
      userName: c.userName || "Unknown",
      timestamp: c.timestamp,
    }));
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Dashboard activity error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
