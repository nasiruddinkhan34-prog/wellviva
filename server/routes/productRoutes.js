// routes/productRoutes.js
import express from "express";
import { listProducts, getProductBySlug } from "../controllers/productController.js";

const router = express.Router();

router.get("/", listProducts);
router.get("/:slug", getProductBySlug);

export default router;