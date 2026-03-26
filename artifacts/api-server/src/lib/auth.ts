import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

function getJwtSecret(): string {
  const secret = process.env["JWT_SECRET"];
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required but not set.");
  }
  return secret;
}

const JWT_EXPIRES_IN = "7d";

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function comparePassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signToken(payload: { userId: number; role: string }): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
}

export function signResetToken(userId: number, passwordHash: string): string {
  const hashFragment = passwordHash.slice(-10);
  return jwt.sign({ userId, purpose: "password-reset", phf: hashFragment }, getJwtSecret(), { expiresIn: "1h" });
}

export function verifyResetToken(token: string, currentPasswordHash: string): boolean {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: number; purpose?: string; phf?: string };
    if (decoded.purpose !== "password-reset") return false;
    if (decoded.phf !== currentPasswordHash.slice(-10)) return false;
    return true;
  } catch {
    return false;
  }
}

export function decodeResetToken(token: string): { userId: number } | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: number; purpose?: string };
    if (decoded.purpose !== "password-reset") return null;
    return { userId: decoded.userId };
  } catch {
    return null;
  }
}

export function verifyToken(token: string): { userId: number; role: string } | null {
  try {
    return jwt.verify(token, getJwtSecret()) as { userId: number; role: string };
  } catch {
    return null;
  }
}
