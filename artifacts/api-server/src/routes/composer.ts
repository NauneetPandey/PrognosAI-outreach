import { Router } from "express";
import nodemailer from "nodemailer";
import { db, contactsTable, organisationsTable, templatesTable, communicationsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireEditor, type AuthenticatedRequest } from "../middlewares/auth.js";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();
router.use(requireAuth);

async function getContactWithOrg(contactId: number) {
  const [result] = await db
    .select({
      contact: contactsTable,
      org: organisationsTable,
    })
    .from(contactsTable)
    .leftJoin(organisationsTable, eq(contactsTable.orgId, organisationsTable.id))
    .where(eq(contactsTable.id, contactId))
    .limit(1);
  return result;
}

async function generateDraftWithAI(prompt: string): Promise<string> {
  const geminiKey = process.env["GEMINI_API_KEY"];
  if (geminiKey) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      console.error("Gemini error, falling back to template", err);
    }
  }
  return ""; // fallback: return empty, use template as-is
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}

router.post("/composer/draft", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { contactId, templateId, mode, datasetName, specificAsk, yourName } = req.body;

    const data = await getContactWithOrg(contactId);
    if (!data) {
      res.status(404).json({ error: "NotFound", message: "Contact not found" });
      return;
    }

    const [template] = await db.select().from(templatesTable).where(eq(templatesTable.id, templateId)).limit(1);
    if (!template) {
      res.status(404).json({ error: "NotFound", message: "Template not found" });
      return;
    }

    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);

    const vars: Record<string, string> = {
      contact_name: data.contact.name,
      org_name: data.org?.name || "",
      dataset_name: datasetName || "your dataset",
      specific_ask: specificAsk || "explore a potential data partnership",
      your_name: yourName || user?.name || "PrognosAI Team",
    };

    const baseSubject = fillTemplate(template.subjectTemplate || "", vars);
    const baseBody = fillTemplate(template.bodyTemplate, vars);

    const aiPrompt = mode === "informal"
      ? `You are drafting a personalized outreach email for PrognosAI, a preventive health AI startup in India. 
Context: We are reaching out to ${data.contact.name} (${data.contact.role || "relevant contact"}) at ${data.org?.name || "their organization"}.
Organization type: ${data.org?.category || "research"}.
Template to personalize: ${baseBody}
Dataset interest: ${datasetName || "biomarker/health datasets"}.
Specific ask: ${specificAsk || "explore data partnership"}.
Sender: ${vars.your_name}.
Write a warm, professional, conversational outreach email. Keep it concise (3-4 paragraphs). Return only the email body, no subject line.`
      : `You are drafting a formal institutional letter for PrognosAI, a preventive health AI startup in India.
Context: Writing to ${data.contact.name} at ${data.org?.name || "their institution"}.
Template: ${baseBody}
Dataset interest: ${datasetName || "health datasets"}.
Specific ask: ${specificAsk || "formal data collaboration request"}.
Write in formal Indian institutional letter style. Include appropriate honorifics. Return only the letter body.`;

    let draftBody = await generateDraftWithAI(aiPrompt);
    if (!draftBody) draftBody = baseBody;

    const subject = baseSubject || `Partnership Enquiry - PrognosAI x ${data.org?.name || "Your Organisation"}`;

    res.json({ subject, body: draftBody });
  } catch (err) {
    req.log.error({ err }, "Draft error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.post("/composer/send", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { contactId, subject, body, templateId } = req.body;

    const data = await getContactWithOrg(contactId);
    if (!data) {
      res.status(404).json({ error: "NotFound", message: "Contact not found" });
      return;
    }

    if (!data.contact.email) {
      res.status(400).json({ error: "BadRequest", message: "Contact has no email address" });
      return;
    }

    const smtpHost = process.env["HOSTINGER_SMTP_HOST"];
    const smtpPort = parseInt(process.env["HOSTINGER_SMTP_PORT"] || "465");
    const smtpUser = "contact@prognosai.in";
    const smtpPass = process.env["HOSTINGER_SMTP_PASSWORD"];

    if (!smtpHost || !smtpPass) {
      res.status(503).json({ error: "ServiceUnavailable", message: "SMTP not configured" });
      return;
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: `PrognosAI <${smtpUser}>`,
      to: data.contact.email,
      subject,
      text: body,
    });

    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);

    const [comm] = await db.insert(communicationsTable).values({
      contactId,
      type: "email_sent",
      subject,
      body,
      timestamp: new Date(),
      loggedBy: req.user!.userId,
    }).returning();

    res.json({ ...comm, loggedByName: user?.name || "Unknown" });
  } catch (err) {
    req.log.error({ err }, "Send email error");
    res.status(500).json({ error: "InternalServerError", message: "Failed to send email" });
  }
});

