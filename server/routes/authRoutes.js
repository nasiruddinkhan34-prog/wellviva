import express from "express";
import {
  registerUser,
  loginUser,
  getProfile,
  logoutUser,
} from "../controllers/authController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

/* ======================================================
   PUBLIC AUTH ROUTES
====================================================== */

/**
 * @route   POST /api/auth/register
 * @desc    Register website or MLM user
 * @access  Public
 */
router.post("/register", (req, res, next) => {
  // Prevent privilege escalation on public registration
  delete req.body.role;
  return registerUser(req, res, next);
});

/**
 * @route   POST /api/auth/login
 * @desc    Login user (all roles)
 * @access  Public
 */
router.post("/login", loginUser);

/* ======================================================
   PROTECTED ROUTES
====================================================== */

/**
 * @route   GET /api/auth/me
 * @desc    Get logged-in user profile
 * @access  Private
 */
router.get("/me", protect, getProfile);
router.get("/profile", protect, getProfile);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post("/logout", protect, logoutUser);

/* ======================================================
   ADMIN ONLY
====================================================== */

/**
 * @route   POST /api/auth/register-admin
 * @desc    Create admin account (only admin can create admin)
 * @access  Admin
 */
router.post("/register-admin", protect, adminOnly, async (req, res, next) => {
  req.body.role = "admin";
  return registerUser(req, res, next);
});

export default router;