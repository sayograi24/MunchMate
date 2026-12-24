
import { Router } from "express"; // Import the Router class from the Express library
import rateLimit from "express-rate-limit";
import { requestReset, resetPassword } from "../controllers/recovery.controller.js";
import { env } from "../config/env.js";
import { db } from "../database/connection.js";
import { login } from "../controllers/auth.controller.js";
import { changePasswordController } from "../controllers/auth-password.controller.js";
import { registerCustomer } from "../controllers/customer-auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import {
  loginRateLimiter,
  registrationRateLimiter,
  changePasswordRateLimiter,
} from "../middleware/rate-limit.middleware.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Public route POST /api/auth/login
router.post("/login", loginRateLimiter, login);
const recoveryLimit = (limit: number) => rateLimit({
  windowMs: 15 * 60_000, limit, standardHeaders: "draft-8", legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again in 15 minutes." },
});
router.post("/forgot-password", recoveryLimit(5), requestReset);
router.post("/reset-password", recoveryLimit(10), resetPassword);
// for customer registration
router.post("/register", registrationRateLimiter, registerCustomer);

// Protected route
router.get("/me", requireAuth, (req, res) => {
    return res.json({
        success: true,
        user: res.locals.authUser,
    });
});

router.patch("/change-password", requireAuth, changePasswordRateLimiter, changePasswordController);

// Protected logout route
router.post("/logout", requireAuth, (req, res) => {
  const { tokenHash, expiresAt } = res.locals.authSession;
  db.transaction(() => {
    db.prepare("DELETE FROM revoked_sessions WHERE expires_at <= ?").run(Math.floor(Date.now() / 1000));
    db.prepare("INSERT OR IGNORE INTO revoked_sessions (token_hash, expires_at) VALUES (?, ?)").run(tokenHash, expiresAt);
  })();
  res.clearCookie("token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.json({
    success: true,
    message: "Logged out successfully",
  });
});

// Admin-only test endpoint: First, we verify the user's identity. Then we check their permissions
router.get("/admin-test", requireAuth, requireRole("Admin"), (req, res) => {
    return res.json({
      success: true,
      message: "Welcome! You have administrator access.",
    });
  }
);

export default router;
