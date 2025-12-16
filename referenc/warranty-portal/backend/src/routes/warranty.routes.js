import express from 'express';
import { authenticate, authenticateOptional, isAdmin, isAdminOrMIS } from '../middleware/auth.middleware.js';
import { getCustomerWarranties, createWarranty, getAllWarranties, updateWarrantyStatus, getWarrantyById, getDealerWarranties } from '../controllers/warranty.controller.js';

const router = express.Router();

// Public routes (for warranty registration flow)
router.post('/', authenticateOptional, createWarranty);

// All other routes require authentication
router.use(authenticate);

// Customer routes
router.get('/customer/my-warranties', getCustomerWarranties);
router.get('/:id', getWarrantyById);

// Admin routes
router.get('/admin/all', isAdminOrMIS, getAllWarranties);
router.put('/admin/:id/status', isAdminOrMIS, updateWarrantyStatus);

// Dealer routes
router.get('/dealer/:dealerCode', getDealerWarranties);

export default router;
