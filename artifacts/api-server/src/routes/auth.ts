import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, comparePassword, signToken, signResetToken, verifyResetToken, decodeResetToken } from "../lib/auth.js";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";
import { sendMail } from "../lib/mailer.js";

const router = Router();

const COOKIE_NAME = "crm_token";
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "BadRequest", message: "Email and password required" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (!user || !comparePassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid email or password" });
      return;
    }
    await db.update(usersTable).set({ lastLogin: new Date() }).where(eq(usersTable.id, user.id));
    const token = signToken({ userId: user.id, role: user.role });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE_MS,
      path: "/",
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "InternalServerError", message: "Login failed" });
  }
});

router.post("/auth/logout", requireAuth, (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ success: true, message: "Logged out" });
});

router.get("/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.userId;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) {
      res.status(404).json({ error: "NotFound", message: "User not found" });
      return;
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
    });
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.post("/auth/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "BadRequest", message: "Email is required" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase())).limit(1);
    if (user) {
      const token = signResetToken(user.id, user.passwordHash);
      const appOrigin = process.env["APP_PUBLIC_URL"]
        || (process.env["REPL_SLUG"] ? `https://${process.env["REPLIT_DEV_DOMAIN"]}` : "http://localhost:5173");
      const resetUrl = `${appOrigin}/reset-password?token=${token}`;
      try {
        await sendMail({
          to: user.email,
          subject: "PrognosAI CRM — Password Reset",
          html: `
            <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px;">
              <h2 style="color:#1e6fba;margin-bottom:8px;">Password Reset Request</h2>
              <p style="color:#475569;">Hi <strong>${user.name}</strong>,</p>
              <p style="color:#475569;">Click the button below to reset your password. This link expires in 1 hour.</p>
              <a href="${resetUrl}" style="display:inline-block;margin:24px 0;padding:12px 32px;background:#1e6fba;color:white;text-decoration:none;border-radius:8px;font-weight:600;">Reset Password</a>
              <p style="color:#94a3b8;font-size:13px;">If you didn't request this, you can safely ignore this email.</p>
              <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />
              <p style="color:#94a3b8;font-size:12px;">PrognosAI Technologies Pvt. Ltd.</p>
            </div>
          `,
        });
      } catch (mailErr) {
        req.log.error({ mailErr }, "Failed to send reset email");
      }
    }
    res.json({ success: true, message: "If an account with that email exists, a reset link has been sent." });
  } catch (err) {
    req.log.error({ err }, "Forgot password error");
    res.status(500).json({ error: "InternalServerError", message: "Something went wrong" });
  }
});

router.post("/auth/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      res.status(400).json({ error: "BadRequest", message: "Token and password are required" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "BadRequest", message: "Password must be at least 6 characters" });
      return;
    }
    const decoded = decodeResetToken(token);
    if (!decoded) {
      res.status(400).json({ error: "InvalidToken", message: "Reset link is invalid or has expired" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, decoded.userId)).limit(1);
    if (!user || !verifyResetToken(token, user.passwordHash)) {
      res.status(400).json({ error: "InvalidToken", message: "Reset link is invalid or has expired" });
      return;
    }
    const hashed = hashPassword(password);
    await db.update(usersTable).set({ passwordHash: hashed }).where(eq(usersTable.id, user.id));
    res.json({ success: true, message: "Password has been reset successfully" });
  } catch (err) {
    req.log.error({ err }, "Reset password error");
    res.status(500).json({ error: "InternalServerError", message: "Something went wrong" });
  }
});

export default router;
