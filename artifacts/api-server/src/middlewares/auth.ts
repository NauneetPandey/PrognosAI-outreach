import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../lib/auth.js";

export interface AuthenticatedRequest extends Request {
  user?: { userId: number; role: string };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  let token: string | undefined;

  const cookieToken = (req.cookies as Record<string, string | undefined>)?.["crm_token"];
  if (cookieToken) {
    token = cookieToken;
  } else {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    }
  }

  if (!token) {
    res.status(401).json({ error: "Unauthorized", message: "No token provided" });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid or expired token" });
    return;
  }
  req.user = payload;
  next();
}

export function requireMaster(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (req.user?.role !== "master") {
    res.status(403).json({ error: "Forbidden", message: "Master role required" });
    return;
  }
  next();
}

export function requireEditor(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (req.user?.role === "viewer") {
    res.status(403).json({ error: "Forbidden", message: "Editor or Master role required" });
    return;
  }
  next();
}
