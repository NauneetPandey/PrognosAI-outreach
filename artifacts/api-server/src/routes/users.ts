import { Router } from "express";
import { db, usersTable, communicationsTable, contactsTable, organisationsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { hashPassword } from "../lib/auth.js";
import { requireAuth, requireMaster, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/users", requireMaster, async (req, res) => {
  try {
    const users = await db.select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
      lastLogin: usersTable.lastLogin,
    }).from(usersTable).orderBy(usersTable.createdAt);
    res.json(users);
  } catch (err) {
    req.log.error({ err }, "List users error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.post("/users", requireMaster, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      res.status(400).json({ error: "BadRequest", message: "All fields required" });
      return;
    }
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(usersTable);
    if (count >= 5) {
      res.status(422).json({ error: "LimitExceeded", message: "Maximum of 5 users allowed" });
      return;
    }
    const passwordHash = hashPassword(password);
    const [user] = await db.insert(usersTable).values({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
    }).returning();
    res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
    });
  } catch (err: unknown) {
    if (typeof err === "object" && err !== null && "code" in err && (err as Record<string, unknown>).code === "23505") {
      res.status(409).json({ error: "Conflict", message: "Email already exists" });
      return;
    }
    req.log.error({ err }, "Create user error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.put("/users/:id", requireMaster, async (req: AuthenticatedRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "BadRequest", message: "Invalid user id" });
      return;
    }
    const { name, role, password } = req.body as Record<string, unknown>;
    const validRoles = ["master", "editor", "viewer"];
    if (role !== undefined && (typeof role !== "string" || !validRoles.includes(role))) {
      res.status(400).json({ error: "BadRequest", message: "Invalid role. Must be master, editor, or viewer" });
      return;
    }
    const updates: Record<string, unknown> = {};
    if (typeof name === "string" && name.trim()) updates.name = name.trim();
    if (typeof role === "string" && role) updates.role = role;
    if (typeof password === "string" && password) updates.passwordHash = hashPassword(password);

    const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
    if (!user) {
      res.status(404).json({ error: "NotFound", message: "User not found" });
      return;
    }
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, lastLogin: user.lastLogin });
  } catch (err) {
    req.log.error({ err }, "Update user error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.delete("/users/:id", requireMaster, async (req: AuthenticatedRequest, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (id === req.user!.userId) {
      res.status(400).json({ error: "BadRequest", message: "Cannot delete your own account" });
      return;
    }
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete user error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

router.get("/users/activity", requireMaster, async (req, res) => {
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
      .limit(50);

    const items = comms.map((c) => ({
      id: c.id,
      type: c.type,
      description: c.subject || `${c.type} with ${c.contactName || "unknown"}`,
      contactId: c.contactId,
      contactName: c.contactName,
      orgName: c.orgName,
      userId: c.loggedBy,
      userName: c.userName || "Unknown",
      timestamp: c.timestamp,
    }));
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Users activity error");
    res.status(500).json({ error: "InternalServerError" });
  }
});

export default router;
