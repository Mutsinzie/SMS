import React, { useState, useEffect } from "react";
import {
  FolderTree,
  PlusCircle,
  Folder,
  Package,
  DollarSign,
  Edit2,
  Trash2,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { Category } from "../types";
import { api } from "../lib/api";
import { formatCurrency } from "../lib/utils";
import { CategoryModal } from "../components/categories/CategoryModal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { useToast } from "../components/common/Toast";

interface CategoriesPageProps {
  onNavigate: (route: any, productId?: string) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ onNavigate }) => {
  const { success, error: toastError } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      const res = await api.getCategories();
      setCategories(res.categories);
    } catch (err: any) {
      toastError(err.message || "Failed to fetch categories");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    try {
      setIsDeleting(true);
      const res = await api.deleteCategory(deletingCategory.id);
      success(res.message);
      setDeletingCategory(null);
      fetchCategories();
    } catch (err: any) {
      toastError(err.message || "Failed to delete category");
    } finally {
      setIsDeleting(false);
    }
  };

  const totalCatalogValue = categories.reduce((sum, c) => sum + (c.totalValue || 0), 0);
  const totalCatalogProducts = categories.reduce((sum, c) => sum + (c.productCount || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Product Categories</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize catalog inventory, track departmental values, and group related items
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setEditingCategory(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-bold shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Add Category
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Categories Defined</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">{categories.length}</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Cataloged Items</span>
          <p className="text-2xl font-bold text-indigo-600 mt-1">{totalCatalogProducts} Products</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Grouped Value</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(totalCatalogValue)}</p>
        </div>
      </div>

      {/* Categories Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center text-slate-500">
          <FolderTree className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">No categories created yet</p>
          <p className="text-xs text-slate-400 mt-0.5">Click "Add Category" to set up your first product group.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((c) => (
            <div
              key={c.id}
              className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 shrink-0">
                      <Folder className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 leading-tight">{c.name}</h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingCategory(c);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Edit Category"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingCategory(c)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 mt-3 line-clamp-2 leading-relaxed min-h-[32px]">
                  {c.description || <span className="italic text-slate-400">No description provided.</span>}
                </p>
              </div>

              {/* Stats & Link */}
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-slate-400" />
                    {c.productCount || 0} Products
                  </span>
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                    {formatCurrency(c.totalValue || 0)}
                  </span>
                </div>

                <button
                  onClick={() => onNavigate("products")}
                  className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-indigo-600 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  Browse Products <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Category Modal */}
      <CategoryModal
        isOpen={isModalOpen}
        category={editingCategory}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCategory(null);
        }}
        onSuccess={() => {
          fetchCategories();
        }}
      />

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deletingCategory}
        title={`Delete Category "${deletingCategory?.name}"?`}
        message="This will delete this category. Any products assigned to this category will remain intact in your catalog as uncategorized."
        confirmText="Delete Category"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingCategory(null)}
        isLoading={isDeleting}
      />
    </div>
  );
};
