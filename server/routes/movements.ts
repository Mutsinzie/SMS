import { Router, Response } from "express";
import { getDb, queryAll, queryOne, saveDbToDisk } from "../db";
import { authMiddleware, AuthRequest } from "../auth";

export const movementsRouter = Router();

// Standard suggested movement reasons
const STANDARD_REASONS = {
  IN: [
    "Purchase Order Receipt",
    "Supplier Restock",
    "Customer Return",
    "Inventory Count Adjustment (+)",
    "Found / Recovered Stock",
    "Initial Stock Intake",
    "Internal Transfer In",
  ],
  OUT: [
    "Customer Sale / Fulfillment",
    "Damaged / Defective Stock",
    "Expired / Spoilage",
    "Inventory Count Adjustment (-)",
    "Internal Business Use",
    "Loss / Shrinkage",
    "Return to Supplier",
    "Promotional / Sample Sample",
  ],
};

// GET /api/movements/reasons
movementsRouter.get("/reasons", (_req, res) => {
  return res.json(STANDARD_REASONS);
});

// GET /api/movements
movementsRouter.get("/", async (req, res) => {
  try {
    const { productId, type, search, startDate, endDate, limit = 100, offset = 0 } = req.query;
    const db = await getDb();

    let sql = `
      SELECT 
        m.id,
        m.product_id as productId,
        p.name as productName,
        p.sku as productSku,
        m.type,
        m.quantity,
        m.reason,
        m.reference_number as referenceNumber,
        m.unit_cost as unitCost,
        m.created_at as createdAt,
        m.user_id as userId,
        u.name as userName,
        u.email as userEmail
      FROM stock_movements m
      JOIN products p ON m.product_id = p.id
      LEFT JOIN users u ON m.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (productId && typeof productId === "string" && productId !== "all") {
      sql += ` AND m.product_id = ?`;
      params.push(productId);
    }

    if (type && typeof type === "string" && (type === "IN" || type === "OUT")) {
      sql += ` AND m.type = ?`;
      params.push(type);
    }

    if (search && typeof search === "string" && search.trim() !== "") {
      sql += ` AND (LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(m.reason) LIKE ? OR LOWER(m.reference_number) LIKE ?)`;
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, term, term);
    }

    if (startDate && typeof startDate === "string") {
      sql += ` AND m.created_at >= ?`;
      params.push(startDate);
    }

    if (endDate && typeof endDate === "string") {
      // Append end of day time if date only
      const endTimestamp = endDate.includes("T") ? endDate : `${endDate}T23:59:59.999Z`;
      sql += ` AND m.created_at <= ?`;
      params.push(endTimestamp);
    }

    sql += ` ORDER BY m.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit as string, 10) || 100, parseInt(offset as string, 10) || 0);

    const movements = queryAll(db, sql, params);

    // Summary counts
    const totalCountSql = `SELECT COUNT(*) as total FROM stock_movements`;
    const totalCount = queryOne(db, totalCountSql)?.total || 0;

    return res.json({ movements, total: totalCount });
  } catch (error: any) {
    console.error("Fetch movements error:", error);
    return res.status(500).json({ error: "Failed to fetch stock movements" });
  }
});

// POST /api/movements
movementsRouter.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { productId, type, quantity, reason, referenceNumber, unitCost } = req.body;

    if (!productId || !type || !quantity || !reason) {
      return res.status(400).json({ error: "Product, movement type, quantity, and reason are required" });
    }

    if (type !== "IN" && type !== "OUT") {
      return res.status(400).json({ error: "Movement type must be either 'IN' or 'OUT'" });
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: "Quantity must be a positive integer greater than zero" });
    }

    const db = await getDb();
    const product = queryOne(db, "SELECT * FROM products WHERE id = ?", [productId]);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Check stock sufficiency for OUT movements
    if (type === "OUT" && product.quantity < qty) {
      return res.status(400).json({
        error: `Insufficient stock. Current available quantity is ${product.quantity}, but requested to remove ${qty}.`,
        currentStock: product.quantity,
      });
    }

    const newQuantity = type === "IN" ? product.quantity + qty : product.quantity - qty;
    const now = new Date().toISOString();
    const movId = `mov-${Date.now()}`;
    const cost = unitCost !== undefined ? parseFloat(unitCost) : product.cost_price;

    // Execute atomic update
    db.run(
      `INSERT INTO stock_movements (id, product_id, type, quantity, reason, reference_number, user_id, unit_cost, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        movId,
        productId,
        type,
        qty,
        reason.trim(),
        referenceNumber ? referenceNumber.trim() : null,
        req.user?.id || null,
        cost,
        now,
      ]
    );

    db.run(`UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?`, [newQuantity, now, productId]);

    saveDbToDisk();

    return res.status(201).json({
      message: `Stock ${type} recorded successfully. Updated stock level: ${newQuantity} units.`,
      movementId: movId,
      newQuantity,
      previousQuantity: product.quantity,
    });
  } catch (error: any) {
    console.error("Create movement error:", error);
    return res.status(500).json({ error: "Failed to record stock movement" });
  }
});
