import { Router, Response } from "express";
import { getDb, queryAll, queryOne, saveDbToDisk } from "../db";
import { authMiddleware, AuthRequest } from "../auth";

export const productsRouter = Router();

// GET /api/products
productsRouter.get("/", async (req, res) => {
  try {
    const { search, categoryId, supplierId, stockStatus, sortBy, sortOrder } = req.query;
    const db = await getDb();

    let sql = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.category_id as categoryId,
        c.name as categoryName,
        p.supplier_id as supplierId,
        s.name as supplierName,
        p.quantity,
        p.reorder_level as reorderLevel,
        p.unit_price as unitPrice,
        p.cost_price as costPrice,
        p.description,
        p.created_at as createdAt,
        p.updated_at as updatedAt
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search && typeof search === "string" && search.trim() !== "") {
      sql += ` AND (LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.description) LIKE ?)`;
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, term);
    }

    if (categoryId && typeof categoryId === "string" && categoryId !== "all") {
      sql += ` AND p.category_id = ?`;
      params.push(categoryId);
    }

    if (supplierId && typeof supplierId === "string" && supplierId !== "all") {
      sql += ` AND p.supplier_id = ?`;
      params.push(supplierId);
    }

    if (stockStatus && typeof stockStatus === "string") {
      if (stockStatus === "low") {
        sql += ` AND p.quantity <= p.reorder_level AND p.quantity > 0`;
      } else if (stockStatus === "out") {
        sql += ` AND p.quantity <= 0`;
      } else if (stockStatus === "in_stock") {
        sql += ` AND p.quantity > p.reorder_level`;
      } else if (stockStatus === "critical") {
        sql += ` AND p.quantity <= p.reorder_level`;
      }
    }

    // Sorting
    const validSortCols: Record<string, string> = {
      name: "p.name",
      sku: "p.sku",
      quantity: "p.quantity",
      unitPrice: "p.unit_price",
      costPrice: "p.cost_price",
      createdAt: "p.created_at",
      category: "c.name",
    };

    const sortCol = sortBy && typeof sortBy === "string" && validSortCols[sortBy] ? validSortCols[sortBy] : "p.name";
    const order = sortOrder === "desc" ? "DESC" : "ASC";

    sql += ` ORDER BY ${sortCol} ${order}`;

    const rawProducts = queryAll(db, sql, params);

    const products = rawProducts.map((p) => ({
      ...p,
      isLowStock: p.quantity <= p.reorderLevel && p.quantity > 0,
      isOutOfStock: p.quantity <= 0,
      totalCostValue: Number((p.quantity * p.costPrice).toFixed(2)),
      totalRetailValue: Number((p.quantity * p.unitPrice).toFixed(2)),
    }));

    return res.json({ products });
  } catch (error: any) {
    console.error("Fetch products error:", error);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
});

// GET /api/products/alerts/low-stock
productsRouter.get("/alerts/low-stock", async (_req, res) => {
  try {
    const db = await getDb();
    const sql = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.category_id as categoryId,
        c.name as categoryName,
        p.supplier_id as supplierId,
        s.name as supplierName,
        p.quantity,
        p.reorder_level as reorderLevel,
        p.unit_price as unitPrice,
        p.cost_price as costPrice
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.quantity <= p.reorder_level
      ORDER BY (p.quantity - p.reorder_level) ASC, p.quantity ASC
    `;
    const lowStockProducts = queryAll(db, sql).map((p) => ({
      ...p,
      isLowStock: p.quantity <= p.reorderLevel && p.quantity > 0,
      isOutOfStock: p.quantity <= 0,
      deficit: Math.max(0, p.reorderLevel - p.quantity),
    }));

    return res.json({ lowStockProducts });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch low stock alerts" });
  }
});

// GET /api/products/:id
productsRouter.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();

    const sql = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.category_id as categoryId,
        c.name as categoryName,
        p.supplier_id as supplierId,
        s.name as supplierName,
        s.contact as supplierContact,
        s.email as supplierEmail,
        s.phone as supplierPhone,
        p.quantity,
        p.reorder_level as reorderLevel,
        p.unit_price as unitPrice,
        p.cost_price as costPrice,
        p.description,
        p.created_at as createdAt,
        p.updated_at as updatedAt
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.id = ?
    `;

    const product = queryOne(db, sql, [id]);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Get movement history for this product
    const movementsSql = `
      SELECT 
        m.id,
        m.product_id as productId,
        m.type,
        m.quantity,
        m.reason,
        m.reference_number as referenceNumber,
        m.unit_cost as unitCost,
        m.created_at as createdAt,
        m.user_id as userId,
        u.name as userName
      FROM stock_movements m
      LEFT JOIN users u ON m.user_id = u.id
      WHERE m.product_id = ?
      ORDER BY m.created_at DESC
      LIMIT 50
    `;
    const movements = queryAll(db, movementsSql, [id]);

    const enriched = {
      ...product,
      isLowStock: product.quantity <= product.reorderLevel && product.quantity > 0,
      isOutOfStock: product.quantity <= 0,
      totalCostValue: Number((product.quantity * product.costPrice).toFixed(2)),
      totalRetailValue: Number((product.quantity * product.unitPrice).toFixed(2)),
      profitMargin: Number(((product.unitPrice - product.costPrice) / (product.unitPrice || 1) * 100).toFixed(1)),
      movements,
    };

    return res.json({ product: enriched });
  } catch (error: any) {
    console.error("Product detail error:", error);
    return res.status(500).json({ error: "Failed to fetch product details" });
  }
});

