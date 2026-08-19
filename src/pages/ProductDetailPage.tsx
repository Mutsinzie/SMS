import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Package,
  ArrowDownRight,
  ArrowUpRight,
  Edit2,
  Trash2,
  Truck,
  Folder,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Clock,
  Phone,
  Mail,
} from "lucide-react";
import { Product, StockMovement } from "../types";
import { api } from "../lib/api";
import { formatCurrency, formatDate } from "../lib/utils";
import { StockStatusBadge, MovementTypeBadge } from "../components/common/Badge";
import { ProductModal } from "../components/products/ProductModal";
import { StockMovementModal } from "../components/movements/StockMovementModal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { useToast } from "../components/common/Toast";

interface ProductDetailPageProps {
  productId: string;
  onBack: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onBack,
}) => {
  const { success, error: toastError } = useToast();
  const [product, setProduct] = useState<(Product & { movements: StockMovement[]; profitMargin: number }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDetails = async () => {
    try {
      setIsLoading(true);
      const res = await api.getProduct(productId);
      setProduct(res.product);
    } catch (err: any) {
      toastError(err.message || "Failed to load product details");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      fetchDetails();
    }
  }, [productId]);

  const handleDelete = async () => {
    if (!product) return;
    try {
      setIsDeleting(true);
      await api.deleteProduct(product.id);
      success(`Product "${product.name}" deleted`);
      onBack();
    } catch (err: any) {
      toastError(err.message || "Failed to delete product");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenMovement = (type: "IN" | "OUT") => {
    setMovementType(type);
    setIsMovementModalOpen(true);
  };

  if (isLoading || !product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading product specifications & ledger...</p>
      </div>
    );
  }

  const profitAmount = product.unitPrice - product.costPrice;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Back Button and Actions Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products Catalog
        </button>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => handleOpenMovement("IN")}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <ArrowDownRight className="w-4 h-4" />
            Receive Stock (IN)
          </button>
          <button
            onClick={() => handleOpenMovement("OUT")}
            disabled={product.quantity <= 0}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowUpRight className="w-4 h-4" />
            Dispatch Stock (OUT)
          </button>
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl shadow-xs transition-colors cursor-pointer"
            title="Edit Product"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsDeleteDialogOpen(true)}
            className="p-2 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-xl shadow-xs transition-colors cursor-pointer"
            title="Delete Product"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Info Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-mono font-bold tracking-wider">
                {product.sku}
              </span>
              <StockStatusBadge quantity={product.quantity} reorderLevel={product.reorderLevel} />
              {product.categoryName && (
                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium flex items-center gap-1">
                  <Folder className="w-3 h-3 text-slate-400" />
                  {product.categoryName}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-slate-900">{product.name}</h1>
            {product.description ? (
              <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">{product.description}</p>
            ) : (
              <p className="text-sm text-slate-400 italic">No description provided.</p>
            )}
          </div>

          {/* Supplier Info Block */}
          {product.supplierName ? (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1.5 shrink-0 min-w-[220px]">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Truck className="w-4 h-4 text-sky-600" />
                <span>{product.supplierName}</span>
              </div>
              {product.supplierEmail && (
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Mail className="w-3.5 h-3.5" />
                  <a href={`mailto:${product.supplierEmail}`} className="hover:underline">
                    {product.supplierEmail}
                  </a>
                </div>
              )}
              {product.supplierPhone && (
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{product.supplierPhone}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-400 shrink-0">
              No supplier linked
            </div>
          )}
        </div>
      </div>

      {/* 4 Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Current Quantity */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Available Stock</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span
              className={`text-2xl font-bold ${
                product.quantity <= 0
                  ? "text-rose-600"
                  : product.quantity <= product.reorderLevel
                  ? "text-amber-600"
                  : "text-slate-900"
              }`}
            >
              {product.quantity} units
            </span>
            <span className="text-xs text-slate-400">Reorder at: {product.reorderLevel}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
            <div
              className={`h-full ${
                product.quantity <= product.reorderLevel ? "bg-amber-500" : "bg-emerald-500"
              }`}
              style={{
                width: `${Math.min(100, Math.round((product.quantity / (product.reorderLevel * 2 || 1)) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* Cost vs Selling Price */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Unit Pricing</span>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Cost:</span>
              <span className="font-semibold text-slate-700">{formatCurrency(product.costPrice)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Selling Price:</span>
              <span className="font-bold text-slate-900">{formatCurrency(product.unitPrice)}</span>
            </div>
          </div>
        </div>

        {/* Profit Margin */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Unit Gross Margin</span>
          <div className="mt-2">
            <p className="text-2xl font-bold text-emerald-600">{formatCurrency(profitAmount)}</p>
            <p className="text-xs text-slate-500 mt-1 font-medium">{product.profitMargin}% gross margin per unit</p>
          </div>
        </div>

        {/* Total Inventory Valuation */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total In-Stock Value</span>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(product.totalCostValue || 0)}</p>
            <p className="text-xs text-slate-500 mt-1">Retail Value: {formatCurrency(product.totalRetailValue || 0)}</p>
          </div>
        </div>
      </div>

      {/* Movement Ledger for this Product */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Stock Movement History</h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {product.movements.length} transactions recorded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4">Reason / Activity</th>
                <th className="py-3 px-4">Ref #</th>
                <th className="py-3 px-4">Logged By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {product.movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    No movements recorded for this product yet.
                  </td>
                </tr>
              ) : (
                product.movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-600">{formatDate(m.createdAt)}</td>
                    <td className="py-3 px-4">
                      <MovementTypeBadge type={m.type} />
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold text-xs ${
                        m.type === "IN" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {m.type === "IN" ? `+${m.quantity}` : `-${m.quantity}`}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-800 font-medium">{m.reason}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500">{m.referenceNumber || "-"}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{m.userName || "Staff"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Product Modal */}
      <ProductModal
        isOpen={isEditModalOpen}
        product={product}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={() => fetchDetails()}
      />

      {/* Stock Movement Modal */}
      <StockMovementModal
        isOpen={isMovementModalOpen}
        initialProductId={product.id}
        initialType={movementType}
        onClose={() => setIsMovementModalOpen(false)}
        onSuccess={() => fetchDetails()}
      />

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        title={`Delete "${product.name}"?`}
        message="This will permanently delete this product and its full movement history. This cannot be undone."
        confirmText="Delete Product"
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteDialogOpen(false)}
        isLoading={isDeleting}
      />
    </div>
  );
};
