import express from 'express';
import { authenticate, isAdmin } from '../middleware/auth.middleware.js';
import {
  getAllDealers,
  getDealerById,
  createDealer,
  updateDealer,
  deleteDealer,
  toggleDealerStatus,
  getDealerStatistics
} from '../controllers/dealer.controller.js';

const router = express.Router();

// All routes are public for now (auth will be added later)
router.get('/', getAllDealers);
router.get('/statistics', getDealerStatistics);
router.get('/:id', getDealerById);
router.post('/', createDealer);
router.put('/:id', updateDealer);
router.delete('/:id', deleteDealer);
router.patch('/:id/toggle-status', toggleDealerStatus);

export default router;
