import prisma from '../config/database.js';
import { hashPassword } from '../utils/password.utils.js';

// Get all dealers
export const getAllDealers = async (req, res) => {
  try {
    const { status, search, state, city } = req.query;

    const where = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (state && state !== 'all') {
      where.state = state;
    }

    if (city && city !== 'all') {
      where.city = city;
    }

    if (search) {
      where.OR = [
        { dealerCode: { contains: search, mode: 'insensitive' } },
        { dealerName: { contains: search, mode: 'insensitive' } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { mobileNumber: { contains: search, mode: 'insensitive' } }
      ];
    }

    const dealers = await prisma.dealer.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true
          }
        },
        _count: {
          select: {
            warranties: true
          }
        }
      },
      orderBy: { addedDate: 'desc' }
    });

    res.json({
      success: true,
      data: dealers,
      count: dealers.length
    });
  } catch (error) {
    console.error('Get dealers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dealers',
      error: error.message
    });
  }
};

// Get dealer by ID
export const getDealerById = async (req, res) => {
  try {
    const { id } = req.params;

    const dealer = await prisma.dealer.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true
          }
        },
        _count: {
          select: {
            warranties: true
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

    res.json({
      success: true,
      data: dealer
    });
  } catch (error) {
    console.error('Get dealer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dealer',
      error: error.message
    });
  }
};

// Create new dealer
export const createDealer = async (req, res) => {
  try {
    const {
      dealerCode,
      dealerName,
      contactPerson,
      email,
      mobileNumber,
      alternateNumber,
      address,
      city,
      state,
      pincode,
      gstNumber,
      panNumber,
      password,
      status
    } = req.body;

    // Validate required fields
    if (!dealerCode || !dealerName || !contactPerson || !email || !mobileNumber || !password) {
      return res.status(400).json({
        success: false,
        message: 'Dealer code, name, contact person, email, mobile number, and password are required'
      });
    }

    // Check if dealer code already exists
    const existingDealer = await prisma.dealer.findUnique({
      where: { dealerCode }
    });

    if (existingDealer) {
      return res.status(400).json({
        success: false,
        message: 'Dealer code already exists'
      });
    }

    // Check if dealer with same mobile number already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        mobileNumber,
        role: 'DEALER'
      }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Dealer with this mobile number already exists'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user and dealer in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name: contactPerson,
          role: 'DEALER',
          status: status || 'ACTIVE'
        }
      });

      // Create dealer
      const dealer = await tx.dealer.create({
        data: {
          userId: user.id,
          dealerCode,
          dealerName,
          contactPerson,
          email,
          mobileNumber,
          address,
          city,
          state,
          pincode,
          status: status || 'ACTIVE'
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              status: true
            }
          }
        }
      });

      return dealer;
    });

    res.status(201).json({
      success: true,
      message: 'Dealer created successfully',
      data: result
    });
  } catch (error) {
    console.error('Create dealer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create dealer',
      error: error.message
    });
  }
};

// Update dealer
export const updateDealer = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      dealerCode,
      dealerName,
      contactPerson,
      email,
      mobileNumber,
      alternateNumber,
      address,
      city,
      state,
      pincode,
      gstNumber,
      panNumber,
      status
    } = req.body;

    // Check if dealer exists
    const existingDealer = await prisma.dealer.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!existingDealer) {
      return res.status(404).json({
        success: false,
        message: 'Dealer not found'
      });
    }

    // If dealerCode is being changed, check if new code already exists
    if (dealerCode && dealerCode !== existingDealer.dealerCode) {
      const codeExists = await prisma.dealer.findUnique({
        where: { dealerCode }
      });

      if (codeExists) {
        return res.status(400).json({
          success: false,
          message: 'Dealer code already exists'
        });
      }
    }

    // If mobile number is being changed, check if new mobile number already exists
    if (mobileNumber && mobileNumber !== existingDealer.mobileNumber) {
      const mobileExists = await prisma.user.findFirst({
        where: {
          mobileNumber,
          role: 'DEALER',
          NOT: {
            id: existingDealer.userId
          }
        }
      });

      if (mobileExists) {
        return res.status(400).json({
          success: false,
          message: 'Dealer with this mobile number already exists'
        });
      }
    }

    // Update dealer and user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update user if email or status changed
      if (email || status || contactPerson) {
        await tx.user.update({
          where: { id: existingDealer.userId },
          data: {
            ...(email && { email }),
            ...(contactPerson && { name: contactPerson }),
            ...(status && { status })
          }
        });
      }

      // Update dealer
      const dealer = await tx.dealer.update({
        where: { id },
        data: {
          ...(dealerCode && { dealerCode }),
          ...(dealerName && { dealerName }),
          ...(contactPerson && { contactPerson }),
          ...(email && { email }),
          ...(mobileNumber && { mobileNumber }),
          ...(address && { address }),
          ...(city && { city }),
          ...(state && { state }),
          ...(pincode && { pincode }),
          ...(status && { status })
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              status: true
            }
          }
        }
      });

      return dealer;
    });

    res.json({
      success: true,
      message: 'Dealer updated successfully',
      data: result
    });
  } catch (error) {
    console.error('Update dealer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update dealer',
      error: error.message
    });
  }
};

// Delete dealer
export const deleteDealer = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if dealer exists
    const dealer = await prisma.dealer.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            warranties: true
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

    // Check if dealer has warranties
    if (dealer._count.warranties > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete dealer. They have ${dealer._count.warranties} associated warranties. Please deactivate instead.`
      });
    }

    // Delete dealer and user in a transaction
    await prisma.$transaction(async (tx) => {
      await tx.dealer.delete({
        where: { id }
      });

      await tx.user.delete({
        where: { id: dealer.userId }
      });
    });

    res.json({
      success: true,
      message: 'Dealer deleted successfully'
    });
  } catch (error) {
    console.error('Delete dealer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete dealer',
      error: error.message
    });
  }
};

// Toggle dealer status
export const toggleDealerStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const dealer = await prisma.dealer.findUnique({
      where: { id }
    });

    if (!dealer) {
      return res.status(404).json({
        success: false,
        message: 'Dealer not found'
      });
    }

    const newStatus = dealer.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    // Update dealer and user status
    const result = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: dealer.userId },
        data: { status: newStatus }
      });

      return await tx.dealer.update({
        where: { id },
        data: { status: newStatus },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              status: true
            }
          }
        }
      });
    });

    res.json({
      success: true,
      message: `Dealer ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully`,
      data: result
    });
  } catch (error) {
    console.error('Toggle dealer status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle dealer status',
      error: error.message
    });
  }
};

// Get dealer statistics
export const getDealerStatistics = async (req, res) => {
  try {
    const totalDealers = await prisma.dealer.count();
    const activeDealers = await prisma.dealer.count({
      where: { status: 'ACTIVE' }
    });
    const inactiveDealers = await prisma.dealer.count({
      where: { status: 'INACTIVE' }
    });

    // Get dealers by state
    const dealersByState = await prisma.dealer.groupBy({
      by: ['state'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      }
    });

    res.json({
      success: true,
      data: {
        total: totalDealers,
        active: activeDealers,
        inactive: inactiveDealers,
        byState: dealersByState
      }
    });
  } catch (error) {
    console.error('Get dealer statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dealer statistics',
      error: error.message
    });
  }
};
