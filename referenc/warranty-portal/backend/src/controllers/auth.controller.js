import prisma from '../config/database.js';
import { hashPassword, comparePassword } from '../utils/password.utils.js';
import { generateToken } from '../utils/jwt.utils.js';
import { generateOTP, storeOTP, verifyOTP, sendOTP, sendOTPDev } from '../services/otp.service.js';

// Register new user
export const register = async (req, res) => {
  try {
    const { email, password, name, role, mobileNumber, city } = req.body;

    // Validate required fields
    if (!password || !name) {
      return res.status(400).json({
        success: false,
        message: 'Password and name are required'
      });
    }

    const userRole = role || 'CUSTOMER';
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { mobileNumber, role: userRole }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this mobile number already exists'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: role || 'CUSTOMER',
        mobileNumber,
        city,
        state: req.body.state,
        pincode: req.body.pincode,
        status: 'ACTIVE'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        mobileNumber: true,
        city: true,
        state: true,
        pincode: true,
        status: true,
        createdAt: true
      }
    });

    // Generate token
    const token = generateToken(user.id, user.role);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        dealer: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or suspended'
      });
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate token
    const token = generateToken(user.id, user.role);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userWithoutPassword,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// Get current user
export const getCurrentUser = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },

      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        mobileNumber: true,
        city: true,
        state: true,
        pincode: true,
        status: true,
        createdAt: true,
        dealer: true
      }
    });

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user information',
      error: error.message
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { email, city, state, pincode, address } = req.body;
    const userId = req.user.id;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        email,
        city,
        state,
        pincode,
        address
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        mobileNumber: true,
        city: true,
        state: true,
        pincode: true,
        address: true,
        status: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
};
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    // Verify current password
    const isPasswordValid = await comparePassword(currentPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      error: error.message
    });
  }
};

// ============================================
// UNIFIED OTP LOGIN (All Roles - Mobile Number)
// ============================================

// Step 1: Request OTP for any role (Customer/Dealer/Admin)
export const requestOTP = async (req, res) => {
  try {
    const { mobileNumber, role } = req.body;

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required'
      });
    }

    if (!role || !['CUSTOMER', 'DEALER', 'ADMIN', 'MIS'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Valid role is required (CUSTOMER, DEALER, ADMIN, or MIS)'
      });
    }

    console.log(`🔍 Looking for ${role} with mobile: ${mobileNumber}`);

    let user;
    let dealerInfo = null;

    // For DEALER role, authenticate using dealer table
    if (role === 'DEALER') {
      const dealer = await prisma.dealer.findFirst({
        where: { mobileNumber },
        include: {
          user: true
        }
      });

      console.log(`🏪 Dealer found:`, dealer ? `Yes (Code: ${dealer.dealerCode}, Name: ${dealer.dealerName})` : 'No');

      if (!dealer) {
        return res.status(404).json({
          success: false,
          message: 'Dealer not found. Please contact admin.'
        });
      }

      if (dealer.status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          message: 'Dealer account is inactive or suspended'
        });
      }

      user = dealer.user;
      dealerInfo = dealer;

      if (!user || user.status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          message: 'Account is inactive or suspended'
        });
      }
    } else {
      // For CUSTOMER and ADMIN, use users table
      user = await prisma.user.findFirst({
        where: {
          mobileNumber,
          role: role
        }
      });

      console.log(`👤 User found:`, user ? `Yes (ID: ${user.id}, Name: ${user.name})` : 'No');

      if (!user) {
        // Also check if user exists with different role
        const userAnyRole = await prisma.user.findFirst({
          where: { mobileNumber }
        });

        if (userAnyRole) {
          console.log(`⚠️ User exists but with different role: ${userAnyRole.role}`);
          return res.status(404).json({
            success: false,
            message: `User found with role ${userAnyRole.role}. Please select the correct role tab.`
          });
        }

        return res.status(404).json({
          success: false,
          message: `${role === 'CUSTOMER' ? 'Customer not found. Please register first at warranty registration.' : 'Admin not found. Please contact system administrator.'}`
        });
      }

      if (user.status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          message: 'Account is inactive or suspended'
        });
      }
    }

    // Generate and store OTP
    const otp = generateOTP();
    storeOTP(mobileNumber, otp);

    // Send OTP via SMS
    const result = await sendOTP(mobileNumber, user.name, otp, 'login');

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP'
      });
    }

    res.json({
      success: true,
      message: 'OTP sent successfully to your mobile number',
      data: {
        mobileNumber,
        role,
        expiresIn: '15 minutes'
      }
    });
  } catch (error) {
    console.error('Request OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP',
      error: error.message
    });
  }
};

