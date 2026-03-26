import { Router } from "express";
import { db, contactsTable, communicationsTable, organisationsTable, usersTable } from "@workspace/db";
import { eq, desc, sql, and, gt } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type TrackCounts = {
  identified: number;
  contacted: number;
  responded: number;
  inDiscussion: number;
  closedWon: number;
  closedLost: number;
};

function emptyTrack(): TrackCounts {
  return { identified: 0, contacted: 0, responded: 0, inDiscussion: 0, closedWon: 0, closedLost: 0 };
}

function incrementTrack(track: TrackCounts, status: string, count: number): void {
  switch (status) {
    case "identified": track.identified += count; break;
    case "contacted": track.contacted += count; break;
    case "responded": track.responded += count; break;
    case "in_discussion": track.inDiscussion += count; break;
    case "closed_won": track.closedWon += count; break;
    case "closed_lost": track.closedLost += count; break;
  }
}

router.get("/dashboard/actions", async (req, res) => {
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
      })
      .from(contactsTable)
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .where(
        and(
          sql`${contactsTable.nextFollowupDate} <= ${today}`,
          sql`${contactsTable.status} NOT IN ('closed_won', 'closed_lost')`
        )
      )
      .limit(20);

    const followupsDue = dueContacts.map(c => ({
      contactId: c.id,
      contactName: c.name,
      orgName: c.orgName ?? "",
      status: c.status,
      nextFollowupDate: c.nextFollowupDate,
      track: c.orgCategory ?? "research",
    }));

    // Find contacts with an inbound reply (email_received) that have no subsequent outbound comm
    const receivedComms = await db
      .select({
        contactId: communicationsTable.contactId,
        latestReceivedAt: sql<Date>`max(${communicationsTable.timestamp})`,
      })
      .from(communicationsTable)
      .where(sql`${communicationsTable.type} = 'email_received'`)
      .groupBy(communicationsTable.contactId);

    const unrespondedReplies: Array<{
      contactId: number;
      contactName: string;
      orgName: string;
      receivedAt: Date | null;
    }> = [];

    for (const received of receivedComms) {
      // Check if there is any outbound comm after the latest received timestamp
      const [outbound] = await db
        .select({ id: communicationsTable.id })
        .from(communicationsTable)
        .where(
          and(
            eq(communicationsTable.contactId, received.contactId),
            sql`${communicationsTable.type} IN ('email_sent', 'letter_sent', 'call', 'meeting', 'message')`,
            gt(communicationsTable.timestamp, received.latestReceivedAt)
          )
        )
        .limit(1);

      if (!outbound) {
        const [contact] = await db
          .select({
            id: contactsTable.id,
            name: contactsTable.name,
            orgName: organisationsTable.name,
          })
          .from(contactsTable)
          .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
          .where(eq(contactsTable.id, received.contactId))
          .limit(1);

        if (contact) {
          unrespondedReplies.push({
            contactId: contact.id,
            contactName: contact.name,
            orgName: contact.orgName ?? "",
            receivedAt: received.latestReceivedAt,
          });
        }
      }
    }

    res.json({ followupsDue, unrespondedReplies });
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

    const research = emptyTrack();
    const government = emptyTrack();
    const clinical = emptyTrack();

    for (const row of statusCounts) {
      const count = Number(row.count);
      const status = row.status;
      if (row.category === "research") {
        incrementTrack(research, status, count);
      } else if (row.category === "government") {
        incrementTrack(government, status, count);
      } else if (row.category === "hospital" || row.category === "lab") {
        incrementTrack(clinical, status, count);
      }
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

    const items = comms.map(c => ({
      id: c.id,
      type: c.type,
      description: c.subject ?? `${c.type} logged`,
      contactId: c.contactId,
      contactName: c.contactName,
      orgName: c.orgName,
      userId: c.loggedBy,
      userName: c.userName ?? "Unknown",
      timestamp: c.timestamp,
    }));

    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Dashboard activity error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
