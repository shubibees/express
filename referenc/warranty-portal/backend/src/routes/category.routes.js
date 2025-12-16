import express from 'express';
import {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryStatus
} from '../controllers/category.controller.js';
import { authenticate, isAdmin, isAdminOrMIS } from '../middleware/auth.middleware.js';

const router = express.Router();

// Public routes (or authenticated but available to all roles)
router.get('/', authenticate, getAllCategories);
router.get('/:id', authenticate, getCategoryById);

// Admin only routes
// Admin & MIS routes
router.post('/', authenticate, isAdminOrMIS, createCategory);
router.put('/:id', authenticate, isAdminOrMIS, updateCategory);
router.delete('/:id', authenticate, isAdminOrMIS, deleteCategory);
router.patch('/:id/toggle-status', authenticate, isAdminOrMIS, toggleCategoryStatus);

export default router;
