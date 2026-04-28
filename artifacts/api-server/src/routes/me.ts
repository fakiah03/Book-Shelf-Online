import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { loadOrCreateUser } from "../lib/auth";

const router: IRouter = Router();

router.get("/me", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.json({ signedIn: false });
    return;
  }
  try {
    const user = await loadOrCreateUser(userId);
    res.json({
      signedIn: true,
      userId: user.id,
      email: user.email ?? undefined,
      name: user.name ?? undefined,
      role: user.role,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load user in /me");
    res.status(500).json({ error: "Failed to load user" });
  }
});

export default router;
