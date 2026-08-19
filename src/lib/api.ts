import {
  Product,
  Category,
  Supplier,
  StockMovement,
  DashboardMetrics,
  CategoryValuation,
  LowStockReportItem,
  ValuationReportItem,
  User,
} from "../types";

const TOKEN_KEY = "inventory_auth_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage = data.error || `HTTP error ${response.status}: ${response.statusText}`;
    throw new Error(errorMessage);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string, role = "staff") =>
    request<{ token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role }),
    }),

  getMe: () => request<{ user: User }>("/api/auth/me"),

  getDemoUsers: () => request<{ users: User[] }>("/api/auth/demo-users"),

  // Dashboard
  getDashboard: () =>
    request<{
      metrics: DashboardMetrics;
      categoriesValuation: CategoryValuation[];
      criticalStock: Product[];
      recentMovements: StockMovement[];
    }>("/api/dashboard"),

  // Products
  getProducts: (params: {
    search?: string;
    categoryId?: string;
    supplierId?: string;
    stockStatus?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  } = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.categoryId) query.set("categoryId", params.categoryId);
    if (params.supplierId) query.set("supplierId", params.supplierId);
    if (params.stockStatus) query.set("stockStatus", params.stockStatus);
    if (params.sortBy) query.set("sortBy", params.sortBy);
    if (params.sortOrder) query.set("sortOrder", params.sortOrder);
    return request<{ products: Product[] }>(`/api/products?${query.toString()}`);
  },

  getProduct: (id: string) =>
    request<{ product: Product & { movements: StockMovement[]; profitMargin: number } }>(`/api/products/${id}`),

  createProduct: (productData: Partial<Product>) =>
    request<{ message: string; productId: string }>("/api/products", {
      method: "POST",
      body: JSON.stringify(productData),
    }),

  updateProduct: (id: string, productData: Partial<Product>) =>
    request<{ message: string }>(`/api/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(productData),
    }),

  deleteProduct: (id: string) =>
    request<{ message: string }>(`/api/products/${id}`, {
      method: "DELETE",
    }),

  getLowStockAlerts: () =>
    request<{ lowStockProducts: (Product & { deficit: number })[] }>("/api/products/alerts/low-stock"),

  // Movements
  getMovements: (params: {
    productId?: string;
    type?: "IN" | "OUT";
    search?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  } = {}) => {
    const query = new URLSearchParams();
    if (params.productId) query.set("productId", params.productId);
    if (params.type) query.set("type", params.type);
    if (params.search) query.set("search", params.search);
    if (params.startDate) query.set("startDate", params.startDate);
    if (params.endDate) query.set("endDate", params.endDate);
    if (params.limit) query.set("limit", String(params.limit));
    if (params.offset) query.set("offset", String(params.offset));
    return request<{ movements: StockMovement[]; total: number }>(`/api/movements?${query.toString()}`);
  },

  getMovementReasons: () =>
    request<{ IN: string[]; OUT: string[] }>("/api/movements/reasons"),

  createMovement: (movementData: {
    productId: string;
    type: "IN" | "OUT";
    quantity: number;
    reason: string;
    referenceNumber?: string;
    unitCost?: number;
  }) =>
    request<{
      message: string;
      movementId: string;
      newQuantity: number;
      previousQuantity: number;
    }>("/api/movements", {
      method: "POST",
      body: JSON.stringify(movementData),
    }),

  // Suppliers
  getSuppliers: () => request<{ suppliers: Supplier[] }>("/api/suppliers"),

  getSupplier: (id: string) =>
    request<{ supplier: Supplier & { products: Product[] } }>(`/api/suppliers/${id}`),

  createSupplier: (data: Partial<Supplier>) =>
    request<{ message: string; supplierId: string }>("/api/suppliers", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateSupplier: (id: string, data: Partial<Supplier>) =>
    request<{ message: string }>(`/api/suppliers/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteSupplier: (id: string) =>
    request<{ message: string }>(`/api/suppliers/${id}`, {
      method: "DELETE",
    }),

  // Categories
  getCategories: () => request<{ categories: Category[] }>("/api/categories"),

  createCategory: (data: Partial<Category>) =>
    request<{ message: string; categoryId: string }>("/api/categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateCategory: (id: string, data: Partial<Category>) =>
    request<{ message: string }>(`/api/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteCategory: (id: string) =>
    request<{ message: string }>(`/api/categories/${id}`, {
      method: "DELETE",
    }),

  // Reports
  getLowStockReport: () =>
    request<{
      items: LowStockReportItem[];
      summary: {
        totalLowStockProducts: number;
        outOfStockCount: number;
        totalEstimatedReorderCost: number;
      };
    }>("/api/reports/low-stock"),

  getValuationReport: (categoryId?: string) => {
    const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : "";
    return request<{
      items: ValuationReportItem[];
      summary: {
        totalProductsCount: number;
        totalUnitsInStock: number;
        totalCostValue: number;
        totalRetailValue: number;
        totalPotentialProfit: number;
        overallMarginPercent: number;
      };
    }>(`/api/reports/valuation${query}`);
  },

  getMovementsReport: (params: { startDate?: string; endDate?: string; type?: string; productId?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.startDate) query.set("startDate", params.startDate);
    if (params.endDate) query.set("endDate", params.endDate);
    if (params.type) query.set("type", params.type);
    if (params.productId) query.set("productId", params.productId);
    return request<{
      movements: StockMovement[];
      summary: {
        totalMovements: number;
        inMovementsCount: number;
        outMovementsCount: number;
        totalInUnits: number;
        totalOutUnits: number;
        netUnitChange: number;
      };
    }>(`/api/reports/movements?${query.toString()}`);
  },

  // Seed Reset
  resetSeedData: () =>
    request<{ message: string }>("/api/seed/reset", {
      method: "POST",
    }),
};
