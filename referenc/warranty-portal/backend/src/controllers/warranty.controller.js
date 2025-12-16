import prisma from '../config/database.js';
import { hashPassword } from '../utils/password.utils.js';

// Get warranties for the logged-in customer
export const getCustomerWarranties = async (req, res) => {
  try {
    const { mobileNumber } = req.user;

    // if (!mobileNumber) {
    //   return res.status(400).json({
    //     success: false,
    //     message: 'User mobile number not found'
    //   });
    // }

    // Fetch warranties where userId matches (more reliable than mobile number)
    console.log('Fetching warranties for userId:', req.user.id);
    const warranties = await prisma.warranty.findMany({
      where: {
        userId: req.user.id
      },
      include: {
        products: {
          include: {
            product: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    console.log('Found warranties:', warranties.length);

    res.json({
      success: true,
      data: warranties
    });
  } catch (error) {
    console.error('Get customer warranties error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch warranties',
      error: error.message
    });
  }
};

// Create new warranty (Customer)
export const createWarranty = async (req, res) => {
  try {
    const {
      invoiceNumber,
      invoiceDate,
      products, // Now expecting an array of {productId, quantity}
      dealerName,
      dealerCode,
      customerName,
      mobileNumber, // Matches frontend
      email,
      city,
      state,
      pincode,
      address,
      invoiceAmount,
      invoiceImages,
      dealerId
    } = req.body;

    console.log('Create Warranty Request Body:', JSON.stringify(req.body, null, 2));
    console.log('Invoice Images received:', invoiceImages);
    console.log('Products received:', products);

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required'
      });
    }

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one product is required'
      });
    }

    // If dealerName is provided but dealerId/dealerCode are missing, try to find the dealer
    let resolvedDealerId = dealerId;
    let resolvedDealerCode = dealerCode;

    if (dealerName && !dealerId) {
      const dealer = await prisma.dealer.findFirst({
        where: { dealerName: dealerName }
      });

      if (dealer) {
        resolvedDealerId = dealer.id;
        resolvedDealerCode = dealer.dealerCode;
      }
    }

    // Find user to link warranty
    // Try finding by mobile number first, preferring CUSTOMER role
    let user = await prisma.user.findFirst({
      where: {
        mobileNumber: mobileNumber,
        role: 'CUSTOMER'
      }
    });

    // If not found by mobile + role, try just mobile (fallback, though unlikely to be desired if we strictly want CUSTOMER)
    if (!user) {
      user = await prisma.user.findFirst({
        where: { mobileNumber: mobileNumber, role: 'CUSTOMER' }
      });
    }

    // If not found, try finding by email
    if (!user && email) {
      user = await prisma.user.findFirst({
        where: {
          email: email,
          role: 'CUSTOMER'
        }
      });
    }

    if (!user) {
      // Auto-register user if not found
      try {
        const tempPassword = `temp${mobileNumber}`;
        const hashedPassword = await hashPassword(tempPassword);

        user = await prisma.user.create({
          data: {
            email: email || `${mobileNumber}@customer.centuryply.com`,
            password: hashedPassword,
            name: customerName || 'Customer',
            role: 'CUSTOMER',
            mobileNumber: mobileNumber,
            city: city || state,
            status: 'ACTIVE'
          }
        });
      } catch (regError) {
        console.error('Auto-registration failed:', regError);
        return res.status(400).json({
          success: false,
          message: 'User registration failed. Please try registering manually.',
          error: regError.message
        });
      }
    }

    // Fetch all products to get their details
    const productIds = products.map(p => p.productId);
    const productRecords = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { category: true }
    });

    if (productRecords.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more products not found in system'
      });
    }

    // Helper function to find applicable policy for a product based on invoice date
    const findApplicablePolicy = async (productId, invoiceDate) => {
      const policy = await prisma.warrantyPolicy.findFirst({
        where: {
          productId: productId,
          status: 'ACTIVE',
          validFrom: { lte: new Date(invoiceDate) },
          validTo: { gte: new Date(invoiceDate) }
        },
        orderBy: { createdAt: 'desc' } // Use latest policy if multiple match
      });
      return policy;
    };

    // Helper function to calculate expiry date
    const calculateExpiryDate = (invoiceDate, warrantyYears) => {
      if (warrantyYears === 0) return null;
      const expiry = new Date(invoiceDate);
      expiry.setFullYear(expiry.getFullYear() + warrantyYears);
      return expiry;
    };

    // Find policies and prepare product data
    const productsData = await Promise.all(products.map(async (item) => {
      const productRecord = productRecords.find(p => p.id === item.productId);
      const policy = await findApplicablePolicy(item.productId, invoiceDate);

      const warrantyYears = policy ? policy.warrantyYears : 0;
      const expiryDate = calculateExpiryDate(invoiceDate, warrantyYears);

      return {
        productId: item.productId,
        productName: productRecord.name,
        productCategory: productRecord.category.name,
        quantity: parseInt(item.quantity) || 1,
        warrantyYears: warrantyYears,
        expiryDate: expiryDate
      };
    }));

    // Generate Warranty Number
    const warrantyNumber = `WRN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Calculate max warranty period and expiry date from products
    let maxWarrantyPeriod = 0;
    let maxExpiryDate = null;

    productsData.forEach(p => {
      if (p.warrantyPeriod > maxWarrantyPeriod) {
        maxWarrantyPeriod = p.warrantyPeriod;
        maxExpiryDate = p.expiryDate;
      }
    });

    const warranty = await prisma.warranty.create({
      data: {
        warrantyNumber,
        invoiceNumber,
        invoiceDate: new Date(invoiceDate),
        dealerName,
        dealerCode: resolvedDealerCode,
        dealerId: resolvedDealerId, // If available
        customerName,
        mobileNumber,
        email,
        city,
        state,
        pincode,
        address,
        invoiceAmount: parseFloat(invoiceAmount),
        invoiceImages,
        status: 'PENDING',
        status: 'PENDING',
        userType: await (async () => {
          if (req.user?.role === 'DEALER' || req.user?.role === 'dealer') return 'DEALER';

          // Fallback: Check if user is linked to a dealer account
          const linkedDealer = req.user?.id ? await prisma.dealer.findUnique({
            where: { userId: req.user.id }
          }) : null;

          if (linkedDealer) {
            // If linked to a dealer, ensure we use that dealer's details
            if (!resolvedDealerCode) resolvedDealerCode = linkedDealer.dealerCode;
            if (!resolvedDealerId) resolvedDealerId = linkedDealer.id;
            return 'DEALER';
          }

          return 'CUSTOMER';
        })(),
        userId: user.id,
        submittedDate: new Date(),
        warrantyPeriod: maxWarrantyPeriod,
        expiryDate: maxExpiryDate,
        products: {
          create: productsData
        }
      },
      include: {
        products: {
          include: {
            product: true,
            policy: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Warranty registered successfully',
      data: warranty
    });
  } catch (error) {
    console.error('Create warranty error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register warranty',
      error: error.message
    });
  }
};

// Get warranties for a specific dealer
export const getDealerWarranties = async (req, res) => {
  try {
    const { dealerCode } = req.params;

    const warranties = await prisma.warranty.findMany({
      where: {
        OR: [
          { dealerCode: dealerCode },
          { dealer: { dealerCode: dealerCode } }
        ]
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            mobileNumber: true
          }
        },
        dealer: true,
        products: {
          include: {
            product: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.status(200).json({
      success: true,
      count: warranties.length,
      data: warranties
    });
  } catch (error) {
    console.error('Error fetching dealer warranties:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch warranties'
    });
  }
};

// Get all warranties (Admin)
export const getAllWarranties = async (req, res) => {
  try {
    const warranties = await prisma.warranty.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true,
            mobileNumber: true
          }
        },
        // dealer: true, // Removed as per revert request
        products: {
          include: {
            product: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      data: warranties
    });
  } catch (error) {
    console.error('Get all warranties error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch warranties',
      error: error.message
    });
  }
};

// Update warranty status (Admin)
export const updateWarrantyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason, warrantyPeriod } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be APPROVED or REJECTED'
      });
    }

    const warranty = await prisma.warranty.findUnique({
      where: { id }
    });

    if (!warranty) {
      return res.status(404).json({
        success: false,
        message: 'Warranty not found'
      });
    }

    const updateData = {
      status,
      validatedBy: req.user.email,
      validatedDate: new Date()
    };

    if (status === 'APPROVED') {
      updateData.certificateNumber = `CERT-${warranty.warrantyNumber}`;

      // Calculate expiry date
      const period = warrantyPeriod || warranty.warrantyPeriod || 25; // Default 25 years if not specified
      const invoiceDate = new Date(warranty.invoiceDate);
      const expiryDate = new Date(invoiceDate);
      expiryDate.setFullYear(expiryDate.getFullYear() + period);

      updateData.expiryDate = expiryDate;
      updateData.warrantyPeriod = period;
    } else if (status === 'REJECTED') {
      updateData.rejectionReason = rejectionReason;
    }

    const updatedWarranty = await prisma.warranty.update({
      where: { id },
      data: updateData
    });

    // Create activity log
    await prisma.activityLog.create({
      data: {
        logNumber: `LOG-${Date.now()}`,
        entityId: id,
        entityType: 'WARRANTY',
        changeType: status === 'APPROVED' ? 'Warranty Approved' : 'Warranty Rejected',
        actionTaken: status === 'APPROVED'
          ? `Warranty ${warranty.warrantyNumber} approved`
          : `Warranty ${warranty.warrantyNumber} rejected. Reason: ${rejectionReason}`,
        userId: req.user.id,
        predictiveInsights: status === 'APPROVED'
          ? 'Customer satisfaction likely increased'
          : 'Customer may resubmit or contact support'
      }
    });

    res.json({
      success: true,
      message: `Warranty ${status.toLowerCase()} successfully`,
      data: updatedWarranty
    });
  } catch (error) {
    console.error('Update warranty status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update warranty status',
      error: error.message
    });
  }
};

// Get warranty by ID or Warranty Number
export const getWarrantyById = async (req, res) => {
  try {
    const { id } = req.params;

    console.log("req.user", req.user);
    console.log("id", id);

    // Try finding by UUID first (if it looks like one)
    let warranty = null;
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id);

    if (isUuid) {
      warranty = await prisma.warranty.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              name: true,
              email: true,
              mobileNumber: true
            }
          },
          products: {
            include: {
              product: true
            }
          }
        }
      });
    }

    // If not found or not UUID, try finding by warranty number
    if (!warranty) {
      warranty = await prisma.warranty.findUnique({
        where: { warrantyNumber: id },
        include: {
          user: {
            select: {
              name: true,
              email: true,
              mobileNumber: true,
              role: true,
            }
          },
          products: {
            include: {
              product: true
            }
          }
        }
      });
    }

    if (!warranty) {
      return res.status(404).json({
        success: false,
        message: 'Warranty not found'
      });
    }

    // Check if user is authorized to view this warranty
    // Admin can view all
    // Customer can view their own
    // Dealer can view warranties they created (checked by dealerCode)

    const userRole = req.user.role;
    const userId = req.user.id;

    if (userRole === 'CUSTOMER' && warranty.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this warranty'
      });
    }

    // For dealers, we check if the warranty has the dealer's code
    if (userRole === 'DEALER') {
      // We need to fetch dealer code for the current user
      const dealer = await prisma.dealer.findUnique({
        where: { email: req.user.email }
      });

      if (!dealer || (warranty.dealerCode !== dealer.dealerCode && warranty.dealerId !== dealer.id)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view this warranty'
        });
      }
    }

    res.json({
      success: true,
      data: warranty
    });
  } catch (error) {
    console.error('Get warranty by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch warranty details',
      error: error.message
    });
  }
};
