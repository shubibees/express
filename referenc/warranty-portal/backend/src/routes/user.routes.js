import express from 'express';
import { authenticate, isAdmin } from '../middleware/auth.middleware.js';
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  getUserStatistics
} from '../controllers/user.controller.js';

const router = express.Router();

// All routes are public for now (auth will be added later)
router.get('/', getAllUsers);
router.get('/statistics', getUserStatistics);
router.get('/:id', getUserById);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);
router.patch('/:id/toggle-status', toggleUserStatus);

export default router;
