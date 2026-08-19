import React, { useState, useEffect } from "react";
import { X, ArrowDownRight, ArrowUpRight, AlertCircle, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product, MovementType } from "../../types";
import { api } from "../../lib/api";
import { useToast } from "../common/Toast";
import { formatCurrency } from "../../lib/utils";

interface StockMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialProductId?: string;
  initialType?: MovementType;
}

export const StockMovementModal: React.FC<StockMovementModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialProductId,
  initialType = "IN",
}) => {
  const { success, error: toastError } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(initialProductId || "");
  const [type, setType] = useState<MovementType>(initialType);
  const [quantity, setQuantity] = useState<number | "">(10);
  const [reason, setReason] = useState<string>("");
  const [customReason, setCustomReason] = useState<string>("");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [unitCost, setUnitCost] = useState<number | "">("");
  const [reasons, setReasons] = useState<{ IN: string[]; OUT: string[] }>({
    IN: ["Purchase Order Receipt", "Supplier Restock", "Customer Return", "Inventory Count Adjustment (+)"],
    OUT: ["Customer Sale / Fulfillment", "Damaged / Defective Stock", "Expired / Spoilage", "Inventory Count Adjustment (-)"],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadInitialData();
      if (initialProductId) {
        setSelectedProductId(initialProductId);
      }
      setType(initialType);
    }
  }, [isOpen, initialProductId, initialType]);

  const loadInitialData = async () => {
    try {
      setIsLoadingProducts(true);
      const [prodRes, reasonsRes] = await Promise.all([
        api.getProducts({ sortBy: "name", sortOrder: "asc" }),
        api.getMovementReasons().catch(() => null),
      ]);
      setProducts(prodRes.products);
      if (reasonsRes) {
        setReasons(reasonsRes);
      }
      if (!selectedProductId && prodRes.products.length > 0 && !initialProductId) {
        setSelectedProductId(prodRes.products[0].id);
      }
    } catch (err) {
      console.error("Failed to load modal data:", err);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  // Set default reason when type or reasons change
  useEffect(() => {
    const list = reasons[type] || [];
    if (list.length > 0 && (!reason || !list.includes(reason))) {
      setReason(list[0]);
    }
    if (selectedProduct && type === "IN") {
      setUnitCost(selectedProduct.costPrice);
    }
  }, [type, reasons, selectedProduct]);

  if (!isOpen) return null;

  const currentStock = selectedProduct ? selectedProduct.quantity : 0;
  const numQty = typeof quantity === "number" ? quantity : 0;
  const projectedStock = type === "IN" ? currentStock + numQty : currentStock - numQty;
  const isInvalidOut = type === "OUT" && numQty > currentStock;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toastError("Please select a product");
      return;
    }

    if (numQty <= 0) {
      toastError("Quantity must be greater than 0");
      return;
    }

    if (isInvalidOut) {
      toastError(`Cannot dispatch ${numQty} units. Only ${currentStock} available in stock.`);
      return;
    }

    const finalReason = reason === "Other" ? customReason.trim() : reason;
    if (!finalReason) {
      toastError("Please provide a reason for this movement");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.createMovement({
        productId: selectedProductId,
        type,
        quantity: numQty,
        reason: finalReason,
        referenceNumber: referenceNumber.trim() || undefined,
        unitCost: typeof unitCost === "number" ? unitCost : undefined,
      });

      success(res.message);
      onSuccess();
      onClose();
      // Reset form
      setQuantity(10);
      setReferenceNumber("");
      setCustomReason("");
    } catch (err: any) {
      toastError(err.message || "Failed to record movement");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="movement-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-lg ${
                type === "IN" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
              }`}
            >
              {type === "IN" ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Record Stock Movement</h2>
              <p className="text-xs text-slate-500">Log inventory intake (IN) or dispatch/usage (OUT)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Movement Type Switcher */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Movement Direction *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType("IN")}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm border transition-all ${
                  type === "IN"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <ArrowDownRight className="w-4 h-4" />
                Stock IN (Intake / PO)
              </button>
              <button
                type="button"
                onClick={() => setType("OUT")}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm border transition-all ${
                  type === "OUT"
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                Stock OUT (Sale / Usage)
              </button>
            </div>
          </div>

          {/* Product Select */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Product *
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              disabled={isLoadingProducts}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — {p.quantity} in stock
                </option>
              ))}
            </select>
          </div>

          {/* Current vs Projected Stock Indicator */}
          {selectedProduct && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between text-sm ${
                isInvalidOut
                  ? "bg-rose-50 border-rose-200 text-rose-900"
                  : "bg-slate-50 border-slate-200 text-slate-800"
              }`}
            >
              <div>
                <p className="text-xs text-slate-500 font-medium">Current Stock Level</p>
                <p className="text-lg font-bold text-slate-900">{currentStock} units</p>
              </div>
              <div className="text-slate-400 font-bold text-lg">➔</div>
              <div className="text-right">
                <p className="text-xs text-slate-500 font-medium">New Stock Level</p>
                <p
                  className={`text-lg font-bold ${
                    isInvalidOut
                      ? "text-rose-600"
                      : projectedStock <= selectedProduct.reorderLevel
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {projectedStock} units
                </p>
              </div>
            </div>
          )}

          {isInvalidOut && (
            <div className="p-3 bg-rose-100/70 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>
                Insufficient stock. You cannot remove {numQty} units when only {currentStock} are available.
              </span>
            </div>
          )}

          {/* Quantity & Unit Cost */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="e.g. 25"
              />
            </div>

            {type === "IN" ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Unit Cost ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Cost per unit"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Est. Value ($)
                </label>
                <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-sm font-semibold">
                  {selectedProduct ? formatCurrency(numQty * selectedProduct.unitPrice) : "$0.00"}
                </div>
              </div>
            )}
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Reason / Activity *
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {(reasons[type] || []).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value="Other">Other / Custom Reason...</option>
            </select>
          </div>

          {reason === "Other" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Specify Reason *
              </label>
              <input
                type="text"
                required
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Describe reason for stock change..."
              />
            </div>
          )}

          {/* Reference # */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Reference / Document # (Optional)
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. PO-2026-089, INV-4412, SO-901"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isInvalidOut || !selectedProductId || numQty <= 0}
              className={`px-5 py-2.5 text-sm font-semibold text-white rounded-xl shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 ${
                type === "IN"
                  ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800"
                  : "bg-rose-600 hover:bg-rose-700 active:bg-rose-800"
              }`}
            >
              {isSubmitting ? (
                "Recording..."
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  {type === "IN" ? "Confirm Stock Intake" : "Confirm Stock Dispatch"}
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
