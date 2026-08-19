import React, { useState } from "react";
import { Boxes, ShieldCheck, UserCheck, Lock, Mail, ArrowRight, UserPlus, LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/common/Toast";

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const { success, error: toastError } = useToast();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [isLoading, setIsLoading] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toastError("Please provide your email and password");
      return;
    }

    try {
      setIsLoading(true);
      if (isRegisterMode) {
        if (!name.trim()) {
          toastError("Please provide your full name");
          return;
        }
        await register(name.trim(), email.trim(), password.trim(), role);
        success(`Welcome, ${name}! Your account has been registered.`);
      } else {
        await login(email.trim(), password.trim());
        success("Signed in successfully!");
      }
    } catch (err: any) {
      toastError(err.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, demoPass: string) => {
    try {
      setIsLoading(true);
      await login(demoEmail, demoPass);
      success("Logged in with demo credentials!");
    } catch (err: any) {
      toastError(err.message || "Failed to log in with demo account");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 text-slate-100 font-sans relative overflow-hidden">
      {/* Subtle Background Accent */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3.5 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-600/30 mb-4">
            <Boxes className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Inventory & Stock Manager</h1>
          <p className="text-sm text-slate-400 mt-1">Small Business Warehouse & Catalog Control</p>
        </div>

        {/* 1-Click Demo Accounts Quick-Select */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 mb-5 shadow-lg backdrop-blur-md">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            Instant 1-Click Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin("admin@inventory.local", "admin123")}
              disabled={isLoading}
              className="flex flex-col items-start p-3 bg-slate-800/80 hover:bg-slate-800 hover:border-indigo-500/50 border border-slate-700/60 rounded-xl text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 group-hover:text-indigo-300">
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </div>
              <span className="text-[11px] text-slate-200 font-semibold mt-0.5 truncate w-full">Sarah Jenkins</span>
              <span className="text-[10px] text-slate-400">admin@inventory.local</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemoLogin("staff@inventory.local", "staff123")}
              disabled={isLoading}
              className="flex flex-col items-start p-3 bg-slate-800/80 hover:bg-slate-800 hover:border-emerald-500/50 border border-slate-700/60 rounded-xl text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 group-hover:text-emerald-300">
                <UserCheck className="w-3.5 h-3.5" /> Staff
              </div>
              <span className="text-[11px] text-slate-200 font-semibold mt-0.5 truncate w-full">Alex Rivera</span>
              <span className="text-[10px] text-slate-400">staff@inventory.local</span>
            </button>
          </div>
        </div>

        {/* Main Auth Form Box */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          {/* Mode Switcher */}
          <div className="flex border-b border-slate-800 mb-5">
            <button
              type="button"
              onClick={() => setIsRegisterMode(false)}
              className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                !isRegisterMode
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsRegisterMode(true)}
              className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                isRegisterMode
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5" /> Register
              </span>
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isRegisterMode && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-500"
                    placeholder="e.g. Jordan Cooper"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-500"
                  placeholder="name@business.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {isRegisterMode && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Role Assignment</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "staff" | "admin")}
                  className="w-full px-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="staff">Warehouse / Inventory Staff</option>
                  <option value="admin">Administrator (Full Control)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                "Authenticating..."
              ) : isRegisterMode ? (
                <>
                  Create Account <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Sign In <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
