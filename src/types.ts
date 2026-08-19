export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "staff";
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  productCount?: number;
  totalValue?: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact?: string;
  email?: string;
  phone?: string;
  address?: string;
  createdAt: string;
  productCount?: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId?: string;
  categoryName?: string;
  supplierId?: string;
  supplierName?: string;
  quantity: number;
  reorderLevel: number;
  unitPrice: number; // Selling price
  costPrice: number; // Purchase/Cost price
  description?: string;
  createdAt: string;
  updatedAt: string;
  // Computed fields
  isLowStock?: boolean;
  isOutOfStock?: boolean;
  totalCostValue?: number;
  totalRetailValue?: number;
}

export type MovementType = "IN" | "OUT";

export interface StockMovement {
  id: string;
  productId: string;
  productName?: string;
  productSku?: string;
  type: MovementType;
  quantity: number;
  reason: string;
  referenceNumber?: string;
  createdAt: string;
  userId?: string;
  userName?: string;
  unitCost?: number;
}

export interface DashboardMetrics {
  totalProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalInventoryCostValue: number;
  totalInventoryRetailValue: number;
  potentialProfit: number;
  totalMovementsThisMonth: number;
  movementsInCount: number;
  movementsOutCount: number;
}

export interface CategoryValuation {
  categoryId: string;
  categoryName: string;
  productCount: number;
  totalUnits: number;
  totalCostValue: number;
  totalRetailValue: number;
}

export interface LowStockReportItem {
  id: string;
  sku: string;
  name: string;
  categoryName?: string;
  supplierName?: string;
  quantity: number;
  reorderLevel: number;
  deficit: number;
  suggestedReorder: number;
  costPrice: number;
  estimatedReorderCost: number;
}

export interface ValuationReportItem {
  id: string;
  sku: string;
  name: string;
  categoryName?: string;
  quantity: number;
  costPrice: number;
  unitPrice: number;
  totalCostValue: number;
  totalRetailValue: number;
  marginAmount: number;
  marginPercent: number;
}