// Step 2: Verify OTP and login (any role)
export const verifyOTPLogin = async (req, res) => {
  try {
    const { mobileNumber, otp, role } = req.body;

    if (!mobileNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and OTP are required'
      });
    }

    if (!role || !['CUSTOMER', 'DEALER', 'ADMIN', 'MIS'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Valid role is required'
      });
    }

    // Verify OTP
    const otpResult = verifyOTP(mobileNumber, otp);

    if (!otpResult.success) {
      return res.status(401).json({
        success: false,
        message: otpResult.message
      });
    }

    // Get user details based on role
    let user;
    let dealerInfo = null;

    if (role === 'DEALER') {
      // For dealers, authenticate using dealer table
      const dealer = await prisma.dealer.findFirst({
        where: { mobileNumber },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              mobileNumber: true,
              city: true,
              status: true,
              createdAt: true
            }
          }
        }
      });

      if (!dealer) {
        return res.status(404).json({
          success: false,
          message: 'Dealer not found'
        });
      }

      if (dealer.status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          message: 'Dealer account is inactive or suspended'
        });
      }

      user = dealer.user;
      dealerInfo = {
        id: dealer.id,
        dealerCode: dealer.dealerCode,
        dealerName: dealer.dealerName,
        city: dealer.city,
        state: dealer.state,
        mobileNumber: dealer.mobileNumber
      };

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User account not found for this dealer'
        });
      }
    } else {
      // For customers and admins, use users table
      user = await prisma.user.findFirst({
        where: {
          mobileNumber,
          role: role
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          mobileNumber: true,
          city: true,
          state: true,
          pincode: true,
          status: true,
          createdAt: true
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    // Generate token
    const token = generateToken(user.id, user.role);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        dealer: dealerInfo,
        token
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// Request OTP for Registration (No user check)
export const requestRegistrationOTP = async (req, res) => {
  try {
    const { mobileNumber, name } = req.body;

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required'
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { mobileNumber }
    });

    // If user exists, that's fine, they might be re-registering warranty
    // We just want to verify the mobile number

    // Generate and store OTP
    const otp = generateOTP();
    storeOTP(mobileNumber, otp);

    // Send OTP via SMS
    const result = await sendOTP(mobileNumber, name || 'User', otp, 'registration');

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP'
      });
    }

    res.json({
      success: true,
      message: 'OTP sent successfully',
      data: {
        mobileNumber,
        expiresIn: '15 minutes'
      }
    });
  } catch (error) {
    console.error('Request Registration OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP',
      error: error.message
    });
  }
};

// Verify Registration OTP
export const verifyRegistrationOTP = async (req, res) => {
  try {
    const { mobileNumber, otp } = req.body;

    if (!mobileNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and OTP are required'
      });
    }

    // Verify OTP
    const otpResult = verifyOTP(mobileNumber, otp);

    if (!otpResult.success) {
      return res.status(401).json({
        success: false,
        message: otpResult.message
      });
    }

    res.json({
      success: true,
      message: 'Mobile number verified successfully'
    });
  } catch (error) {
    console.error('Verify Registration OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Verification failed',
      error: error.message
    });
  }
};

// ============================================
// CUSTOMER OTP LOGIN
// ============================================

// Step 1: Request OTP for customer login
export const customerRequestOTP = async (req, res) => {
  try {
    const { mobileNumber } = req.body;

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required'
      });
    }

    // Check if customer exists (registered via warranty registration)
    const customer = await prisma.user.findFirst({
      where: {
        mobileNumber,
        role: 'CUSTOMER'
      }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found. Please register first at warranty registration.'
      });
    }

    if (customer.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or suspended'
      });
    }

    // Generate and store OTP
    const otp = generateOTP();
    storeOTP(mobileNumber, otp);

    // Send OTP (using dev mode for now)
    const result = sendOTPDev(mobileNumber, customer.name, otp, 'login');

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP'
      });
    }

    res.json({
      success: true,
      message: 'OTP sent successfully to your mobile number',
      data: {
        mobileNumber,
        expiresIn: '15 minutes'
      }
    });
  } catch (error) {
    console.error('Customer request OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP',
      error: error.message
    });
  }
};

