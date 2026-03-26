import { Router } from "express";
import { db, contactsTable, organisationsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireMaster } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/export/leads", requireMaster, async (req, res) => {
  try {
    const contacts = await db
      .select({
        id: contactsTable.id,
        name: contactsTable.name,
        role: contactsTable.role,
        email: contactsTable.email,
        phone: contactsTable.phone,
        linkedinUrl: contactsTable.linkedinUrl,
        status: contactsTable.status,
        nextFollowupDate: contactsTable.nextFollowupDate,
        notes: contactsTable.notes,
        createdAt: contactsTable.createdAt,
        orgName: organisationsTable.name,
        orgCategory: organisationsTable.category,
        orgWebsite: organisationsTable.website,
        assignedUserName: usersTable.name,
      })
      .from(contactsTable)
      .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
      .leftJoin(usersTable, eq(contactsTable.assignedUserId, usersTable.id));

    const headers = [
      "ID", "Contact Name", "Role", "Email", "Phone", "LinkedIn",
      "Status", "Next Followup", "Notes", "Org Name", "Org Category",
      "Org Website", "Assigned To", "Created At"
    ];

    const rows = contacts.map(c => [
      c.id,
      c.name,
      c.role || "",
      c.email || "",
      c.phone || "",
      c.linkedinUrl || "",
      c.status,
      c.nextFollowupDate || "",
      (c.notes || "").replace(/,/g, ";").replace(/\n/g, " "),
      c.orgName || "",
      c.orgCategory || "",
      c.orgWebsite || "",
      c.assignedUserName || "",
      c.createdAt.toISOString(),
    ]);

    const csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="prognosai_leads_${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    req.log.error({ err }, "Export leads error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
