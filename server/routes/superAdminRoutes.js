// routes/superAdminRoutes.js
import express from "express";
import {
  adminListProducts,
  createProduct,
  bulkUpdatePricing,
  updateProduct,
  archiveProduct,
} from "../controllers/productController.js";
import { requireRole } from "../middleware/authRole.js";
// import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// router.use(protect, requireRole("super_admin"));
router.use(requireRole("super_admin"));

router.get("/products", adminListProducts);
router.post("/products", createProduct);
router.patch("/products/bulk-pricing", bulkUpdatePricing);
router.patch("/products/:id", updateProduct);
router.delete("/products/:id", archiveProduct);

export default router;