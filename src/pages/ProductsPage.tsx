import React, { useState, useEffect } from "react";
import {
  Package,
  PlusCircle,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Edit2,
  Trash2,
  Eye,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { Product, Category, Supplier } from "../types";
import { api } from "../lib/api";
import { formatCurrency, downloadCSV } from "../lib/utils";
import { StockStatusBadge } from "../components/common/Badge";
import { ProductModal } from "../components/products/ProductModal";
import { StockMovementModal } from "../components/movements/StockMovementModal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { useToast } from "../components/common/Toast";

interface ProductsPageProps {
  onNavigate: (route: any, productId?: string) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({ onNavigate }) => {
  const { success, error: toastError } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Sorting
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSupplier, setSelectedSupplier] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [movementProductId, setMovementProductId] = useState<string | undefined>();
  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await api.getProducts({
        search: search.trim() || undefined,
        categoryId: selectedCategory !== "all" ? selectedCategory : undefined,
        supplierId: selectedSupplier !== "all" ? selectedSupplier : undefined,
        stockStatus: stockFilter !== "all" ? stockFilter : undefined,
        sortBy,
        sortOrder,
      });
      setProducts(res.products);
    } catch (err: any) {
      toastError(err.message || "Failed to fetch products");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFilterData = async () => {
    try {
      const [catRes, supRes] = await Promise.all([api.getCategories(), api.getSuppliers()]);
      setCategories(catRes.categories);
      setSuppliers(supRes.suppliers);
    } catch (err) {
      console.error("Failed to load filter metadata:", err);
    }
  };

  useEffect(() => {
    fetchFilterData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, selectedSupplier, stockFilter, sortBy, sortOrder]);

  const handleExportCSV = () => {
    const rows = products.map((p) => ({
      SKU: p.sku,
      Name: p.name,
      Category: p.categoryName || "Uncategorized",
      Supplier: p.supplierName || "None",
      CurrentStock: p.quantity,
      ReorderThreshold: p.reorderLevel,
      CostPrice: p.costPrice,
      UnitPrice: p.unitPrice,
      TotalCostValuation: (p.quantity * p.costPrice).toFixed(2),
      TotalRetailValuation: (p.quantity * p.unitPrice).toFixed(2),
      Status: p.quantity <= 0 ? "Out of Stock" : p.quantity <= p.reorderLevel ? "Low Stock" : "In Stock",
    }));
    downloadCSV(`inventory-products-${new Date().toISOString().split("T")[0]}`, rows);
    success("Product catalog exported to CSV");
  };

  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    try {
      setIsDeleting(true);
      const res = await api.deleteProduct(deletingProduct.id);
      success(res.message);
      setDeletingProduct(null);
      fetchProducts();
    } catch (err: any) {
      toastError(err.message || "Failed to delete product");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleQuickMovement = (productId: string, type: "IN" | "OUT") => {
    setMovementProductId(productId);
    setMovementType(type);
    setIsMovementModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Products Catalog</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your inventory items, pricing, reorder thresholds, and suppliers
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={products.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          <button
            onClick={() => {
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Add New Product
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Box */}
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, SKU, or specs..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Supplier Filter */}
          <div>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="all">All Suppliers ({suppliers.length})</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Status Filter */}
          <div>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            >
              <option value="all">All Stock Statuses</option>
              <option value="in_stock">In Stock Only</option>
              <option value="low">Low Stock Only</option>
              <option value="out">Out of Stock (0)</option>
              <option value="critical">Critical (Low + Out)</option>
            </select>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 font-medium">
            <span>Showing</span>
            <span className="font-bold text-slate-900">{products.length}</span>
            <span>products</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-500">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="name">Product Name</option>
              <option value="sku">SKU Code</option>
              <option value="quantity">Stock Quantity</option>
              <option value="costPrice">Cost Price</option>
              <option value="unitPrice">Selling Price</option>
              <option value="category">Category</option>
              <option value="createdAt">Date Added</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-semibold flex items-center gap-1"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortOrder.toUpperCase()}
            </button>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Product & SKU</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4 text-center">Stock Level</th>
                <th className="py-3.5 px-4 text-right">Cost Price</th>
                <th className="py-3.5 px-4 text-right">Selling Price</th>
                <th className="py-3.5 px-4 text-center">Quick Move</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No products found</p>
                    <p className="text-xs text-slate-400 mt-0.5">Try clearing filters or search keywords.</p>
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors group">
                    {/* Product Name & SKU */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => onNavigate("products", p.id)}
                        className="font-bold text-slate-900 hover:text-indigo-600 text-left block text-sm transition-colors"
                      >
                        {p.name}
                      </button>
                      <span className="text-xs font-mono text-slate-400 font-medium">{p.sku}</span>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                      {p.categoryName ? (
                        <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-700">{p.categoryName}</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Supplier */}
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[160px] truncate">
                      {p.supplierName || <span className="text-slate-400">None</span>}
                    </td>

                    {/* Stock Status & Quantity */}
                    <td className="py-3.5 px-4 text-center">
                      <StockStatusBadge quantity={p.quantity} reorderLevel={p.reorderLevel} />
                    </td>

                    {/* Cost Price */}
                    <td className="py-3.5 px-4 text-right text-xs font-semibold text-slate-700">
                      {formatCurrency(p.costPrice)}
                    </td>

                    {/* Unit Price */}
                    <td className="py-3.5 px-4 text-right text-xs font-bold text-slate-900">
                      {formatCurrency(p.unitPrice)}
                    </td>

                    {/* Quick Move Buttons */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                        <button
                          onClick={() => handleQuickMovement(p.id, "IN")}
                          title="Quick Stock IN (Intake)"
                          className="p-1 bg-white hover:bg-emerald-50 text-emerald-700 rounded-md shadow-2xs hover:border-emerald-300 transition-all cursor-pointer"
                        >
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleQuickMovement(p.id, "OUT")}
                          title="Quick Stock OUT (Dispatch)"
                          disabled={p.quantity <= 0}
                          className="p-1 bg-white hover:bg-rose-50 text-rose-700 rounded-md shadow-2xs hover:border-rose-300 transition-all cursor-pointer disabled:opacity-40"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onNavigate("products", p.id)}
                          title="View Details & Ledger"
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingProduct(p);
                            setIsProductModalOpen(true);
                          }}
                          title="Edit Product"
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingProduct(p)}
                          title="Delete Product"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Add/Edit Modal */}
      <ProductModal
        isOpen={isProductModalOpen}
        product={editingProduct}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSuccess={() => {
          fetchProducts();
          fetchFilterData();
        }}
      />

      {/* Quick Movement Modal */}
      <StockMovementModal
        isOpen={isMovementModalOpen}
        initialProductId={movementProductId}
        initialType={movementType}
        onClose={() => {
          setIsMovementModalOpen(false);
          setMovementProductId(undefined);
        }}
        onSuccess={() => {
          fetchProducts();
        }}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingProduct}
        title={`Delete "${deletingProduct?.name}"?`}
        message="This will permanently delete this product and all of its recorded historical stock movement transactions. This action cannot be undone."
        confirmText="Delete Product"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingProduct(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
