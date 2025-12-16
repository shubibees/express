import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';

// Verify JWT token
export const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        mobileNumber: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or suspended'
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

// Optional authentication - populates req.user if valid token provided, otherwise continues
export const authenticateOptional = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        mobileNumber: true
      }
    });

    if (user && user.status === 'ACTIVE') {
      req.user = user;
    }

    next();
  } catch (error) {
    // If token is invalid or expired, just proceed without user
    next();
  }
};

// Check if user is admin
export const isAdmin = (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.'
    });
  }
  next();
};

// Check if user is admin or MIS
export const isAdminOrMIS = (req, res, next) => {
  if (req.user.role !== 'ADMIN' && req.user.role !== 'MIS') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or MIS privileges required.'
    });
  }
  next();
};

// Check if user is dealer
export const isDealer = (req, res, next) => {
  if (req.user.role !== 'DEALER') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Dealer privileges required.'
    });
  }
  next();
};

// Check if user is admin or dealer
export const isAdminOrDealer = (req, res, next) => {
  if (req.user.role !== 'ADMIN' && req.user.role !== 'DEALER') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Dealer privileges required.'
    });
  }
  next();
};

// Check if user is customer
export const isCustomer = (req, res, next) => {
  if (req.user.role !== 'CUSTOMER') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Customer privileges required.'
    });
  }
  next();
};
