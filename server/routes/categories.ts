import { Router, Response } from "express";
import { getDb, queryAll, queryOne, saveDbToDisk } from "../db";
import { authMiddleware, AuthRequest } from "../auth";

export const categoriesRouter = Router();

// GET /api/categories
categoriesRouter.get("/", async (_req, res) => {
  try {
    const db = await getDb();
    const sql = `
      SELECT 
        c.id,
        c.name,
        c.description,
        c.created_at as createdAt,
        COUNT(p.id) as productCount,
        COALESCE(SUM(p.quantity * p.cost_price), 0) as totalValue
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name ASC
    `;
    const categories = queryAll(db, sql).map((cat) => ({
      ...cat,
      totalValue: Number(cat.totalValue.toFixed(2)),
    }));
    return res.json({ categories });
  } catch (error: any) {
    console.error("Fetch categories error:", error);
    return res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// POST /api/categories
categoriesRouter.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Category name is required" });
    }

    const db = await getDb();
    const existing = queryOne(db, "SELECT id FROM categories WHERE LOWER(name) = LOWER(?)", [name.trim()]);
    if (existing) {
      return res.status(409).json({ error: `A category named "${name}" already exists` });
    }

    const id = `cat-${Date.now()}`;
    const now = new Date().toISOString();

    db.run(
      `INSERT INTO categories (id, name, description, created_at) VALUES (?, ?, ?, ?)`,
      [id, name.trim(), description ? description.trim() : "", now]
    );
    saveDbToDisk();

    return res.status(201).json({ message: "Category created successfully", categoryId: id });
  } catch (error: any) {
    console.error("Create category error:", error);
    return res.status(500).json({ error: "Failed to create category" });
  }
});

// PUT /api/categories/:id
categoriesRouter.put("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Category name is required" });
    }

    const db = await getDb();
    const existing = queryOne(db, "SELECT id FROM categories WHERE id = ?", [id]);
    if (!existing) {
      return res.status(404).json({ error: "Category not found" });
    }

    const duplicate = queryOne(db, "SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?", [
      name.trim(),
      id,
    ]);
    if (duplicate) {
      return res.status(409).json({ error: `Another category with name "${name}" already exists` });
    }

    db.run(
      `UPDATE categories SET name = ?, description = ? WHERE id = ?`,
      [name.trim(), description ? description.trim() : "", id]
    );
    saveDbToDisk();

    return res.json({ message: "Category updated successfully" });
  } catch (error: any) {
    console.error("Update category error:", error);
    return res.status(500).json({ error: "Failed to update category" });
  }
});

// DELETE /api/categories/:id
categoriesRouter.delete("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDb();

    const existing = queryOne(db, "SELECT id, name FROM categories WHERE id = ?", [id]);
    if (!existing) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Unlink products
    db.run("UPDATE products SET category_id = NULL WHERE category_id = ?", [id]);
    db.run("DELETE FROM categories WHERE id = ?", [id]);
    saveDbToDisk();

    return res.json({ message: `Category "${existing.name}" deleted` });
  } catch (error: any) {
    console.error("Delete category error:", error);
    return res.status(500).json({ error: "Failed to delete category" });
  }
});
