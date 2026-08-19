import React from "react";
import { cn } from "../../lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "info" | "neutral";
  className?: string;
  size?: "sm" | "md";
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "default",
  className,
  size = "md",
}) => {
  const variantStyles = {
    default: "bg-slate-100 text-slate-800 border-slate-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    info: "bg-sky-50 text-sky-700 border-sky-200",
    neutral: "bg-zinc-100 text-zinc-700 border-zinc-200",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-xs font-medium",
    md: "px-2.5 py-1 text-xs font-semibold",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border tracking-wide whitespace-nowrap",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
};

export const StockStatusBadge: React.FC<{
  quantity: number;
  reorderLevel: number;
  className?: string;
}> = ({ quantity, reorderLevel, className }) => {
  if (quantity <= 0) {
    return (
      <Badge variant="danger" className={className}>
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
        Out of Stock (0)
      </Badge>
    );
  }

  if (quantity <= reorderLevel) {
    return (
      <Badge variant="warning" className={className}>
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Low Stock ({quantity}/{reorderLevel})
      </Badge>
    );
  }

  return (
    <Badge variant="success" className={className}>
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      In Stock ({quantity})
    </Badge>
  );
};

export const MovementTypeBadge: React.FC<{ type: "IN" | "OUT"; className?: string }> = ({
  type,
  className,
}) => {
  if (type === "IN") {
    return (
      <Badge variant="success" className={className}>
        + Stock IN
      </Badge>
    );
  }
  return (
    <Badge variant="danger" className={className}>
      - Stock OUT
    </Badge>
  );
};
