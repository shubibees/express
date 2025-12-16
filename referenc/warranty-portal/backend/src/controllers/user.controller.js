import prisma from '../config/database.js';
import { hashPassword } from '../utils/password.utils.js';

// Get all users
export const getAllUsers = async (req, res) => {
  try {
    const { role, status, search } = req.query;

    const where = {};

    if (role && role !== 'all') {
      where.role = role;
    }

    if (status && status !== 'all') {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        mobileNumber: true,
        city: true,
        dealer: {
          select: {
            id: true,
            dealerCode: true,
            dealerName: true,
            mobileNumber: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
};

// Get user by ID
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        mobileNumber: true,
        city: true,
        dealer: {
          select: {
            id: true,
            dealerCode: true,
            dealerName: true,
            contactPerson: true,
            mobileNumber: true,
            email: true,
            city: true,
            state: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
      error: error.message
    });
  }
};

// Create new user
export const createUser = async (req, res) => {
  try {
    const { email, password, name, role, status, mobileNumber, city, state, pincode } = req.body;

    // Validate required fields
    if (!email || !password || !name || !role) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, name, and role are required'
      });
    }

    // Validate role
    const validRoles = ['ADMIN', 'DEALER', 'CUSTOMER','MIS'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be ADMIN, DEALER, or CUSTOMER'
      });
    }

    // Check if user with same mobile number and role already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        mobileNumber,
        role
      }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this mobile number and role already exists'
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
        role,
        status: status || 'ACTIVE',
        mobileNumber,
        city,
        state,
        pincode
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        mobileNumber: true,
        city: true,
        state: true,
        pincode: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      error: error.message
    });
  }
};

// Update user
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, name, role, status, password, mobileNumber, city, state, pincode } = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // If mobile number or role is being changed, check for conflicts
    if ((mobileNumber && mobileNumber !== existingUser.mobileNumber) || (role && role !== existingUser.role)) {
      const conflictUser = await prisma.user.findFirst({
        where: {
          mobileNumber: mobileNumber || existingUser.mobileNumber,
          role: role || existingUser.role,
          NOT: {
            id: id
          }
        }
      });

      if (conflictUser) {
        return res.status(400).json({
          success: false,
          message: 'User with this mobile number and role already exists'
        });
      }
    }

    // Validate role if provided
    if (role) {
      const validRoles = ['ADMIN', 'DEALER', 'CUSTOMER'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role. Must be ADMIN, DEALER, or CUSTOMER'
        });
      }
    }

    // Prepare update data
    const updateData = {
      ...(email && { email }),
      ...(name && { name }),
      ...(role && { role }),
      ...(status && { status }),
      ...(mobileNumber && { mobileNumber }),
      ...(city && { city }),
      ...(state && { state }),
      ...(pincode && { pincode })
    };

    // Hash password if provided
    if (password) {
      updateData.password = await hashPassword(password);
    }

    // Update user
    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        mobileNumber: true,
        city: true,
        state: true,
        pincode: true
      }
    });

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: error.message
    });
  }
};

// Delete user
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        dealer: {
          include: {
            _count: {
              select: {
                warranties: true
              }
            }
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deleting admin users
    if (user.role === 'ADMIN') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete admin users'
      });
    }

    // Check if dealer has warranties
    if (user.dealer && user.dealer._count.warranties > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete user. Associated dealer has ${user.dealer._count.warranties} warranties. Please deactivate instead.`
      });
    }

    // Delete user (and dealer if exists, due to cascade)
    await prisma.user.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
};

// Toggle user status
export const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deactivating admin users
    if (user.role === 'ADMIN' && user.status === 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate admin users'
      });
    }

    const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    // Update user and dealer status if dealer exists
    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: { status: newStatus },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true
        }
      });

      // Update dealer status if user is a dealer
      if (user.role === 'DEALER') {
        await tx.dealer.updateMany({
          where: { userId: id },
          data: { status: newStatus }
        });
      }

      return updatedUser;
    });

    res.json({
      success: true,
      message: `User ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully`,
      data: result
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle user status',
      error: error.message
    });
  }
};

// Get user statistics
export const getUserStatistics = async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const adminUsers = await prisma.user.count({
      where: { role: 'ADMIN' }
    });
    const dealerUsers = await prisma.user.count({
      where: { role: 'DEALER' }
    });
    const customerUsers = await prisma.user.count({
      where: { role: 'CUSTOMER' }
    });
    const activeUsers = await prisma.user.count({
      where: { status: 'ACTIVE' }
    });
    const inactiveUsers = await prisma.user.count({
      where: { status: 'INACTIVE' }
    });

    res.json({
      success: true,
      data: {
        total: totalUsers,
        byRole: {
          admin: adminUsers,
          dealer: dealerUsers,
          customer: customerUsers
        },
        byStatus: {
          active: activeUsers,
          inactive: inactiveUsers
        }
      }
    });
  } catch (error) {
    console.error('Get user statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics',
      error: error.message
    });
  }
};
