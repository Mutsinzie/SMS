import { Router, Response } from "express";
import { getDb, seedDatabase, saveDbToDisk } from "../db";
import { authMiddleware, AuthRequest } from "../auth";

export const seedRouter = Router();

// POST /api/seed/reset - Reset sample inventory database
seedRouter.post("/reset", authMiddleware, async (_req: AuthRequest, res: Response) => {
  try {
    const db = await getDb();
    await seedDatabase(db);
    saveDbToDisk();
    return res.json({ message: "Database successfully reset to initial seed data" });
  } catch (error: any) {
    console.error("Seed reset error:", error);
    return res.status(500).json({ error: "Failed to reset sample database" });
  }
});
