import { Router } from "express";
import { db, accessRequestsTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireMaster, type AuthenticatedRequest } from "../middlewares/auth.js";
import { hashPassword } from "../lib/auth.js";
import { sendMail } from "../lib/mailer.js";

const router = Router();

router.post("/access-requests", async (req, res) => {
  try {
    const { name, personalEmail, workEmail, requestedRole, organization, reason } = req.body as Record<string, unknown>;

    if (!name || !personalEmail) {
      res.status(400).json({ error: "BadRequest", message: "Name and personal email are required" });
      return;
    }

    const validRoles = ["editor", "viewer"];
    const role = typeof requestedRole === "string" && validRoles.includes(requestedRole)
      ? (requestedRole as "editor" | "viewer")
      : "viewer";

    const [request] = await db.insert(accessRequestsTable).values({
      name: String(name),
      personalEmail: String(personalEmail),
      workEmail: typeof workEmail === "string" && workEmail ? workEmail : null,
      requestedRole: role,
      organization: typeof organization === "string" && organization ? organization : null,
      reason: typeof reason === "string" && reason ? reason : null,
    }).returning();

    res.status(201).json({ success: true, id: request.id, message: "Access request submitted. You will be notified at your personal email when reviewed." });
  } catch (err) {
    console.error("Access request error:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to submit access request" });
  }
});

router.get("/access-requests", requireAuth, requireMaster, async (req, res) => {
  try {
    const requests = await db.select().from(accessRequestsTable).orderBy(desc(accessRequestsTable.createdAt));
    res.json(requests);
  } catch (err) {
    console.error("List access requests error:", err);
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/access-requests/:id/review", requireAuth, requireMaster, async (req: AuthenticatedRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid request id" });
      return;
    }

    const { action, password } = req.body as Record<string, unknown>;
    if (action !== "approve" && action !== "deny") {
      res.status(400).json({ error: "BadRequest", message: "Action must be 'approve' or 'deny'" });
      return;
    }

    const [request] = await db.select().from(accessRequestsTable).where(eq(accessRequestsTable.id, id)).limit(1);
    if (!request) {
      res.status(404).json({ error: "NotFound", message: "Access request not found" });
      return;
    }
    if (request.status !== "pending") {
      res.status(409).json({ error: "Conflict", message: "Request already reviewed" });
      return;
    }

    const newStatus = action === "approve" ? "approved" : "denied";

    await db.update(accessRequestsTable).set({
      status: newStatus,
      reviewedBy: req.user!.userId,
      reviewedAt: new Date(),
    }).where(eq(accessRequestsTable.id, id));

    if (action === "approve") {
      const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.email, request.personalEmail)).limit(1);
      if (!existingUser) {
        const tempPassword = typeof password === "string" && password ? password : Math.random().toString(36).slice(-10) + "!A1";
        const passwordHash = hashPassword(tempPassword);

        await db.insert(usersTable).values({
          name: request.name,
          email: request.personalEmail,
          passwordHash,
          role: request.requestedRole,
        });

        try {
          await sendMail({
            to: request.personalEmail,
            subject: "Your PrognosAI CRM Access Has Been Approved",
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
                <img src="https://prognosai.in/logo.png" alt="PrognosAI" style="height: 48px; margin-bottom: 24px;" />
                <h2 style="color: #1e293b;">Welcome to PrognosAI Outreach CRM</h2>
                <p>Hi <strong>${request.name}</strong>,</p>
                <p>Your access request has been <strong style="color: #16a34a;">approved</strong>. You can now sign in to the PrognosAI Outreach CRM.</p>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
                  <p style="margin: 0; font-size: 14px; color: #64748b;">Login credentials:</p>
                  <p style="margin: 8px 0 0; font-size: 16px;"><strong>Email:</strong> ${request.personalEmail}</p>
                  <p style="margin: 4px 0 0; font-size: 16px;"><strong>Temporary Password:</strong> <code style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px;">${tempPassword}</code></p>
                  <p style="margin: 4px 0 0; font-size: 16px;"><strong>Role:</strong> ${request.requestedRole}</p>
                </div>
                <p style="color: #ef4444; font-size: 14px;">Please change your password after first login.</p>
                <p>If you have any questions, contact us at <a href="mailto:contact@prognosai.in">contact@prognosai.in</a></p>
                <p style="color: #64748b; font-size: 13px; margin-top: 32px;">PrognosAI Technologies — Stay Ahead of Your Health</p>
              </div>
            `,
          });
        } catch (mailErr) {
          console.error("Failed to send approval email:", mailErr);
        }
      }
    } else {
      try {
        await sendMail({
          to: request.personalEmail,
          subject: "Your PrognosAI CRM Access Request",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px;">
              <h2 style="color: #1e293b;">PrognosAI Outreach CRM — Access Request Update</h2>
              <p>Hi <strong>${request.name}</strong>,</p>
              <p>Unfortunately, your access request has been <strong style="color: #dc2626;">declined</strong> at this time.</p>
              <p>If you believe this is an error or have questions, please reach out to us at <a href="mailto:contact@prognosai.in">contact@prognosai.in</a>.</p>
              <p style="color: #64748b; font-size: 13px; margin-top: 32px;">PrognosAI Technologies — Stay Ahead of Your Health</p>
            </div>
          `,
        });
      } catch (mailErr) {
        console.error("Failed to send denial email:", mailErr);
      }
    }

    res.json({ success: true, status: newStatus });
  } catch (err) {
    console.error("Review access request error:", err);
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
