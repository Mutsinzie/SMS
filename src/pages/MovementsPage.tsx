import React, { useState, useEffect } from "react";
import {
  ArrowLeftRight,
  PlusCircle,
  Search,
  Download,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Calendar,
  Layers,
} from "lucide-react";
import { StockMovement, Product } from "../types";
import { api } from "../lib/api";
import { formatDate, downloadCSV, formatCurrency } from "../lib/utils";
import { MovementTypeBadge } from "../components/common/Badge";
import { StockMovementModal } from "../components/movements/StockMovementModal";
import { useToast } from "../components/common/Toast";

interface MovementsPageProps {
  onNavigate: (route: any, productId?: string) => void;
}

export const MovementsPage: React.FC<MovementsPageProps> = ({ onNavigate }) => {
  const { success, error: toastError } = useToast();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "IN" | "OUT">("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchMovements = async () => {
    try {
      setIsLoading(true);
      const res = await api.getMovements({
        productId: selectedProductId !== "all" ? selectedProductId : undefined,
        type: typeFilter !== "all" ? typeFilter : undefined,
        search: search.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        limit: 150,
      });
      setMovements(res.movements);
    } catch (err: any) {
      toastError(err.message || "Failed to fetch movements");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProductsList = async () => {
    try {
      const res = await api.getProducts({ sortBy: "name", sortOrder: "asc" });
      setProducts(res.products);
    } catch (err) {
      console.error("Failed to load products list:", err);
    }
  };

  useEffect(() => {
    fetchProductsList();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMovements();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, selectedProductId, typeFilter, startDate, endDate]);

  // Aggregate stats from current filtered movements
  let totalInUnits = 0;
  let totalOutUnits = 0;
  movements.forEach((m) => {
    if (m.type === "IN") totalInUnits += m.quantity;
    else totalOutUnits += m.quantity;
  });

  const handleExportCSV = () => {
    const rows = movements.map((m) => ({
      ID: m.id,
      Date: m.createdAt,
      Type: m.type,
      SKU: m.productSku || "-",
      ProductName: m.productName || "-",
      Quantity: m.quantity,
      Reason: m.reason,
      ReferenceNumber: m.referenceNumber || "-",
      UnitCost: m.unitCost || 0,
      LoggedBy: m.userName || "Staff",
    }));
    downloadCSV(`stock-movements-${new Date().toISOString().split("T")[0]}`, rows);
    success("Movements log exported to CSV");
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Stock Movements Ledger</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Complete historical audit trail of inventory receipts, dispatches, and adjustments
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={movements.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Record Movement
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Filtered Transactions</span>
          <p className="text-xl font-bold text-slate-900 mt-1">{movements.length}</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Total Stock IN</span>
          <p className="text-xl font-bold text-emerald-600 mt-1">+{totalInUnits} units</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Total Stock OUT</span>
          <p className="text-xl font-bold text-rose-600 mt-1">-{totalOutUnits} units</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Net Stock Flow</span>
          <p
            className={`text-xl font-bold mt-1 ${
              totalInUnits - totalOutUnits >= 0 ? "text-indigo-600" : "text-amber-600"
            }`}
          >
            {totalInUnits - totalOutUnits >= 0 ? `+${totalInUnits - totalOutUnits}` : totalInUnits - totalOutUnits}{" "}
            units
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Box */}
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product, SKU, reason, ref #..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Product Filter */}
          <div>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="all">All Products ({products.length})</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="all">All Directions (IN & OUT)</option>
              <option value="IN">Stock IN Only (+)</option>
              <option value="OUT">Stock OUT Only (-)</option>
            </select>
          </div>

          {/* Date Range Shortcuts */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-1/2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none"
              title="From date"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-1/2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none"
              title="To date"
            />
          </div>
        </div>
      </div>

      {/* Movements Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Direction</th>
                <th className="py-3.5 px-4">Product Name & SKU</th>
                <th className="py-3.5 px-4 text-right">Quantity</th>
                <th className="py-3.5 px-4">Reason / Activity</th>
                <th className="py-3.5 px-4">Reference #</th>
                <th className="py-3.5 px-4">Logged By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading movement records...
                  </td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <ArrowLeftRight className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No stock movements found</p>
                    <p className="text-xs text-slate-400 mt-0.5">Try adjusting your filters or search keywords.</p>
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(m.createdAt)}
                    </td>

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
                      className={`py-3.5 px-4 text-right font-extrabold text-sm ${
                        m.type === "IN" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {m.type === "IN" ? `+${m.quantity}` : `-${m.quantity}`}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-800 font-medium">{m.reason}</td>

                    <td className="py-3.5 px-4 text-xs font-mono text-slate-500">
                      {m.referenceNumber ? (
                        <span className="px-2 py-0.5 bg-slate-100 rounded-md">{m.referenceNumber}</span>
                      ) : (
                        "-"
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600">{m.userName || "Staff"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Movement Modal */}
      <StockMovementModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          fetchMovements();
        }}
      />
    </div>
  );
};
