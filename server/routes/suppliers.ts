import { Router, Response } from "express";
import { getDb, queryAll, queryOne, saveDbToDisk } from "../db";
import { authMiddleware, AuthRequest } from "../auth";

export const suppliersRouter = Router();

// GET /api/suppliers
suppliersRouter.get("/", async (_req, res) => {
  try {
    const db = await getDb();
    const sql = `
      SELECT 
        s.id,
        s.name,
        s.contact,
        s.email,
        s.phone,
        s.address,
        s.created_at as createdAt,
        COUNT(p.id) as productCount
      FROM suppliers s
      LEFT JOIN products p ON p.supplier_id = s.id
      GROUP BY s.id
      ORDER BY s.name ASC
    `;
    const suppliers = queryAll(db, sql);
    return res.json({ suppliers });
  } catch (error: any) {
    console.error("Fetch suppliers error:", error);
    return res.status(500).json({ error: "Failed to fetch suppliers" });
  }
});

// GET /api/suppliers/:id
suppliersRouter.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();

    const supplier = queryOne(
      db,
      "SELECT id, name, contact, email, phone, address, created_at as createdAt FROM suppliers WHERE id = ?",
      [id]
    );

    if (!supplier) {
      return res.status(404).json({ error: "Supplier not found" });
    }

    const productsSql = `
      SELECT 
        id, sku, name, quantity, reorder_level as reorderLevel, unit_price as unitPrice, cost_price as costPrice
      FROM products
      WHERE supplier_id = ?
      ORDER BY name ASC
    `;
    const products = queryAll(db, productsSql, [id]);

    return res.json({ supplier: { ...supplier, products, productCount: products.length } });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch supplier details" });
  }
});

// POST /api/suppliers
suppliersRouter.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name, contact, email, phone, address } = req.body;
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Supplier name is required" });
    }

    const db = await getDb();
    const id = `sup-${Date.now()}`;
    const now = new Date().toISOString();

    db.run(
      `INSERT INTO suppliers (id, name, contact, email, phone, address, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name.trim(),
        contact ? contact.trim() : null,
        email ? email.trim() : null,
        phone ? phone.trim() : null,
        address ? address.trim() : null,
        now,
      ]
    );
    saveDbToDisk();

    return res.status(201).json({ message: "Supplier created successfully", supplierId: id });
  } catch (error: any) {
    console.error("Create supplier error:", error);
    return res.status(500).json({ error: "Failed to create supplier" });
  }
});

// PUT /api/suppliers/:id
suppliersRouter.put("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, contact, email, phone, address } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Supplier name is required" });
    }

    const db = await getDb();
    const existing = queryOne(db, "SELECT id FROM suppliers WHERE id = ?", [id]);
    if (!existing) {
      return res.status(404).json({ error: "Supplier not found" });
    }

    db.run(
      `UPDATE suppliers SET name = ?, contact = ?, email = ?, phone = ?, address = ? WHERE id = ?`,
      [
        name.trim(),
        contact ? contact.trim() : null,
        email ? email.trim() : null,
        phone ? phone.trim() : null,
        address ? address.trim() : null,
        id,
      ]
    );
    saveDbToDisk();

    return res.json({ message: "Supplier updated successfully" });
  } catch (error: any) {
    console.error("Update supplier error:", error);
    return res.status(500).json({ error: "Failed to update supplier" });
  }
});

// DELETE /api/suppliers/:id
suppliersRouter.delete("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const db = await getDb();

    const existing = queryOne(db, "SELECT id, name FROM suppliers WHERE id = ?", [id]);
    if (!existing) {
      return res.status(404).json({ error: "Supplier not found" });
    }

    // Unlink products from this supplier
    db.run("UPDATE products SET supplier_id = NULL WHERE supplier_id = ?", [id]);
    db.run("DELETE FROM suppliers WHERE id = ?", [id]);
    saveDbToDisk();

    return res.json({ message: `Supplier "${existing.name}" removed` });
  } catch (error: any) {
    console.error("Delete supplier error:", error);
    return res.status(500).json({ error: "Failed to delete supplier" });
  }
});
