import express from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  getAllFeedbacks,
  getFeedbackById,
  createFeedback,
  updateFeedback,
  deleteFeedback,
  getFeedbackStatistics
} from '../controllers/feedback.controller.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get feedback statistics
router.get('/statistics', getFeedbackStatistics);

// Get all feedbacks with filters
router.get('/', getAllFeedbacks);

// Get single feedback by ID
router.get('/:id', getFeedbackById);

// Create new feedback
router.post('/', createFeedback);

// Update feedback
router.put('/:id', updateFeedback);

// Delete feedback
router.delete('/:id', deleteFeedback);

export default router;