// POST /api/products
productsRouter.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const {
      sku,
      name,
      categoryId,
      supplierId,
      quantity = 0,
      reorderLevel = 10,
      unitPrice = 0,
      costPrice = 0,
      description = "",
    } = req.body;

    if (!sku || !name) {
      return res.status(400).json({ error: "SKU and Product Name are required" });
    }

    const db = await getDb();

    // Check unique SKU
    const existingSku = queryOne(db, "SELECT id FROM products WHERE LOWER(sku) = LOWER(?)", [sku.trim()]);
    if (existingSku) {
      return res.status(409).json({ error: `A product with SKU "${sku}" already exists` });
    }

    const id = `prod-${Date.now()}`;
    const now = new Date().toISOString();
    const initialQty = Math.max(0, parseInt(quantity, 10) || 0);
    const parsedReorder = Math.max(0, parseInt(reorderLevel, 10) || 0);
    const parsedUnitPrice = Math.max(0, parseFloat(unitPrice) || 0);
    const parsedCostPrice = Math.max(0, parseFloat(costPrice) || 0);

    db.run(
      `INSERT INTO products (id, sku, name, category_id, supplier_id, quantity, reorder_level, unit_price, cost_price, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        sku.trim().toUpperCase(),
        name.trim(),
        categoryId || null,
        supplierId || null,
        initialQty,
        parsedReorder,
        parsedUnitPrice,
        parsedCostPrice,
        description ? description.trim() : "",
        now,
        now,
      ]
    );

    // If initial quantity is provided, record an initial IN movement
    if (initialQty > 0) {
      const movId = `mov-${Date.now()}`;
      db.run(
        `INSERT INTO stock_movements (id, product_id, type, quantity, reason, reference_number, user_id, unit_cost, created_at)
         VALUES (?, ?, 'IN', ?, 'Initial Stock Intake', 'INITIAL-SETUP', ?, ?, ?)`,
        [movId, id, initialQty, req.user?.id || null, parsedCostPrice, now]
      );
    }

    saveDbToDisk();

    return res.status(201).json({
      message: "Product created successfully",
      productId: id,
    });
  } catch (error: any) {
    console.error("Create product error:", error);
    return res.status(500).json({ error: "Failed to create product" });
  }
});

// PUT /api/products/:id
productsRouter.put("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const {
      sku,
      name,
      categoryId,
      supplierId,
      quantity,
      reorderLevel,
      unitPrice,
      costPrice,
      description,
    } = req.body;

    if (!name || !sku) {
      return res.status(400).json({ error: "SKU and Product Name are required" });
    }

    const db = await getDb();
    const current = queryOne(db, "SELECT * FROM products WHERE id = ?", [id]);
    if (!current) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Check SKU collision with another product
    const existingSku = queryOne(db, "SELECT id FROM products WHERE LOWER(sku) = LOWER(?) AND id != ?", [
      sku.trim(),
      id,
    ]);
    if (existingSku) {
      return res.status(409).json({ error: `SKU "${sku}" is already in use by another product` });
    }

    const now = new Date().toISOString();
    const parsedReorder = Math.max(0, parseInt(reorderLevel, 10) || 0);
    const parsedUnitPrice = Math.max(0, parseFloat(unitPrice) || 0);
    const parsedCostPrice = Math.max(0, parseFloat(costPrice) || 0);
    
    // Check if quantity changed manually via edit form
    const newQty = quantity !== undefined ? Math.max(0, parseInt(quantity, 10) || 0) : current.quantity;
    const qtyDiff = newQty - current.quantity;

    db.run(
      `UPDATE products 
       SET sku = ?, name = ?, category_id = ?, supplier_id = ?, quantity = ?, reorder_level = ?, unit_price = ?, cost_price = ?, description = ?, updated_at = ?
       WHERE id = ?`,
      [
        sku.trim().toUpperCase(),
        name.trim(),
        categoryId || null,
        supplierId || null,
        newQty,
        parsedReorder,
        parsedUnitPrice,
        parsedCostPrice,
        description ? description.trim() : "",
        now,
        id,
      ]
    );

    // If quantity changed, log an audit adjustment movement
    if (qtyDiff !== 0) {
      const movId = `mov-${Date.now()}`;
      const type = qtyDiff > 0 ? "IN" : "OUT";
      const absQty = Math.abs(qtyDiff);
      db.run(
        `INSERT INTO stock_movements (id, product_id, type, quantity, reason, reference_number, user_id, unit_cost, created_at)
         VALUES (?, ?, ?, ?, 'Manual Inventory Count Adjustment', 'MANUAL-ADJ', ?, ?, ?)`,
        [movId, id, type, absQty, req.user?.id || null, parsedCostPrice, now]
      );
    }

    saveDbToDisk();

    return res.json({ message: "Product updated successfully" });
  } catch (error: any) {
    console.error("Update product error:", error);
    return res.status(500).json({ error: "Failed to update product" });
  }
});

// DELETE /api/products/:id
productsRouter.delete("/:id", authMiddleware, async (_req: AuthRequest, res: Response) => {
  try {
    const { id } = _req.params;
    const db = await getDb();

    const current = queryOne(db, "SELECT id, name FROM products WHERE id = ?", [id]);
    if (!current) {
      return res.status(404).json({ error: "Product not found" });
    }

    db.run("DELETE FROM stock_movements WHERE product_id = ?", [id]);
    db.run("DELETE FROM products WHERE id = ?", [id]);
    saveDbToDisk();

    return res.json({ message: `Product "${current.name}" and associated movements deleted` });
  } catch (error: any) {
    console.error("Delete product error:", error);
    return res.status(500).json({ error: "Failed to delete product" });
  }
});
