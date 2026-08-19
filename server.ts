import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { getDb } from "./server/db";
import { authRouter } from "./server/routes/auth";
import { productsRouter } from "./server/routes/products";
import { movementsRouter } from "./server/routes/movements";
import { suppliersRouter } from "./server/routes/suppliers";
import { categoriesRouter } from "./server/routes/categories";
import { reportsRouter } from "./server/routes/reports";
import { dashboardRouter } from "./server/routes/dashboard";
import { seedRouter } from "./server/routes/seed";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize DB and ensure tables and seed exist
  try {
    await getDb();
    console.log("Database initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize database:", err);
  }

  // Middleware
  app.use(express.json());

  // API Routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/movements", movementsRouter);
  app.use("/api/suppliers", suppliersRouter);
  app.use("/api/categories", categoriesRouter);
  app.use("/api/reports", reportsRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/seed", seedRouter);

  // Vite integration / Static handling
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Inventory Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
