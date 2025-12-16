import express from 'express';
import { createMessage, getAllMessages } from '../controllers/contact.controller.js';
import { authenticate, isAdmin } from '../middleware/auth.middleware.js';

const router = express.Router();

// Public route for submitting messages
router.post('/', createMessage);

// Admin only route for viewing messages
router.get('/', authenticate, isAdmin, getAllMessages);

export default router;
