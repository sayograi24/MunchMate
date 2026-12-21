
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { db } from "./database/connection.js";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";

import authRoutes from "./routes/auth.routes.js";
import staffRoutes from "./routes/staff.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import machineRoutes from "./routes/machine.routes.js";
import enquiryRoutes from "./routes/enquiry.routes.js";
import quotationRoutes from "./routes/quotation.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import deliveryRoutes from "./routes/delivery.routes.js";
import installationRoutes from "./routes/installation.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import { deliverQueuedEnquiryEmails } from "./services/enquiry-email-queue.js";
import { allowBrowserWrite } from "./middleware/browser-origin.middleware.js";

// Create Express application
const app = express();
if (env.TRUST_PROXY) app.set("trust proxy", env.TRUST_PROXY);

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadsDirectory = path.resolve(currentDirectory, "../public/uploads");

const result = db.prepare("SELECT 1 AS connection_test").get();
console.log("Database connection test result:", result);

// Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);// adds security-related HTTP headers to the responses

//Server uploaded files from the "uploads" directory
app.use(
  "/uploads",
  express.static(uploadsDirectory, {
    dotfiles: "deny",
    index: false,
    fallthrough: false,
    maxAge: "1d",
  }),
);

if (env.APP_ORIGIN) app.use(cors({ origin: new URL(env.APP_ORIGIN).origin, credentials: true }));
app.use("/api", allowBrowserWrite);
app.use(express.json()); // Parse JSON bodies from incoming requests
app.use(cookieParser()); // Parse cookies from incoming requests

app.use("/api/auth", authRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/machines", machineRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/quotations", quotationRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/installations", installationRoutes);

// Test route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "MunchMate API is running!",
  });
});


const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all();
console.log("Database tables:", tables);

// Start server
const host = env.BIND_HOST ?? (env.NODE_ENV === "production" ? undefined : "127.0.0.1");
app.listen({ port: env.PORT, host }, (error) => {
  if (error) throw error;
  void deliverQueuedEnquiryEmails();
  setInterval(() => void deliverQueuedEnquiryEmails(), 15000).unref();
  console.log(`Server running on port ${env.PORT}`);
  console.log("Database path:", env.DB_PATH);
});
