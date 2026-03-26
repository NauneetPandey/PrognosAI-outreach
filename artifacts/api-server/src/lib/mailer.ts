import nodemailer from "nodemailer";

export function createTransporter() {
  const host = process.env["HOSTINGER_SMTP_HOST"];
  const port = parseInt(process.env["HOSTINGER_SMTP_PORT"] || "465");
  const user = process.env["HOSTINGER_SMTP_USER"] || "contact@prognosai.in";
  const pass = process.env["HOSTINGER_SMTP_PASSWORD"];

  if (!host || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
}) {
  const transporter = createTransporter();
  if (!transporter) throw new Error("SMTP not configured");
  await transporter.sendMail({
    from: '"PrognosAI Outreach CRM" <contact@prognosai.in>',
    ...opts,
  });
}
