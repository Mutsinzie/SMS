import React, { useState, useEffect } from "react";
import { X, Package, Wand2, Calculator, CheckCircle } from "lucide-react";
import { motion } from "motion/react";
import { Product, Category, Supplier } from "../../types";
import { api } from "../../lib/api";
import { useToast } from "../common/Toast";
import { formatCurrency } from "../../lib/utils";

interface ProductModalProps {
  isOpen: boolean;
  product?: Product | null; // If provided, edit mode; otherwise, create mode
  onClose: () => void;
  onSuccess: () => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  product,
  onClose,
  onSuccess,
}) => {
  const { success, error: toastError } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [formData, setFormData] = useState({
    sku: "",
    name: "",
    categoryId: "",
    supplierId: "",
    quantity: 0,
    reorderLevel: 10,
    unitPrice: 0,
    costPrice: 0,
    description: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadDropdowns();
      if (product) {
        setFormData({
          sku: product.sku,
          name: product.name,
          categoryId: product.categoryId || "",
          supplierId: product.supplierId || "",
          quantity: product.quantity,
          reorderLevel: product.reorderLevel,
          unitPrice: product.unitPrice,
          costPrice: product.costPrice,
          description: product.description || "",
        });
      } else {
        setFormData({
          sku: "",
          name: "",
          categoryId: "",
          supplierId: "",
          quantity: 0,
          reorderLevel: 10,
          unitPrice: 0,
          costPrice: 0,
          description: "",
        });
      }
    }
  }, [isOpen, product]);

  const loadDropdowns = async () => {
    try {
      const [catRes, supRes] = await Promise.all([api.getCategories(), api.getSuppliers()]);
      setCategories(catRes.categories);
      setSuppliers(supRes.suppliers);

      if (!product && catRes.categories.length > 0 && !formData.categoryId) {
        setFormData((prev) => ({ ...prev, categoryId: catRes.categories[0].id }));
      }
    } catch (err) {
      console.error("Failed to load categories/suppliers:", err);
    }
  };

  if (!isOpen) return null;

  const isEdit = !!product;

  const handleAutoSKU = () => {
    let prefix = "SKU";
    if (formData.categoryId) {
      const cat = categories.find((c) => c.id === formData.categoryId);
      if (cat) {
        prefix = cat.name.replace(/[^A-Za-z]/g, "").substring(0, 4).toUpperCase();
      }
    }
    const namePart = formData.name
      ? formData.name.replace(/[^A-Za-z]/g, "").substring(0, 3).toUpperCase()
      : "ITM";
    const rand = Math.floor(100 + Math.random() * 900);
    setFormData((prev) => ({ ...prev, sku: `${prefix}-${namePart}-${rand}` }));
  };

  const profitMarginAmount = formData.unitPrice - formData.costPrice;
  const profitMarginPercent =
    formData.unitPrice > 0 ? ((profitMarginAmount / formData.unitPrice) * 100).toFixed(1) : "0.0";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.sku.trim()) {
      toastError("Product Name and SKU are required");
      return;
    }

    try {
      setIsSubmitting(true);
      if (isEdit && product) {
        await api.updateProduct(product.id, formData);
        success(`Product "${formData.name}" updated successfully`);
      } else {
        await api.createProduct(formData);
        success(`Product "${formData.name}" added to inventory`);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      toastError(err.message || "Failed to save product");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="product-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEdit ? `Edit Product: ${product?.name}` : "Add New Inventory Product"}
              </h2>
              <p className="text-xs text-slate-500">
                {isEdit
                  ? "Update product details, pricing, and reorder levels"
                  : "Register a new stock item into your catalog"}
              </p>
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
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* SKU and Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  SKU / Code *
                </label>
                <button
                  type="button"
                  onClick={handleAutoSKU}
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  <Wand2 className="w-3 h-3" /> Auto
                </button>
              </div>
              <input
                type="text"
                required
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g. ELEC-001"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g. Wireless Barcode Scanner"
              />
            </div>
          </div>

          {/* Category & Supplier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- No Category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Supplier
              </label>
              <select
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- No Supplier Assigned --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing & Margins */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Calculator className="w-3.5 h-3.5 text-slate-500" />
              Pricing & Profit Margins
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cost Price ($) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={formData.costPrice}
                  onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Selling Price ($) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={formData.unitPrice}
                  onChange={(e) => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Unit Margin</label>
                <div className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm flex items-center justify-between">
                  <span className={`font-bold ${profitMarginAmount >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                    {formatCurrency(profitMarginAmount)}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">({profitMarginPercent}%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stock Levels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {isEdit ? "Current Stock Quantity" : "Initial Stock Quantity"}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="0"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                {isEdit ? "Updating this will log a stock adjustment" : "Recorded as initial stock intake"}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Reorder Threshold Level
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={formData.reorderLevel}
                onChange={(e) => setFormData({ ...formData, reorderLevel: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="10"
              />
              <p className="text-[11px] text-slate-500 mt-1">Triggers low-stock alerts when quantity reaches this value</p>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Description & Notes
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              placeholder="Specifications, physical storage bin location, package contents..."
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
              disabled={isSubmitting || !formData.name.trim() || !formData.sku.trim()}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-xl shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                "Saving..."
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  {isEdit ? "Update Product" : "Create Product"}
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
