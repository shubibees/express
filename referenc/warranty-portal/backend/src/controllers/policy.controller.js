import prisma from '../config/database.js';

// Get all warranty policies
export const getAllPolicies = async (req, res) => {
  try {
    const { productId, status, search } = req.query;

    // Build filter object
    const where = {};
    
    if (productId && productId !== 'all') {
      where.productId = productId;
    }
    
    if (status && status !== 'all') {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { policyNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const policies = await prisma.warrantyPolicy.findMany({
      where,
      include: {
        product: true,
        _count: {
          select: {
            warranties: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Auto-update policy status based on dates
    const today = new Date();
    const updatedPolicies = await Promise.all(
      policies.map(async (policy) => {
        const validFrom = new Date(policy.validFrom);
        const validTo = new Date(policy.validTo);
        
        let newStatus = policy.status;
        
        if (today < validFrom) {
          newStatus = 'UPCOMING';
        } else if (today > validTo) {
          newStatus = 'EXPIRED';
        } else {
          newStatus = 'ACTIVE';
        }
        
        // Update if status changed
        if (newStatus !== policy.status) {
          return await prisma.warrantyPolicy.update({
            where: { id: policy.id },
            data: { status: newStatus },
            include: {
              product: true,
              _count: {
                select: {
                  warranties: true
                }
              }
            }
          });
        }
        
        return policy;
      })
    );

    res.json({
      success: true,
      data: updatedPolicies,
      count: updatedPolicies.length
    });
  } catch (error) {
    console.error('Get policies error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policies',
      error: error.message
    });
  }
};

// Get policies by product ID
export const getPoliciesByProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const policies = await prisma.warrantyPolicy.findMany({
      where: { productId },
      include: {
        product: true,
        _count: {
          select: {
            warranties: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: policies,
      count: policies.length
    });
  } catch (error) {
    console.error('Get policies by product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policies',
      error: error.message
    });
  }
};

// Get single policy by ID
export const getPolicyById = async (req, res) => {
  try {
    const { id } = req.params;

    const policy = await prisma.warrantyPolicy.findUnique({
      where: { id },
      include: {
        product: true,
        _count: {
          select: {
            warranties: true
          }
        }
      }
    });

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }

    res.json({
      success: true,
      data: policy
    });
  } catch (error) {
    console.error('Get policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policy',
      error: error.message
    });
  }
};

// Create new warranty policy
export const createPolicy = async (req, res) => {
  try {
    const {
      policyNumber,
      productId,
      warrantyYears,
      validFrom,
      validTo,
      description
    } = req.body;

    // Validate required fields
    if (!policyNumber || !productId || !warrantyYears || !validFrom || !validTo) {
      return res.status(400).json({
        success: false,
        message: 'Policy number, product, warranty years, valid from, and valid to are required'
      });
    }

    // Check if policy number already exists
    const existingPolicy = await prisma.warrantyPolicy.findUnique({
      where: { policyNumber }
    });

    if (existingPolicy) {
      return res.status(400).json({
        success: false,
        message: 'Policy number already exists'
      });
    }

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Validate dates
    const fromDate = new Date(validFrom);
    const toDate = new Date(validTo);
    const today = new Date();

    if (fromDate >= toDate) {
      return res.status(400).json({
        success: false,
        message: 'Valid To date must be after Valid From date'
      });
    }

    // Determine status based on dates
    let status = 'ACTIVE';
    if (today < fromDate) {
      status = 'UPCOMING';
    } else if (today > toDate) {
      status = 'EXPIRED';
    }

    // Create policy
    const policy = await prisma.warrantyPolicy.create({
      data: {
        policyNumber,
        productId,
        warrantyYears: parseInt(warrantyYears),
        validFrom: new Date(validFrom),
        validTo: new Date(validTo),
        status,
        description
      },
      include: {
        product: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Warranty policy created successfully',
      data: policy
    });
  } catch (error) {
    console.error('Create policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create policy',
      error: error.message
    });
  }
};

// Update warranty policy
export const updatePolicy = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      policyNumber,
      productId,
      warrantyYears,
      validFrom,
      validTo,
      status,
      description
    } = req.body;

    // Check if policy exists
    const existingPolicy = await prisma.warrantyPolicy.findUnique({
      where: { id }
    });

    if (!existingPolicy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }

    // If policyNumber is being changed, check if new number already exists
    if (policyNumber && policyNumber !== existingPolicy.policyNumber) {
      const numberExists = await prisma.warrantyPolicy.findUnique({
        where: { policyNumber }
      });

      if (numberExists) {
        return res.status(400).json({
          success: false,
          message: 'Policy number already exists'
        });
      }
    }

    // If productId is being changed, check if product exists
    if (productId && productId !== existingPolicy.productId) {
      const product = await prisma.product.findUnique({
        where: { id: productId }
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }
    }

    // Validate dates if being updated
    if (validFrom && validTo) {
      const fromDate = new Date(validFrom);
      const toDate = new Date(validTo);

      if (fromDate >= toDate) {
        return res.status(400).json({
          success: false,
          message: 'Valid To date must be after Valid From date'
        });
      }
    }

    // Update policy
    const policy = await prisma.warrantyPolicy.update({
      where: { id },
      data: {
        ...(policyNumber && { policyNumber }),
        ...(productId && { productId }),
        ...(warrantyYears && { warrantyYears: parseInt(warrantyYears) }),
        ...(validFrom && { validFrom: new Date(validFrom) }),
        ...(validTo && { validTo: new Date(validTo) }),
        ...(status && { status }),
        ...(description !== undefined && { description })
      },
      include: {
        product: true
      }
    });

    res.json({
      success: true,
      message: 'Policy updated successfully',
      data: policy
    });
  } catch (error) {
    console.error('Update policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update policy',
      error: error.message
    });
  }
};

// Delete warranty policy
export const deletePolicy = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if policy exists
    const policy = await prisma.warrantyPolicy.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            warranties: true
          }
        }
      }
    });

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }

    // Check if policy has warranties
    if (policy._count.warranties > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete policy. It has ${policy._count.warranties} associated warranties. Please expire the policy instead.`
      });
    }

    // Delete policy
    await prisma.warrantyPolicy.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Policy deleted successfully'
    });
  } catch (error) {
    console.error('Delete policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete policy',
      error: error.message
    });
  }
};

// Get active policies for a product
export const getActivePoliciesByProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const policies = await prisma.warrantyPolicy.findMany({
      where: {
        productId,
        status: 'ACTIVE'
      },
      include: {
        product: true
      },
      orderBy: { warrantyYears: 'desc' }
    });

    res.json({
      success: true,
      data: policies,
      count: policies.length
    });
  } catch (error) {
    console.error('Get active policies error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active policies',
      error: error.message
    });
  }
};

// Get policy statistics
export const getPolicyStatistics = async (req, res) => {
  try {
    const totalPolicies = await prisma.warrantyPolicy.count();
    const activePolicies = await prisma.warrantyPolicy.count({
      where: { status: 'ACTIVE' }
    });
    const expiredPolicies = await prisma.warrantyPolicy.count({
      where: { status: 'EXPIRED' }
    });
    const upcomingPolicies = await prisma.warrantyPolicy.count({
      where: { status: 'UPCOMING' }
    });

    // Get policies by product category
    const policiesByCategory = await prisma.product.groupBy({
      by: ['category'],
      _count: {
        id: true
      }
    });

    res.json({
      success: true,
      data: {
        total: totalPolicies,
        active: activePolicies,
        expired: expiredPolicies,
        upcoming: upcomingPolicies,
        byCategory: policiesByCategory
      }
    });
  } catch (error) {
    console.error('Get policy statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policy statistics',
      error: error.message
    });
  }
};
