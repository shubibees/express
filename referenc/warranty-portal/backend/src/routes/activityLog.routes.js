import express from 'express';
import { authenticate, isAdmin } from '../middleware/auth.middleware.js';

import { getLogs } from '../controllers/activityLog.controller.js';

const router = express.Router();

// All routes require authentication and admin privileges
router.use(authenticate);
router.use(isAdmin);

// Get all logs
router.get('/', getLogs);

export default router;
