import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Truck,
  FolderTree,
  FileBarChart,
  PlusCircle,
  Bell,
  LogOut,
  UserCheck,
  Menu,
  X,
  RotateCcw,
  Boxes,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { useToast } from "../common/Toast";
import { StockMovementModal } from "../movements/StockMovementModal";
import { Product } from "../../types";

export type NavRoute =
  | "dashboard"
  | "products"
  | "movements"
  | "suppliers"
  | "categories"
  | "reports";

interface AppLayoutProps {
  currentRoute: NavRoute;
  selectedProductId?: string | null;
  onNavigate: (route: NavRoute, productId?: string) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentRoute,
  onNavigate,
  children,
}) => {
  const { user, logout } = useAuth();
  const { success, error: toastError } = useToast();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [quickMovementProductId, setQuickMovementProductId] = useState<string | undefined>();
  const [lowStockAlerts, setLowStockAlerts] = useState<(Product & { deficit: number })[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isResettingDb, setIsResettingDb] = useState(false);

  const fetchAlerts = async () => {
    try {
      const res = await api.getLowStockAlerts();
      setLowStockAlerts(res.lowStockProducts);
    } catch (err) {
      console.warn("Failed to fetch alerts:", err);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleResetData = async () => {
    if (!window.confirm("Reset inventory database to original sample seed data? All custom additions will be restored.")) {
      return;
    }
    try {
      setIsResettingDb(true);
      await api.resetSeedData();
      success("Inventory reset to sample seed data!");
      window.location.reload();
    } catch (err: any) {
      toastError(err.message || "Failed to reset sample data");
    } finally {
      setIsResettingDb(false);
    }
  };

  const navItems: { id: NavRoute; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "products",
      label: "Products Catalog",
      icon: Package,
      badge: lowStockAlerts.length > 0 ? lowStockAlerts.length : undefined,
    },
    { id: "movements", label: "Stock Movements", icon: ArrowLeftRight },
    { id: "suppliers", label: "Suppliers", icon: Truck },
    { id: "categories", label: "Categories", icon: FolderTree },
    { id: "reports", label: "Reports & Valuation", icon: FileBarChart },
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans text-slate-900">
      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-200 border-r border-slate-800 shrink-0">
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800/80">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/30">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-white tracking-tight leading-none">StockMaster</h1>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">Inventory & Logistics</p>
          </div>
        </div>

        {/* Quick Action Button */}
        <div className="p-4 border-b border-slate-800/50">
          <button
            onClick={() => {
              setQuickMovementProductId(undefined);
              setIsMovementModalOpen(true);
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-900/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Log Stock Movement
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shadow-inner"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? "text-indigo-400" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer / User Profile */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/50 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0 border border-indigo-500/30">
                {user?.name?.charAt(0) || "U"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{user?.name || "User"}</p>
                <p className="text-[10px] text-slate-400 capitalize">{user?.role || "staff"} Account</p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleResetData}
            disabled={isResettingDb}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3 h-3" />
            {isResettingDb ? "Resetting..." : "Reset Demo Data"}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 md:hidden text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800 capitalize">{currentRoute}</span>
              <span>/</span>
              <span>Inventory Workspace</span>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            {/* Quick Log Movement (Mobile) */}
            <button
              onClick={() => {
                setQuickMovementProductId(undefined);
                setIsMovementModalOpen(true);
              }}
              className="md:hidden flex items-center gap-1.5 py-1.5 px-3 bg-indigo-600 text-white text-xs font-bold rounded-lg"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Movement
            </button>

            {/* Low Stock Notification Trigger */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {lowStockAlerts.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {lowStockAlerts.length}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {isNotificationsOpen && (
                <div
                  id="notifications-popover"
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <span className="text-sm font-bold text-slate-900">Inventory Alerts</span>
                    </div>
                    <span className="text-xs bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded-md">
                      {lowStockAlerts.length} Attention Needed
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 mt-2">
                    {lowStockAlerts.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        All products are sufficiently stocked. No reorder alerts!
                      </p>
                    ) : (
                      lowStockAlerts.map((item) => (
                        <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                            <p className="text-[11px] text-slate-500">
                              Stock: <span className="font-bold text-rose-600">{item.quantity}</span> / Threshold:{" "}
                              {item.reorderLevel}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setIsNotificationsOpen(false);
                              setQuickMovementProductId(item.id);
                              setIsMovementModalOpen(true);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors shrink-0"
                          >
                            + Restock
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {lowStockAlerts.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 mt-2">
                      <button
                        onClick={() => {
                          setIsNotificationsOpen(false);
                          onNavigate("reports");
                        }}
                        className="w-full text-center text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        View Full Reorder Report →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Active User Badge (Top right) */}
            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs">
                <UserCheck className="w-4 h-4 text-slate-600" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 leading-tight">{user?.name}</p>
                <p className="text-[10px] text-slate-500 font-medium capitalize">{user?.role} Role</p>
              </div>
            </div>
          </div>
        </header>

        {/* Body View Container */}
        <main className="flex-1 overflow-y-auto bg-slate-50/60 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Drawer Navigation */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-slate-900/60 backdrop-blur-xs flex">
          <div className="w-72 bg-slate-900 text-white h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600 text-white">
                  <Boxes className="w-5 h-5" />
                </div>
                <span className="font-bold text-sm">StockMaster</span>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentRoute === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== undefined && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/30 text-amber-200">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-800 hover:bg-slate-700 text-rose-400 rounded-xl text-sm font-semibold"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)} />
        </div>
      )}

      {/* Global Stock Movement Modal */}
      <StockMovementModal
        isOpen={isMovementModalOpen}
        initialProductId={quickMovementProductId}
        onClose={() => {
          setIsMovementModalOpen(false);
          setQuickMovementProductId(undefined);
        }}
        onSuccess={() => {
          fetchAlerts();
          // Broadcast custom event for pages to reload their data
          window.dispatchEvent(new CustomEvent("inventory_updated"));
        }}
      />
    </div>
  );
};
