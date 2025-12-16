import express from 'express';
import { createFAQ, getAllFAQs, updateFAQ, deleteFAQ } from '../controllers/faq.controller.js';
import { authenticate, isAdmin } from '../middleware/auth.middleware.js';

const router = express.Router();

// Public routes
router.get('/', getAllFAQs);

// Admin only routes
router.post('/', authenticate, isAdmin, createFAQ);
router.put('/:id', authenticate, isAdmin, updateFAQ);
router.delete('/:id', authenticate, isAdmin, deleteFAQ);

export default router;
