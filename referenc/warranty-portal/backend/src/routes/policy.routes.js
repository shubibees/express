import express from 'express';
import { authenticate, isAdmin } from '../middleware/auth.middleware.js';
import {
  getAllPolicies,
  getPoliciesByProduct,
  getPolicyById,
  createPolicy,
  updatePolicy,
  deletePolicy,
  getActivePoliciesByProduct,
  getPolicyStatistics
} from '../controllers/policy.controller.js';

const router = express.Router();

// All routes are public for now (auth will be added later)
// Policy routes
router.get('/', getAllPolicies);
router.get('/statistics', getPolicyStatistics);
router.get('/product/:productId', getPoliciesByProduct);
router.get('/product/:productId/active', getActivePoliciesByProduct);
router.get('/:id', getPolicyById);
router.post('/', createPolicy);
router.put('/:id', updatePolicy);
router.delete('/:id', deletePolicy);

export default router;