router.post("/composer/letter", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { contactId, templateId, datasetName, specificAsk, yourName, subject, body: providedBody } = req.body;

    const data = await getContactWithOrg(contactId);
    if (!data) {
      res.status(404).json({ error: "NotFound", message: "Contact not found" });
      return;
    }

    const [template] = await db.select().from(templatesTable).where(eq(templatesTable.id, templateId)).limit(1);
    if (!template) {
      res.status(404).json({ error: "NotFound", message: "Template not found" });
      return;
    }

    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);

    const vars: Record<string, string> = {
      contact_name: data.contact.name,
      org_name: data.org?.name || "",
      dataset_name: datasetName || "your dataset",
      specific_ask: specificAsk || "explore a potential data partnership",
      your_name: yourName || user?.name || "PrognosAI Team",
    };

    let letterBody: string;
    if (typeof providedBody === "string" && providedBody.trim()) {
      letterBody = providedBody.trim();
    } else {
      const baseBody = fillTemplate(template.bodyTemplate, vars);
      const aiPrompt = `You are drafting a formal institutional letter for PrognosAI, an AI-based preventive health startup.
Context: Writing to ${data.contact.name} (${data.contact.role || "Director"}) at ${data.org?.name || "the institution"}.
Template body: ${baseBody}
Dataset interest: ${datasetName || "health/biomarker datasets"}.
Specific ask: ${specificAsk || "formal data collaboration"}.
Sender: ${vars.your_name}.
Write a complete, formal letter body in professional Indian institutional style. Use proper honorifics. Return only the letter body content.`;
      letterBody = await generateDraftWithAI(aiPrompt) || baseBody;
    }

    const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    const letterSubject = subject || `Re: Data Partnership Proposal — PrognosAI x ${data.org?.name || "Your Institution"}`;

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            children: [new TextRun({ text: "PrognosAI Technologies Pvt. Ltd.", bold: true, size: 28 })],
          }),
          new Paragraph({ children: [new TextRun({ text: "Preventive Health AI | contact@prognosai.in", size: 20, color: "666666" })] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: today })] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: `To,`, bold: false })] }),
          new Paragraph({ children: [new TextRun({ text: data.contact.name, bold: true })] }),
          ...(data.contact.role ? [new Paragraph({ children: [new TextRun({ text: data.contact.role })] })] : []),
          ...(data.org ? [new Paragraph({ children: [new TextRun({ text: data.org.name })] })] : []),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: `Subject: ${letterSubject}`, bold: true })] }),
          new Paragraph({ text: "" }),
          ...letterBody.split("\n").map(line => new Paragraph({ children: [new TextRun({ text: line })] })),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: "Yours sincerely," })] }),
          new Paragraph({ text: "" }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: vars.your_name, bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "PrognosAI Technologies Pvt. Ltd." })] }),
        ],
      }],
    });

    const buffer = await Packer.toBuffer(doc);

    const filename = `PrognosAI_Letter_${data.org?.name?.replace(/\s+/g, "_") || contactId}_${Date.now()}.docx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    req.log.error({ err }, "Letter generation error");
    res.status(500).json({ error: "InternalServerError", message: "Failed to generate letter" });
  }
});

router.post("/composer/letter/confirm", requireEditor, async (req: AuthenticatedRequest, res) => {
  try {
    const { contactId, subject, body, sentAt } = req.body;

    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);

    const [comm] = await db.insert(communicationsTable).values({
      contactId,
      type: "letter_sent",
      subject: subject || "Formal Letter Sent",
      body: body || null,
      timestamp: sentAt ? new Date(sentAt) : new Date(),
      loggedBy: req.user!.userId,
    }).returning();

    res.json({ ...comm, loggedByName: user?.name || "Unknown" });
  } catch (err) {
    req.log.error({ err }, "Confirm letter error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
