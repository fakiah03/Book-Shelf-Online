import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

export type AuthedUser = {
  id: string;
  email: string | null;
  name: string | null;
  role: "customer" | "admin";
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authedUser?: AuthedUser;
    }
  }
}

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export async function loadOrCreateUser(
  clerkUserId: string,
): Promise<AuthedUser> {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, clerkUserId));

  let email: string | null = existing?.email ?? null;
  let name: string | null = existing?.name ?? null;

  try {
    const u = await clerkClient.users.getUser(clerkUserId);
    const primary = u.emailAddresses.find(
      (e) => e.id === u.primaryEmailAddressId,
    );
    email = primary?.emailAddress ?? u.emailAddresses[0]?.emailAddress ?? email;
    const composed = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
    name = composed || u.username || name;
  } catch {
    // best effort
  }

  let role: "customer" | "admin" = (existing?.role as "customer" | "admin") ??
    "customer";
  if (
    role !== "admin" &&
    email &&
    ADMIN_EMAILS.includes(email.toLowerCase())
  ) {
    role = "admin";
  }

  if (!existing) {
    await db.insert(usersTable).values({
      id: clerkUserId,
      email,
      name,
      role,
    });
  } else if (
    existing.email !== email ||
    existing.name !== name ||
    existing.role !== role
  ) {
    await db
      .update(usersTable)
      .set({ email, name, role })
      .where(eq(usersTable.id, clerkUserId));
  }

  return { id: clerkUserId, email, name, role };
}

export async function requireUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    req.authedUser = await loadOrCreateUser(userId);
    next();
  } catch (err) {
    req.log.error({ err }, "Failed to load user");
    res.status(500).json({ error: "Failed to load user" });
  }
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const user = await loadOrCreateUser(userId);
    if (user.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    req.authedUser = user;
    next();
  } catch (err) {
    req.log.error({ err }, "Failed to load user");
    res.status(500).json({ error: "Failed to load user" });
  }
}
