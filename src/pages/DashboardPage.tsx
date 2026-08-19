import React, { useState, useEffect } from "react";
import {
  Package,
  AlertTriangle,
  XCircle,
  DollarSign,
  TrendingUp,
  ArrowDownRight,
  ArrowUpRight,
  PlusCircle,
  ArrowRight,
  RefreshCw,
  FolderTree,
  FileText,
} from "lucide-react";
import { DashboardMetrics, CategoryValuation, Product, StockMovement } from "../types";
import { api } from "../lib/api";
import { formatCurrency, formatDate } from "../lib/utils";
import { StockStatusBadge, MovementTypeBadge } from "../components/common/Badge";
import { StockMovementModal } from "../components/movements/StockMovementModal";
import { ProductModal } from "../components/products/ProductModal";

interface DashboardPageProps {
  onNavigate: (route: any, productId?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [categoriesValuation, setCategoriesValuation] = useState<CategoryValuation[]>([]);
  const [criticalStock, setCriticalStock] = useState<Product[]>([]);
  const [recentMovements, setRecentMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [selectedMovementProductId, setSelectedMovementProductId] = useState<string | undefined>();
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const data = await api.getDashboard();
      setMetrics(data.metrics);
      setCategoriesValuation(data.categoriesValuation);
      setCriticalStock(data.criticalStock);
      setRecentMovements(data.recentMovements);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const handleUpdate = () => fetchDashboardData();
    window.addEventListener("inventory_updated", handleUpdate);
    return () => window.removeEventListener("inventory_updated", handleUpdate);
  }, []);

  const openRestockModal = (productId: string) => {
    setSelectedMovementProductId(productId);
    setIsMovementModalOpen(true);
  };

  if (isLoading && !metrics) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading inventory metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Page Header with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Inventory Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time stock monitoring, reorder alerts, and valuation metrics
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsProductModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Package className="w-4 h-4 text-slate-500" />
            + New Product
          </button>
          <button
            onClick={() => {
              setSelectedMovementProductId(undefined);
              setIsMovementModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Record Movement
          </button>
        </div>
      </div>

      {/* Primary KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Products */}
        <div
          onClick={() => onNavigate("products")}
          className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-indigo-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Products</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 transition-colors">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-slate-900">{metrics?.totalProducts || 0}</p>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <span>{metrics?.totalUnits || 0} total units in stock</span>
            </p>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div
          onClick={() => onNavigate("reports")}
          className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Low Stock Alerts</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-100 transition-colors">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-amber-600">{metrics?.lowStockCount || 0}</p>
            <p className="text-xs text-amber-700/80 mt-1 font-medium">Below safe reorder levels</p>
          </div>
        </div>

        {/* Out of Stock */}
        <div
          onClick={() => onNavigate("products")}
          className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-rose-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Out of Stock</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600 group-hover:bg-rose-100 transition-colors">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-rose-600">{metrics?.outOfStockCount || 0}</p>
            <p className="text-xs text-rose-700/80 mt-1 font-medium">Zero available inventory</p>
          </div>
        </div>

        {/* Total Valuation */}
        <div
          onClick={() => onNavigate("reports")}
          className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Cost Valuation</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(metrics?.totalInventoryCostValue || 0)}
            </p>
            <p className="text-xs text-emerald-700 mt-1 font-medium flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              Retail: {formatCurrency(metrics?.totalInventoryRetailValue || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Critical Stock + Movements Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Low Stock / Reorder Alert Board (2 cols on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Stock Reorder Alerts</h2>
                  <p className="text-xs text-slate-500">Items at or below safe threshold levels</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate("reports")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                Full Reorder Report <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 overflow-x-auto">
              {criticalStock.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium">All products are healthy!</p>
                  <p className="text-xs text-slate-400">No items are currently below reorder levels.</p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Product / SKU</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-center">Stock / Threshold</th>
                      <th className="py-3 px-4 text-right">Quick Restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {criticalStock.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => onNavigate("products", p.id)}
                            className="font-bold text-slate-900 hover:text-indigo-600 text-left truncate block max-w-xs"
                          >
                            {p.name}
                          </button>
                          <span className="text-xs text-slate-400 font-mono">{p.sku}</span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">{p.categoryName || "-"}</td>
                        <td className="py-3.5 px-4 text-center">
                          <StockStatusBadge quantity={p.quantity} reorderLevel={p.reorderLevel} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => openRestockModal(p.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            + Restock
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Category Inventory Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Inventory Distribution by Category</h2>
              </div>
              <button
                onClick={() => onNavigate("categories")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Manage Categories →
              </button>
            </div>

            <div className="space-y-3.5">
              {categoriesValuation.map((cat) => {
                const totalVal = metrics?.totalInventoryCostValue || 1;
                const percentage = Math.min(100, Math.round((cat.totalCostValue / (totalVal || 1)) * 100));
                return (
                  <div key={cat.categoryId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-800">{cat.categoryName}</span>
                      <span className="text-slate-600">
                        {formatCurrency(cat.totalCostValue)} ({cat.totalUnits} units • {cat.productCount} SKUs)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Recent Movements Ledger Feed */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ArrowDownRight className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Recent Movements</h2>
              </div>
              <button
                onClick={() => onNavigate("movements")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                View Ledger →
              </button>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto max-h-[520px]">
              {recentMovements.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No recent stock movements recorded.</p>
              ) : (
                recentMovements.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl flex items-start gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div
                      className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                        m.type === "IN" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {m.type === "IN" ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{m.productName}</p>
                        <span
                          className={`text-xs font-extrabold shrink-0 ${
                            m.type === "IN" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {m.type === "IN" ? `+${m.quantity}` : `-${m.quantity}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{m.reason}</p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                        <span>{formatDate(m.createdAt)}</span>
                        <span>{m.userName || "Staff"}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => {
                setSelectedMovementProductId(undefined);
                setIsMovementModalOpen(true);
              }}
              className="mt-4 w-full py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              + Log New Stock Movement
            </button>
          </div>
        </div>
      </div>

      {/* Stock Movement Modal */}
      <StockMovementModal
        isOpen={isMovementModalOpen}
        initialProductId={selectedMovementProductId}
        onClose={() => {
          setIsMovementModalOpen(false);
          setSelectedMovementProductId(undefined);
        }}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />

      {/* Product Modal */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
};
