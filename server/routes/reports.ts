import { Router } from "express";
import { getDb, queryAll, queryOne } from "../db";

export const reportsRouter = Router();

// GET /api/reports/low-stock
reportsRouter.get("/low-stock", async (_req, res) => {
  try {
    const db = await getDb();
    const sql = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        c.name as categoryName,
        s.name as supplierName,
        p.quantity,
        p.reorder_level as reorderLevel,
        p.cost_price as costPrice,
        p.unit_price as unitPrice
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.quantity <= p.reorder_level
      ORDER BY (p.quantity - p.reorder_level) ASC, p.quantity ASC
    `;

    const rawItems = queryAll(db, sql);
    let totalEstimatedCost = 0;
    let totalItemsNeedingReorder = 0;

    const items = rawItems.map((p) => {
      const deficit = Math.max(0, p.reorderLevel - p.quantity);
      // Suggested reorder: bring stock to 2x reorder level or at least deficit + 10
      const suggestedReorder = Math.max(10, p.reorderLevel * 2 - p.quantity);
      const estimatedReorderCost = Number((suggestedReorder * p.costPrice).toFixed(2));
      totalEstimatedCost += estimatedReorderCost;
      totalItemsNeedingReorder++;

      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName || "Uncategorized",
        supplierName: p.supplierName || "No Supplier",
        quantity: p.quantity,
        reorderLevel: p.reorderLevel,
        deficit,
        suggestedReorder,
        costPrice: p.costPrice,
        unitPrice: p.unitPrice,
        estimatedReorderCost,
      };
    });

    return res.json({
      items,
      summary: {
        totalLowStockProducts: totalItemsNeedingReorder,
        outOfStockCount: items.filter((i) => i.quantity <= 0).length,
        totalEstimatedReorderCost: Number(totalEstimatedCost.toFixed(2)),
      },
    });
  } catch (error: any) {
    console.error("Low stock report error:", error);
    return res.status(500).json({ error: "Failed to generate low stock report" });
  }
});

// GET /api/reports/valuation
reportsRouter.get("/valuation", async (req, res) => {
  try {
    const { categoryId } = req.query;
    const db = await getDb();

    let sql = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        c.name as categoryName,
        p.quantity,
        p.cost_price as costPrice,
        p.unit_price as unitPrice
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (categoryId && typeof categoryId === "string" && categoryId !== "all") {
      sql += ` AND p.category_id = ?`;
      params.push(categoryId);
    }

    sql += ` ORDER BY (p.quantity * p.cost_price) DESC`;

    const rawItems = queryAll(db, sql, params);

    let totalUnits = 0;
    let totalCostVal = 0;
    let totalRetailVal = 0;

    const items = rawItems.map((p) => {
      const totalCostValue = Number((p.quantity * p.costPrice).toFixed(2));
      const totalRetailValue = Number((p.quantity * p.unitPrice).toFixed(2));
      const marginAmount = Number((totalRetailValue - totalCostValue).toFixed(2));
      const marginPercent =
        p.unitPrice > 0 ? Number((((p.unitPrice - p.costPrice) / p.unitPrice) * 100).toFixed(1)) : 0;

      totalUnits += p.quantity;
      totalCostVal += totalCostValue;
      totalRetailVal += totalRetailValue;

      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName || "Uncategorized",
        quantity: p.quantity,
        costPrice: p.costPrice,
        unitPrice: p.unitPrice,
        totalCostValue,
        totalRetailValue,
        marginAmount,
        marginPercent,
      };
    });

    const totalPotentialProfit = Number((totalRetailVal - totalCostVal).toFixed(2));
    const overallMarginPercent =
      totalRetailVal > 0 ? Number(((totalPotentialProfit / totalRetailVal) * 100).toFixed(1)) : 0;

    return res.json({
      items,
      summary: {
        totalProductsCount: items.length,
        totalUnitsInStock: totalUnits,
        totalCostValue: Number(totalCostVal.toFixed(2)),
        totalRetailValue: Number(totalRetailVal.toFixed(2)),
        totalPotentialProfit,
        overallMarginPercent,
      },
    });
  } catch (error: any) {
    console.error("Valuation report error:", error);
    return res.status(500).json({ error: "Failed to generate valuation report" });
  }
});

// GET /api/reports/movements
reportsRouter.get("/movements", async (req, res) => {
  try {
    const { startDate, endDate, type, productId } = req.query;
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
        u.name as userName
      FROM stock_movements m
      JOIN products p ON m.product_id = p.id
      LEFT JOIN users u ON m.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (type && typeof type === "string" && (type === "IN" || type === "OUT")) {
      sql += ` AND m.type = ?`;
      params.push(type);
    }

    if (productId && typeof productId === "string" && productId !== "all") {
      sql += ` AND m.product_id = ?`;
      params.push(productId);
    }

    if (startDate && typeof startDate === "string") {
      sql += ` AND m.created_at >= ?`;
      params.push(startDate);
    }

    if (endDate && typeof endDate === "string") {
      const endTimestamp = endDate.includes("T") ? endDate : `${endDate}T23:59:59.999Z`;
      sql += ` AND m.created_at <= ?`;
      params.push(endTimestamp);
    }

    sql += ` ORDER BY m.created_at DESC`;

    const movements = queryAll(db, sql, params);

    let totalInUnits = 0;
    let totalOutUnits = 0;
    let inCount = 0;
    let outCount = 0;

    movements.forEach((m) => {
      if (m.type === "IN") {
        totalInUnits += m.quantity;
        inCount++;
      } else {
        totalOutUnits += m.quantity;
        outCount++;
      }
    });

    return res.json({
      movements,
      summary: {
        totalMovements: movements.length,
        inMovementsCount: inCount,
        outMovementsCount: outCount,
        totalInUnits,
        totalOutUnits,
        netUnitChange: totalInUnits - totalOutUnits,
      },
    });
  } catch (error: any) {
    console.error("Movements report error:", error);
    return res.status(500).json({ error: "Failed to generate movements report" });
  }
});
