import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { getDb, queryAll, queryOne, saveDbToDisk } from "../db";
import { generateToken, authMiddleware, AuthRequest } from "../auth";

export const authRouter = Router();

// POST /api/auth/login
authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const db = await getDb();
    const user = queryOne(db, "SELECT * FROM users WHERE LOWER(email) = LOWER(?)", [email.trim()]);

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/auth/register
authRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

    const db = await getDb();
    const existing = queryOne(db, "SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [email.trim()]);
    if (existing) {
      return res.status(409).json({ error: "A user with this email already exists" });
    }

    const id = `usr-${Date.now()}`;
    const passwordHash = bcrypt.hashSync(password, 10);
    const userRole = role === "admin" ? "admin" : "staff";
    const now = new Date().toISOString();

    db.run(
      "INSERT INTO users (id, email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [id, email.trim(), passwordHash, name.trim(), userRole, now]
    );
    saveDbToDisk();

    const token = generateToken({ id, email: email.trim(), name: name.trim(), role: userRole });

    return res.status(201).json({
      token,
      user: {
        id,
        email: email.trim(),
        name: name.trim(),
        role: userRole,
        createdAt: now,
      },
    });
  } catch (error: any) {
    console.error("Register error:", error);
    return res.status(500).json({ error: "Failed to register user" });
  }
});

// GET /api/auth/me
authRouter.get("/me", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const db = await getDb();
    const user = queryOne(db, "SELECT id, email, name, role, created_at FROM users WHERE id = ?", [req.user.id]);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch user profile" });
  }
});

// GET /api/auth/demo-users
authRouter.get("/demo-users", async (_req: Request, res: Response) => {
  try {
    const db = await getDb();
    const users = queryAll(db, "SELECT id, email, name, role, created_at FROM users ORDER BY role ASC, name ASC");
    return res.json({ users });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch demo users" });
  }
});