// Step 2: Verify OTP and login customer
export const customerVerifyOTP = async (req, res) => {
  try {
    const { mobileNumber, otp } = req.body;

    if (!mobileNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and OTP are required'
      });
    }

    // Verify OTP
    const otpResult = verifyOTP(mobileNumber, otp);

    if (!otpResult.success) {
      return res.status(401).json({
        success: false,
        message: otpResult.message
      });
    }

    // Get customer details
    const customer = await prisma.user.findFirst({
      where: {
        mobileNumber,
        role: 'CUSTOMER'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        mobileNumber: true,
        city: true,
        status: true,
        createdAt: true
      }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Generate token
    const token = generateToken(customer.id, customer.role);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: customer,
        token
      }
    });
  } catch (error) {
    console.error('Customer verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// ============================================
// DEALER LOGIN (Dealer Code + Password)
// ============================================

export const dealerLogin = async (req, res) => {
  try {
    const { dealerCode, password } = req.body;

    if (!dealerCode || !password) {
      return res.status(400).json({
        success: false,
        message: 'Dealer code and password are required'
      });
    }

    // Find dealer
    const dealer = await prisma.dealer.findUnique({
      where: { dealerCode },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            mobileNumber: true,
            status: true,
            createdAt: true,
            password: true
          }
        }
      }
    });

    if (!dealer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid dealer code or password'
      });
    }

    // Check dealer status
    if (dealer.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Dealer account is inactive or suspended'
      });
    }

    // Check user status
    if (dealer.user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or suspended'
      });
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, dealer.user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid dealer code or password'
      });
    }

    // Remove password from response
    const { password: _, ...userWithoutPassword } = dealer.user;

    // Generate token
    const token = generateToken(dealer.user.id, dealer.user.role);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userWithoutPassword,
        dealer: {
          id: dealer.id,
          dealerCode: dealer.dealerCode,
          dealerName: dealer.dealerName,
          city: dealer.city,
          state: dealer.state
        },
        token
      }
    });
  } catch (error) {
    console.error('Dealer login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// ============================================
// ADMIN OTP LOGIN
// ============================================

// Step 1: Request OTP for admin login
export const adminRequestOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if admin exists
    const admin = await prisma.user.findFirst({
      where: {
        email,
        role: 'ADMIN'
      }
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found. Please contact system administrator.'
      });
    }

    if (admin.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or suspended'
      });
    }

    if (!admin.mobileNumber) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number not configured for this admin account'
      });
    }

    // Generate and store OTP
    const otp = generateOTP();
    storeOTP(email, otp);

    // Send OTP (using dev mode for now)
    const result = sendOTPDev(admin.mobileNumber, admin.name, otp, 'admin login');

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP'
      });
    }

    res.json({
      success: true,
      message: 'OTP sent successfully to registered mobile number',
      data: {
        email,
        mobileNumber: admin.mobileNumber.replace(/.(?=.{4})/g, '*'), // Mask mobile number
        expiresIn: '15 minutes'
      }
    });
  } catch (error) {
    console.error('Admin request OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP',
      error: error.message
    });
  }
};

// Step 2: Verify OTP and login admin
export const adminVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required'
      });
    }

    // Verify OTP
    const otpResult = verifyOTP(email, otp);

    if (!otpResult.success) {
      return res.status(401).json({
        success: false,
        message: otpResult.message
      });
    }

    // Get admin details
    const admin = await prisma.user.findFirst({
      where: {
        email,
        role: 'ADMIN'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        mobileNumber: true,
        city: true,
        status: true,
        createdAt: true
      }
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    // Generate token
    const token = generateToken(admin.id, admin.role);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: admin,
        token
      }
    });
  } catch (error) {
    console.error('Admin verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};
