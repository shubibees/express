import express from 'express';
import { authenticate, isAdmin, isAdminOrMIS } from '../middleware/auth.middleware.js';
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
  getProductCategories,
  duplicateProduct
} from '../controllers/product.controller.js';

const router = express.Router();

// All routes are public for now (auth will be added later)
// Public routes
router.get('/', getAllProducts);
router.get('/categories', getProductCategories);
router.get('/:id', getProductById);

// Protected routes (Admin & MIS)
router.post('/', authenticate, isAdminOrMIS, createProduct);
router.put('/:id', authenticate, isAdminOrMIS, updateProduct);
router.delete('/:id', authenticate, isAdminOrMIS, deleteProduct);
router.patch('/:id/toggle-status', authenticate, isAdminOrMIS, toggleProductStatus);
router.post('/:id/duplicate', authenticate, isAdminOrMIS, duplicateProduct);

export default router;
