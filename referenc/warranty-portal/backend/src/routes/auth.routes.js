import express from 'express';
import {
  register,
  login,
  getCurrentUser,
  changePassword,
  requestOTP,
  verifyOTPLogin,
  requestRegistrationOTP,
  verifyRegistrationOTP,
  customerRequestOTP,
  customerVerifyOTP,
  dealerLogin,
  adminRequestOTP,
  adminVerifyOTP,
  updateProfile
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = express.Router();

// Public routes - Legacy
router.post('/register', register);
router.post('/login', login);

// Unified OTP Login (All Roles - Mobile Number)
router.post('/request-otp', requestOTP);
router.post('/verify-otp', verifyOTPLogin);

// Registration OTP (New User)
router.post('/registration/request-otp', requestRegistrationOTP);
router.post('/registration/verify-otp', verifyRegistrationOTP);

// Customer OTP Login (Legacy - kept for compatibility)
router.post('/customer/request-otp', customerRequestOTP);
router.post('/customer/verify-otp', customerVerifyOTP);

// Dealer Login (Dealer Code + Password - Legacy)
router.post('/dealer/login', dealerLogin);

// Admin OTP Login (Legacy - kept for compatibility)
router.post('/admin/request-otp', adminRequestOTP);
router.post('/admin/verify-otp', adminVerifyOTP);

// Protected routes
router.get('/me', authenticate, getCurrentUser);
router.put('/profile', authenticate, updateProfile);
router.post('/change-password', authenticate, changePassword);

export default router;
