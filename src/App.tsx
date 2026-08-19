import React, { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./components/common/Toast";
import { AppLayout, NavRoute } from "./components/layout/AppLayout";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ProductsPage } from "./pages/ProductsPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { MovementsPage } from "./pages/MovementsPage";
import { SuppliersPage } from "./pages/SuppliersPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ReportsPage } from "./pages/ReportsPage";
import { Boxes } from "lucide-react";

const MainApp: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<NavRoute>("dashboard");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-4">
        <div className="p-3 bg-indigo-600/20 text-indigo-400 rounded-2xl animate-pulse">
          <Boxes className="w-8 h-8" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider">Starting Inventory System...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const handleNavigate = (route: NavRoute, productId?: string) => {
    setCurrentRoute(route);
    setSelectedProductId(productId || null);
  };

  const renderActivePage = () => {
    switch (currentRoute) {
      case "dashboard":
        return <DashboardPage onNavigate={handleNavigate} />;
      case "products":
        if (selectedProductId) {
          return (
            <ProductDetailPage
              productId={selectedProductId}
              onBack={() => setSelectedProductId(null)}
            />
          );
        }
        return <ProductsPage onNavigate={handleNavigate} />;
      case "movements":
        return <MovementsPage onNavigate={handleNavigate} />;
      case "suppliers":
        return <SuppliersPage onNavigate={handleNavigate} />;
      case "categories":
        return <CategoriesPage onNavigate={handleNavigate} />;
      case "reports":
        return <ReportsPage onNavigate={handleNavigate} />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <AppLayout
      currentRoute={currentRoute}
      selectedProductId={selectedProductId}
      onNavigate={handleNavigate}
    >
      {renderActivePage()}
    </AppLayout>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ToastProvider>
  );
}
