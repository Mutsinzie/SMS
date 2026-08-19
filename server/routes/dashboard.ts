import { Router } from "express";
import { getDb, queryAll, queryOne } from "../db";

export const dashboardRouter = Router();

// GET /api/dashboard
dashboardRouter.get("/", async (_req, res) => {
  try {
    const db = await getDb();

    // 1. Overall product stats
    const productStatsSql = `
      SELECT 
        COUNT(*) as totalProducts,
        SUM(CASE WHEN quantity <= reorder_level AND quantity > 0 THEN 1 ELSE 0 END) as lowStockCount,
        SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END) as outOfStockCount,
        COALESCE(SUM(quantity * cost_price), 0) as totalCostValue,
        COALESCE(SUM(quantity * unit_price), 0) as totalRetailValue,
        COALESCE(SUM(quantity), 0) as totalUnits
      FROM products
    `;
    const prodStats = queryOne(db, productStatsSql) || {
      totalProducts: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      totalCostValue: 0,
      totalRetailValue: 0,
      totalUnits: 0,
    };

    // 2. Movements summary this month (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const movementStatsSql = `
      SELECT 
        COUNT(*) as totalCount,
        SUM(CASE WHEN type = 'IN' THEN 1 ELSE 0 END) as inCount,
        SUM(CASE WHEN type = 'OUT' THEN 1 ELSE 0 END) as outCount,
        SUM(CASE WHEN type = 'IN' THEN quantity ELSE 0 END) as inUnits,
        SUM(CASE WHEN type = 'OUT' THEN quantity ELSE 0 END) as outUnits
      FROM stock_movements
      WHERE created_at >= ?
    `;
    const movStats = queryOne(db, movementStatsSql, [thirtyDaysAgo]) || {
      totalCount: 0,
      inCount: 0,
      outCount: 0,
      inUnits: 0,
      outUnits: 0,
    };

    // 3. Category Valuation breakdown
    const categoryStatsSql = `
      SELECT 
        c.id as categoryId,
        c.name as categoryName,
        COUNT(p.id) as productCount,
        COALESCE(SUM(p.quantity), 0) as totalUnits,
        COALESCE(SUM(p.quantity * p.cost_price), 0) as totalCostValue,
        COALESCE(SUM(p.quantity * p.unit_price), 0) as totalRetailValue
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY totalCostValue DESC
    `;
    const categoriesValuation = queryAll(db, categoryStatsSql).map((c) => ({
      ...c,
      totalCostValue: Number(c.totalCostValue.toFixed(2)),
      totalRetailValue: Number(c.totalRetailValue.toFixed(2)),
    }));

    // 4. Critical Low Stock items (top 6 urgent)
    const criticalStockSql = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        c.name as categoryName,
        s.name as supplierName,
        p.quantity,
        p.reorder_level as reorderLevel,
        p.cost_price as costPrice
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.quantity <= p.reorder_level
      ORDER BY (p.quantity - p.reorder_level) ASC, p.quantity ASC
      LIMIT 8
    `;
    const criticalStock = queryAll(db, criticalStockSql).map((p) => ({
      ...p,
      isOutOfStock: p.quantity <= 0,
      deficit: Math.max(0, p.reorderLevel - p.quantity),
      suggestedReorder: Math.max(10, p.reorderLevel * 2 - p.quantity),
    }));

    // 5. Recent Movements (last 8)
    const recentMovementsSql = `
      SELECT 
        m.id,
        m.product_id as productId,
        p.name as productName,
        p.sku as productSku,
        m.type,
        m.quantity,
        m.reason,
        m.reference_number as referenceNumber,
        m.created_at as createdAt,
        u.name as userName
      FROM stock_movements m
      JOIN products p ON m.product_id = p.id
      LEFT JOIN users u ON m.user_id = u.id
      ORDER BY m.created_at DESC
      LIMIT 8
    `;
    const recentMovements = queryAll(db, recentMovementsSql);

    const totalCostValue = Number(prodStats.totalCostValue.toFixed(2));
    const totalRetailValue = Number(prodStats.totalRetailValue.toFixed(2));
    const potentialProfit = Number((totalRetailValue - totalCostValue).toFixed(2));

    return res.json({
      metrics: {
        totalProducts: prodStats.totalProducts,
        lowStockCount: prodStats.lowStockCount,
        outOfStockCount: prodStats.outOfStockCount,
        totalInventoryCostValue: totalCostValue,
        totalInventoryRetailValue: totalRetailValue,
        potentialProfit,
        totalUnits: prodStats.totalUnits,
        totalMovementsThisMonth: movStats.totalCount,
        movementsInCount: movStats.inCount,
        movementsOutCount: movStats.outCount,
        movementsInUnits: movStats.inUnits || 0,
        movementsOutUnits: movStats.outUnits || 0,
      },
      categoriesValuation,
      criticalStock,
      recentMovements,
    });
  } catch (error: any) {
    console.error("Dashboard error:", error);
    return res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});
