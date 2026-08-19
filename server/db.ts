import fs from "fs";
import path from "path";
import initSqlJs, { Database } from "sql.js";
import bcrypt from "bcryptjs";

let dbInstance: Database | null = null;
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "inventory.sqlite");

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    try {
      const fileBuffer = fs.readFileSync(DB_FILE);
      dbInstance = new SQL.Database(fileBuffer);
      return dbInstance;
    } catch (err) {
      console.warn("Failed to load existing database file, creating fresh DB:", err);
    }
  }

  dbInstance = new SQL.Database();
  await initSchemaAndSeed(dbInstance);
  saveDbToDisk();
  return dbInstance;
}

export function saveDbToDisk() {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, buffer);
  } catch (err) {
    console.error("Error saving database to disk:", err);
  }
}

export async function initSchemaAndSeed(db: Database) {
  // 1. Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category_id TEXT,
      supplier_id TEXT,
      quantity INTEGER NOT NULL DEFAULT 0,
      reorder_level INTEGER NOT NULL DEFAULT 10,
      unit_price REAL NOT NULL DEFAULT 0.0,
      cost_price REAL NOT NULL DEFAULT 0.0,
      description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL,
      FOREIGN KEY(supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      type TEXT NOT NULL, -- 'IN' or 'OUT'
      quantity INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_number TEXT,
      user_id TEXT,
      unit_cost REAL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Check if we need to seed
  const userCheck = db.exec("SELECT COUNT(*) as count FROM users");
  const count = userCheck.length > 0 && userCheck[0].values.length > 0 ? (userCheck[0].values[0][0] as number) : 0;

  if (count === 0) {
    await seedDatabase(db);
  }
}

export async function seedDatabase(db: Database) {
  // Clear existing
  db.run("DELETE FROM stock_movements;");
  db.run("DELETE FROM products;");
  db.run("DELETE FROM suppliers;");
  db.run("DELETE FROM categories;");
  db.run("DELETE FROM users;");

  const now = new Date().toISOString();
  const adminPass = bcrypt.hashSync("admin123", 10);
  const staffPass = bcrypt.hashSync("staff123", 10);

  // Users
  const adminId = "usr-admin-01";
  const staffId = "usr-staff-01";

  db.run(`
    INSERT INTO users (id, email, password_hash, name, role, created_at) VALUES
    ('${adminId}', 'admin@inventory.local', '${adminPass}', 'Sarah Jenkins (Admin)', 'admin', '${now}'),
    ('${staffId}', 'staff@inventory.local', '${staffPass}', 'Alex Rivera (Staff)', 'staff', '${now}');
  `);

  // Categories
  const catElectronics = "cat-01";
  const catOffice = "cat-02";
  const catPackaging = "cat-03";
  const catTools = "cat-04";
  const catSafety = "cat-05";

  db.run(`
    INSERT INTO categories (id, name, description, created_at) VALUES
    ('${catElectronics}', 'Electronics & Gadgets', 'Hardware components, cables, testing devices and peripherals', '${now}'),
    ('${catOffice}', 'Office Supplies', 'Stationery, paper, toner, and administrative consumables', '${now}'),
    ('${catPackaging}', 'Warehousing & Packaging', 'Boxes, tape, bubble wrap, pallets, and shipping materials', '${now}'),
    ('${catTools}', 'Hardware & Tools', 'Hand tools, power tools, measuring instruments, and fasteners', '${now}'),
    ('${catSafety}', 'Safety & Apparel', 'PPE, vests, gloves, helmets, and first aid provisions', '${now}');
  `);

  // Suppliers
  const supApex = "sup-01";
  const supGlobal = "sup-02";
  const supPackPro = "sup-03";
  const supApexTool = "sup-04";

  db.run(`
    INSERT INTO suppliers (id, name, contact, email, phone, address, created_at) VALUES
    ('${supApex}', 'Apex Electronics Distributing', 'Marcus Vance', 'orders@apexelectronics.com', '+1 (555) 234-5678', '102 Industrial Blvd, Austin, TX', '${now}'),
    ('${supGlobal}', 'Global Office Solutions Inc.', 'Elena Rostova', 'sales@globalofficesupply.com', '+1 (555) 876-5432', '45 Commercial Way, Chicago, IL', '${now}'),
    ('${supPackPro}', 'PackPro Logistics Supplies', 'David Chen', 'orders@packprologistics.com', '+1 (555) 345-6789', '88 Logistics Parkway, Atlanta, GA', '${now}'),
    ('${supApexTool}', 'Titan Industrial Tools Co.', 'Rachel Miller', 'accounts@titanindustrial.com', '+1 (555) 987-6543', '210 Foundry Lane, Cleveland, OH', '${now}');
  `);

  // Products
  const products = [
    {
      id: "prod-01",
      sku: "ELEC-BCR-01",
      name: "Wireless Handheld Barcode Scanner",
      categoryId: catElectronics,
      supplierId: supApex,
      quantity: 18,
      reorderLevel: 5,
      unitPrice: 89.99,
      costPrice: 42.50,
      description: "2.4GHz wireless 1D/2D QR code scanner with charging cradle and USB dongle.",
    },
    {
      id: "prod-02",
      sku: "ELEC-THP-02",
      name: "Thermal Shipping Label Printer 4x6",
      categoryId: catElectronics,
      supplierId: supApex,
      quantity: 6,
      reorderLevel: 4,
      unitPrice: 149.00,
      costPrice: 85.00,
      description: "Direct thermal desktop label printer, 300 DPI, commercial grade.",
    },
    {
      id: "prod-03",
      sku: "ELEC-USB-03",
      name: "USB-C Heavy Duty Braided Cables (3-Pack)",
      categoryId: catElectronics,
      supplierId: supApex,
      quantity: 45,
      reorderLevel: 15,
      unitPrice: 18.50,
      costPrice: 7.20,
      description: "6ft nylon braided fast-charging data sync cables for warehouse terminals.",
    },
    {
      id: "prod-04",
      sku: "PACK-BOX-M1",
      name: "Corrugated Shipping Box 12x10x8 (Bundle of 25)",
      categoryId: catPackaging,
      supplierId: supPackPro,
      quantity: 32,
      reorderLevel: 20,
      unitPrice: 34.50,
      costPrice: 16.80,
      description: "Heavy-duty 200# test standard corrugated shipping cartons.",
    },
    {
      id: "prod-05",
      sku: "PACK-TPE-AC",
      name: "Heavy-Duty Acrylic Packing Tape (6 Rolls)",
      categoryId: catPackaging,
      supplierId: supPackPro,
      quantity: 4, // LOW STOCK
      reorderLevel: 12,
      unitPrice: 22.00,
      costPrice: 9.50,
      description: "2-inch x 110 yards clear packing tape with strong adhesion.",
    },
    {
      id: "prod-06",
      sku: "PACK-BUB-SM",
      name: "Perforated Bubble Cushioning Roll 12in x 175ft",
      categoryId: catPackaging,
      supplierId: supPackPro,
      quantity: 14,
      reorderLevel: 8,
      unitPrice: 28.00,
      costPrice: 12.00,
      description: "3/16 inch small bubble wrap, cross-perforated every 12 inches for fast tearing.",
    },
    {
      id: "prod-07",
      sku: "OFF-LBL-4X6",
      name: "Direct Thermal Shipping Labels 4x6 (1000/Roll)",
      categoryId: catOffice,
      supplierId: supGlobal,
      quantity: 0, // OUT OF STOCK
      reorderLevel: 10,
      unitPrice: 24.99,
      costPrice: 11.20,
      description: "Self-adhesive commercial fan-fold thermal labels for standard printers.",
    },
    {
      id: "prod-08",
      sku: "OFF-PPR-A4",
      name: "Multipurpose Copy Paper 20lb (Case of 5 Reams)",
      categoryId: catOffice,
      supplierId: supGlobal,
      quantity: 22,
      reorderLevel: 10,
      unitPrice: 42.00,
      costPrice: 24.00,
      description: "92 Brightness white multipurpose copy and invoice paper.",
    },
    {
      id: "prod-09",
      sku: "TOOL-DIG-CAL",
      name: "Precision Digital Caliper 6-Inch Stainless",
      categoryId: catTools,
      supplierId: supApexTool,
      quantity: 3, // LOW STOCK
      reorderLevel: 6,
      unitPrice: 38.50,
      costPrice: 17.50,
      description: "IP54 water/dust resistant digital micrometer caliper with LCD screen.",
    },
    {
      id: "prod-10",
      sku: "TOOL-BAT-DRL",
      name: "20V Brushless Cordless Drill & Impact Driver Kit",
      categoryId: catTools,
      supplierId: supApexTool,
      quantity: 9,
      reorderLevel: 5,
      unitPrice: 179.99,
      costPrice: 95.00,
      description: "Includes 2 lithium-ion batteries, fast charger, and heavy-duty tool bag.",
    },
    {
      id: "prod-11",
      sku: "TOOL-BOX-CUT",
      name: "Auto-Retractable Safety Utility Knife (Box of 12)",
      categoryId: catTools,
      supplierId: supApexTool,
      quantity: 19,
      reorderLevel: 8,
      unitPrice: 29.50,
      costPrice: 13.00,
      description: "Spring-loaded self-retracting safety cutter with ergonomic rubber grip.",
    },
    {
      id: "prod-12",
      sku: "SAFE-GLV-NIT",
      name: "Heavy Duty Nitrile Coated Work Gloves (Pack of 12 Pairs)",
      categoryId: catSafety,
      supplierId: supGlobal,
      quantity: 26,
      reorderLevel: 10,
      unitPrice: 27.00,
      costPrice: 11.50,
      description: "Seamless nylon knit with micro-foam nitrile palm coating for grip and abrasion protection.",
    },
    {
      id: "prod-13",
      sku: "SAFE-VST-HI",
      name: "High-Visibility ANSI Class 2 Mesh Safety Vest (L/XL)",
      categoryId: catSafety,
      supplierId: supGlobal,
      quantity: 2, // LOW STOCK
      reorderLevel: 10,
      unitPrice: 14.50,
      costPrice: 5.80,
      description: "Neon yellow breathable mesh vest with 2-inch reflective silver strips and zipper front.",
    },
    {
      id: "prod-14",
      sku: "SAFE-EYE-PRO",
      name: "Anti-Fog UV Protective Safety Glasses (10-Pack)",
      categoryId: catSafety,
      supplierId: supGlobal,
      quantity: 15,
      reorderLevel: 8,
      unitPrice: 21.00,
      costPrice: 8.50,
      description: "Scratch-resistant polycarbonate lenses with wraparound eye shield.",
    }
  ];

  for (const p of products) {
    db.run(`
      INSERT INTO products (id, sku, name, category_id, supplier_id, quantity, reorder_level, unit_price, cost_price, description, created_at, updated_at)
      VALUES (
        '${p.id}',
        '${p.sku}',
        '${p.name.replace(/'/g, "''")}',
        '${p.categoryId}',
        '${p.supplierId}',
        ${p.quantity},
        ${p.reorderLevel},
        ${p.unitPrice},
        ${p.costPrice},
        '${p.description.replace(/'/g, "''")}',
        '${now}',
        '${now}'
      );
    `);
  }

  // Stock movements
  const movements = [
    { id: "mov-01", productId: "prod-01", type: "IN", qty: 25, reason: "Initial Purchase Order", ref: "PO-2026-001", daysAgo: 28, cost: 42.50, userId: adminId },
    { id: "mov-02", productId: "prod-01", type: "OUT", qty: 4, reason: "Customer Order Fulfillment", ref: "ORD-8801", daysAgo: 20, cost: 42.50, userId: staffId },
    { id: "mov-03", productId: "prod-01", type: "OUT", qty: 3, reason: "Customer Order Fulfillment", ref: "ORD-8842", daysAgo: 12, cost: 42.50, userId: staffId },
    { id: "mov-04", productId: "prod-02", type: "IN", qty: 10, reason: "Supplier Restock Shipment", ref: "PO-2026-004", daysAgo: 25, cost: 85.00, userId: adminId },
    { id: "mov-05", productId: "prod-02", type: "OUT", qty: 4, reason: "Internal Operations Deployment", ref: "INT-REQ-12", daysAgo: 10, cost: 85.00, userId: staffId },
    { id: "mov-06", productId: "prod-04", type: "IN", qty: 50, reason: "Bulk Packaging Restock", ref: "PO-2026-007", daysAgo: 24, cost: 16.80, userId: adminId },
    { id: "mov-07", productId: "prod-04", type: "OUT", qty: 18, reason: "Daily Warehouse Packing Usage", ref: "PACK-LOG-01", daysAgo: 6, cost: 16.80, userId: staffId },
    { id: "mov-08", productId: "prod-05", type: "IN", qty: 20, reason: "Supplier Delivery", ref: "PO-2026-009", daysAgo: 22, cost: 9.50, userId: staffId },
    { id: "mov-09", productId: "prod-05", type: "OUT", qty: 16, reason: "High Volume Packing Operations", ref: "PACK-LOG-02", daysAgo: 3, cost: 9.50, userId: staffId },
    { id: "mov-10", productId: "prod-07", type: "IN", qty: 20, reason: "Supplier Delivery", ref: "PO-2026-003", daysAgo: 30, cost: 11.20, userId: adminId },
    { id: "mov-11", productId: "prod-07", type: "OUT", qty: 20, reason: "Monthly Shipping Label Depletion", ref: "SHIP-LOG-09", daysAgo: 2, cost: 11.20, userId: staffId },
    { id: "mov-12", productId: "prod-09", type: "IN", qty: 5, reason: "Quality Inspection Tools Intake", ref: "PO-2026-015", daysAgo: 18, cost: 17.50, userId: adminId },
    { id: "mov-13", productId: "prod-09", type: "OUT", qty: 2, reason: "Assigned to Line Inspection Stations", ref: "QA-STATION-01", daysAgo: 7, cost: 17.50, userId: staffId },
    { id: "mov-14", productId: "prod-10", type: "IN", qty: 12, reason: "Maintenance Equipment PO", ref: "PO-2026-018", daysAgo: 15, cost: 95.00, userId: adminId },
    { id: "mov-15", productId: "prod-10", type: "OUT", qty: 3, reason: "Maintenance Facility Staging", ref: "MAINT-SETUP", daysAgo: 5, cost: 95.00, userId: staffId },
    { id: "mov-16", productId: "prod-13", type: "IN", qty: 15, reason: "Safety Gear Seasonal Intake", ref: "PO-2026-020", daysAgo: 20, cost: 5.80, userId: adminId },
    { id: "mov-17", productId: "prod-13", type: "OUT", qty: 13, reason: "New Warehouse Crew Onboarding Issue", ref: "HR-SAFETY-01", daysAgo: 4, cost: 5.80, userId: staffId },
  ];

  for (const m of movements) {
    const movDate = new Date(Date.now() - m.daysAgo * 24 * 60 * 60 * 1000).toISOString();
    db.run(`
      INSERT INTO stock_movements (id, product_id, type, quantity, reason, reference_number, user_id, unit_cost, created_at)
      VALUES (
        '${m.id}',
        '${m.productId}',
        '${m.type}',
        ${m.qty},
        '${m.reason.replace(/'/g, "''")}',
        '${m.ref}',
        '${m.userId}',
        ${m.cost},
        '${movDate}'
      );
    `);
  }
}

// Helper utility to execute query and format as array of objects
export function queryAll<T = any>(db: Database, sql: string, params: any[] = []): T[] {
  const stmt = db.prepare(sql);
  if (params && params.length > 0) {
    stmt.bind(params);
  }
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return results;
}

export function queryOne<T = any>(db: Database, sql: string, params: any[] = []): T | null {
  const list = queryAll<T>(db, sql, params);
  return list.length > 0 ? list[0] : null;
}
