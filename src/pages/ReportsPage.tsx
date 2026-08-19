import React, { useState, useEffect } from "react";
import {
  FileBarChart,
  AlertTriangle,
  ArrowLeftRight,
  DollarSign,
  Download,
  Printer,
  RefreshCw,
  TrendingUp,
  Package,
  Layers,
  ArrowDownRight,
} from "lucide-react";
import { LowStockReportItem, ValuationReportItem, StockMovement, Category } from "../types";
import { api } from "../lib/api";
import { formatCurrency, formatDate, downloadCSV } from "../lib/utils";
import { StockStatusBadge, MovementTypeBadge } from "../components/common/Badge";
import { StockMovementModal } from "../components/movements/StockMovementModal";
import { useToast } from "../components/common/Toast";

type ReportTab = "low-stock" | "movements" | "valuation";

interface ReportsPageProps {
  onNavigate: (route: any, productId?: string) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ onNavigate }) => {
  const { success, error: toastError } = useToast();
  const [activeTab, setActiveTab] = useState<ReportTab>("low-stock");
  const [isLoading, setIsLoading] = useState(false);

  // 1. Low Stock Report State
  const [lowStockData, setLowStockData] = useState<{
    items: LowStockReportItem[];
    summary: { totalLowStockProducts: number; outOfStockCount: number; totalEstimatedReorderCost: number };
  }>({
    items: [],
    summary: { totalLowStockProducts: 0, outOfStockCount: 0, totalEstimatedReorderCost: 0 },
  });

  // 2. Valuation Report State
  const [valuationData, setValuationData] = useState<{
    items: ValuationReportItem[];
    summary: {
      totalProductsCount: number;
      totalUnitsInStock: number;
      totalCostValue: number;
      totalRetailValue: number;
      totalPotentialProfit: number;
      overallMarginPercent: number;
    };
  }>({
    items: [],
    summary: {
      totalProductsCount: 0,
      totalUnitsInStock: 0,
      totalCostValue: 0,
      totalRetailValue: 0,
      totalPotentialProfit: 0,
      overallMarginPercent: 0,
    },
  });
  const [valuationCategoryFilter, setValuationCategoryFilter] = useState("all");
  const [categories, setCategories] = useState<Category[]>([]);

  // 3. Movements Report State
  const [movementsData, setMovementsData] = useState<{
    movements: StockMovement[];
    summary: {
      totalMovements: number;
      inMovementsCount: number;
      outMovementsCount: number;
      totalInUnits: number;
      totalOutUnits: number;
      netUnitChange: number;
    };
  }>({
    movements: [],
    summary: {
      totalMovements: 0,
      inMovementsCount: 0,
      outMovementsCount: 0,
      totalInUnits: 0,
      totalOutUnits: 0,
      netUnitChange: 0,
    },
  });
  const [movStartDate, setMovStartDate] = useState("");
  const [movEndDate, setMovEndDate] = useState("");
  const [movTypeFilter, setMovTypeFilter] = useState("all");

  // Modal
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [restockProductId, setRestockProductId] = useState<string | undefined>();

  // Fetch Low Stock
  const fetchLowStockReport = async () => {
    try {
      setIsLoading(true);
      const res = await api.getLowStockReport();
      setLowStockData(res);
    } catch (err: any) {
      toastError(err.message || "Failed to load low stock report");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Valuation
  const fetchValuationReport = async () => {
    try {
      setIsLoading(true);
      const [valRes, catRes] = await Promise.all([
        api.getValuationReport(valuationCategoryFilter !== "all" ? valuationCategoryFilter : undefined),
        api.getCategories(),
      ]);
      setValuationData(valRes);
      setCategories(catRes.categories);
    } catch (err: any) {
      toastError(err.message || "Failed to load valuation report");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Movements Report
  const fetchMovementsReport = async () => {
    try {
      setIsLoading(true);
      const res = await api.getMovementsReport({
        startDate: movStartDate || undefined,
        endDate: movEndDate || undefined,
        type: movTypeFilter !== "all" ? movTypeFilter : undefined,
      });
      setMovementsData(res);
    } catch (err: any) {
      toastError(err.message || "Failed to load movements report");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "low-stock") fetchLowStockReport();
    if (activeTab === "valuation") fetchValuationReport();
    if (activeTab === "movements") fetchMovementsReport();
  }, [activeTab, valuationCategoryFilter, movStartDate, movEndDate, movTypeFilter]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (activeTab === "low-stock") {
      const rows = lowStockData.items.map((i) => ({
        SKU: i.sku,
        ProductName: i.name,
        Category: i.categoryName,
        Supplier: i.supplierName,
        CurrentStock: i.quantity,
        ReorderThreshold: i.reorderLevel,
        DeficitUnits: i.deficit,
        SuggestedReorderQty: i.suggestedReorder,
        UnitCost: i.costPrice,
        EstimatedProcurementCost: i.estimatedReorderCost,
      }));
      downloadCSV(`low-stock-reorder-report-${new Date().toISOString().split("T")[0]}`, rows);
    } else if (activeTab === "valuation") {
      const rows = valuationData.items.map((i) => ({
        SKU: i.sku,
        ProductName: i.name,
        Category: i.categoryName,
        UnitsOnShelf: i.quantity,
        CostPrice: i.costPrice,
        SellingPrice: i.unitPrice,
        TotalCostValuation: i.totalCostValue,
        TotalRetailValuation: i.totalRetailValue,
        GrossMarginDollars: i.marginAmount,
        GrossMarginPercent: `${i.marginPercent}%`,
      }));
      downloadCSV(`inventory-valuation-report-${new Date().toISOString().split("T")[0]}`, rows);
    } else if (activeTab === "movements") {
      const rows = movementsData.movements.map((m) => ({
        Date: m.createdAt,
        Type: m.type,
        SKU: m.productSku || "-",
        ProductName: m.productName || "-",
        Quantity: m.quantity,
        Reason: m.reason,
        ReferenceNumber: m.referenceNumber || "-",
        LoggedBy: m.userName || "Staff",
      }));
      downloadCSV(`stock-flow-audit-report-${new Date().toISOString().split("T")[0]}`, rows);
    }
    success("Report exported to CSV");
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reports & Business Intelligence</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Audit stock replenishment needs, flow trajectories, and portfolio valuations
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            Print Report
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab("low-stock")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "low-stock"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          1. Low-Stock & Reorder Report
          {lowStockData.summary.totalLowStockProducts > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
              {lowStockData.summary.totalLowStockProducts}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("valuation")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "valuation"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-500" />
          2. Inventory Valuation & Margins
        </button>

        <button
          onClick={() => setActiveTab("movements")}
          className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "movements"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ArrowLeftRight className="w-4 h-4 text-indigo-500" />
          3. Movement & Flow Audit
        </button>
      </div>

      {/* TAB 1: LOW STOCK REPORT */}
      {activeTab === "low-stock" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Low Stock SKUs</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{lowStockData.summary.totalLowStockProducts}</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600">Completely Out of Stock</span>
              <p className="text-2xl font-bold text-rose-600 mt-1">{lowStockData.summary.outOfStockCount} Items</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Est. Reorder Budget</span>
              <p className="text-2xl font-bold text-indigo-600 mt-1">
                {formatCurrency(lowStockData.summary.totalEstimatedReorderCost)}
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Product & SKU</th>
                    <th className="py-3.5 px-4">Supplier</th>
                    <th className="py-3.5 px-4 text-center">Current / Min</th>
                    <th className="py-3.5 px-4 text-right">Deficit</th>
                    <th className="py-3.5 px-4 text-right">Suggested Reorder</th>
                    <th className="py-3.5 px-4 text-right">Unit Cost</th>
                    <th className="py-3.5 px-4 text-right">Estimated Total</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        Generating reorder recommendations...
                      </td>
                    </tr>
                  ) : lowStockData.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <Package className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700">Healthy Stock Levels!</p>
                        <p className="text-xs text-slate-400 mt-0.5">No products require immediate reordering.</p>
                      </td>
                    </tr>
                  ) : (
                    lowStockData.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => onNavigate("products", item.id)}
                            className="font-bold text-slate-900 hover:text-indigo-600 text-left block text-xs truncate max-w-xs"
                          >
                            {item.name}
                          </button>
                          <span className="text-[11px] font-mono text-slate-400">{item.sku}</span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">{item.supplierName}</td>
                        <td className="py-3.5 px-4 text-center">
                          <StockStatusBadge quantity={item.quantity} reorderLevel={item.reorderLevel} />
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-rose-600">
                          {item.deficit > 0 ? `-${item.deficit}` : "0"}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-indigo-600">
                          +{item.suggestedReorder} units
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-semibold text-slate-700">
                          {formatCurrency(item.costPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-slate-900">
                          {formatCurrency(item.estimatedReorderCost)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setRestockProductId(item.id);
                              setIsRestockModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <ArrowDownRight className="w-3.5 h-3.5" /> Reorder
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VALUATION & MARGINS REPORT */}
      {activeTab === "valuation" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Units in Stock</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{valuationData.summary.totalUnitsInStock}</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Cost Valuation</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(valuationData.summary.totalCostValue)}
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Total Retail Potential
              </span>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {formatCurrency(valuationData.summary.totalRetailValue)}
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Gross Margin Potential</span>
              <p className="text-2xl font-bold text-indigo-600 mt-1">
                {formatCurrency(valuationData.summary.totalPotentialProfit)}{" "}
                <span className="text-xs text-slate-500 font-normal">
                  ({valuationData.summary.overallMarginPercent}%)
                </span>
              </p>
            </div>
          </div>

          {/* Filter dropdown */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span>Filter Category:</span>
              <select
                value={valuationCategoryFilter}
                onChange={(e) => setValuationCategoryFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs text-slate-500">
              Showing {valuationData.items.length} product valuations
            </span>
          </div>

          {/* Valuation Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Product & SKU</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-right">Units on Hand</th>
                    <th className="py-3.5 px-4 text-right">Unit Cost</th>
                    <th className="py-3.5 px-4 text-right">Selling Price</th>
                    <th className="py-3.5 px-4 text-right">Total Cost Value</th>
                    <th className="py-3.5 px-4 text-right">Total Retail Value</th>
                    <th className="py-3.5 px-4 text-right">Margin (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        Calculating portfolio valuation...
                      </td>
                    </tr>
                  ) : valuationData.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No product data available.
                      </td>
                    </tr>
                  ) : (
                    valuationData.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => onNavigate("products", item.id)}
                            className="font-bold text-slate-900 hover:text-indigo-600 text-left block text-xs truncate max-w-xs"
                          >
                            {item.name}
                          </button>
                          <span className="text-[11px] font-mono text-slate-400">{item.sku}</span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">{item.categoryName}</td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-slate-900">{item.quantity}</td>
                        <td className="py-3.5 px-4 text-right text-xs text-slate-600">
                          {formatCurrency(item.costPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-semibold text-slate-800">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-slate-900">
                          {formatCurrency(item.totalCostValue)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-emerald-600">
                          {formatCurrency(item.totalRetailValue)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-indigo-600">
                          {item.marginPercent}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MOVEMENTS FLOW REPORT */}
      {activeTab === "movements" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Filter Bar */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">From:</span>
              <input
                type="date"
                value={movStartDate}
                onChange={(e) => setMovStartDate(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">To:</span>
              <input
                type="date"
                value={movEndDate}
                onChange={(e) => setMovEndDate(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs font-semibold text-slate-600">Direction:</span>
              <select
                value={movTypeFilter}
                onChange={(e) => setMovTypeFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
              >
                <option value="all">All Movements</option>
                <option value="IN">Inflow (IN) Only</option>
                <option value="OUT">Outflow (OUT) Only</option>
              </select>
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Transactions</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{movementsData.summary.totalMovements}</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Total Stock IN</span>
              <p className="text-2xl font-bold text-emerald-600 mt-1">+{movementsData.summary.totalInUnits} units</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600">Total Stock OUT</span>
              <p className="text-2xl font-bold text-rose-600 mt-1">-{movementsData.summary.totalOutUnits} units</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Net Inventory Delta</span>
              <p
                className={`text-2xl font-bold mt-1 ${
                  movementsData.summary.netUnitChange >= 0 ? "text-indigo-600" : "text-amber-600"
                }`}
              >
                {movementsData.summary.netUnitChange >= 0
                  ? `+${movementsData.summary.netUnitChange}`
                  : movementsData.summary.netUnitChange}{" "}
                units
              </p>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Direction</th>
                    <th className="py-3.5 px-4">Product / SKU</th>
                    <th className="py-3.5 px-4 text-right">Units</th>
                    <th className="py-3.5 px-4">Reason / Activity</th>
                    <th className="py-3.5 px-4">Reference</th>
                    <th className="py-3.5 px-4">Logged By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        Generating movements audit...
                      </td>
                    </tr>
                  ) : movementsData.movements.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">
                        No transactions recorded matching the timeframe.
                      </td>
                    </tr>
                  ) : (
                    movementsData.movements.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">{formatDate(m.createdAt)}</td>
                        <td className="py-3.5 px-4">
                          <MovementTypeBadge type={m.type} />
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => onNavigate("products", m.productId)}
                            className="font-bold text-slate-900 hover:text-indigo-600 text-left block text-xs truncate max-w-xs"
                          >
                            {m.productName}
                          </button>
                          <span className="text-[11px] font-mono text-slate-400">{m.productSku}</span>
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-bold text-xs ${
                            m.type === "IN" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {m.type === "IN" ? `+${m.quantity}` : `-${m.quantity}`}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-800">{m.reason}</td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-500">{m.referenceNumber || "-"}</td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">{m.userName || "Staff"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      <StockMovementModal
        isOpen={isRestockModalOpen}
        initialProductId={restockProductId}
        initialType="IN"
        onClose={() => {
          setIsRestockModalOpen(false);
          setRestockProductId(undefined);
        }}
        onSuccess={() => {
          fetchLowStockReport();
        }}
      />
    </div>
  );
};
