import { Router } from "express";
import { getAdminPaymentsController } from "../controllers/payment.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = Router();

// Historical records only; online checkout and verification are disabled.
router.get("/admin", requireAuth, requireRole("Admin"), getAdminPaymentsController);
export default router;
