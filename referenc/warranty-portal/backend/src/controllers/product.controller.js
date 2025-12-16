import prisma from '../config/database.js';

// Get all products
export const getAllProducts = async (req, res) => {
  try {
    const { category, status, search } = req.query;

    // Build filter object
    const where = {};

    if (category && category !== 'all') {
      // Check if category is a UUID (new system) or code (legacy/enum)
      // If it's a code, we might need to look up the ID or join
      // For now, assume frontend sends ID or we filter by category relation
      where.category = {
        id: category
      };
    }

    if (status && status !== 'all') {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { productCode: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { name: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        policies: {
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            warrantyProducts: true,
            policies: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: products,
      count: products.length
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: error.message
    });
  }
};

// Get single product by ID
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        policies: {
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            warrantyProducts: true,
            policies: true
          }
        }
      }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product',
      error: error.message
    });
  }
};

// Create new product
export const createProduct = async (req, res) => {
  try {
    const {
      productCode,
      categoryId,
      name,
      warrantyYears,
      policyNumber,
      description,
      status
    } = req.body;

    // Validate required fields
    if (!productCode || !categoryId || !name || !warrantyYears) {
      return res.status(400).json({
        success: false,
        message: 'Product code, category, name, and warranty years are required'
      });
    }

    // Check if product code already exists
    const existingProduct = await prisma.product.findUnique({
      where: { productCode }
    });

    if (existingProduct) {
      return res.status(400).json({
        success: false,
        message: 'Product with this code already exists'
      });
    }

    // Verify category exists
    const categoryExists = await prisma.productCategory.findUnique({
      where: { id: categoryId }
    });

    if (!categoryExists) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    // Create product
    const product = await prisma.product.create({
      data: {
        productCode,
        categoryId,
        name,
        warrantyYears: parseInt(warrantyYears),
        policyNumber,
        description,
        status: status || 'ACTIVE'
      },
      include: {
        category: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create product',
      error: error.message
    });
  }
};

// Update product
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      productCode,
      categoryId,
      name,
      warrantyYears,
      policyNumber,
      description,
      status
    } = req.body;

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id }
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // If productCode is being changed, check if new code already exists
    if (productCode && productCode !== existingProduct.productCode) {
      const codeExists = await prisma.product.findUnique({
        where: { productCode }
      });

      if (codeExists) {
        return res.status(400).json({
          success: false,
          message: 'Product code already exists'
        });
      }
    }

    // If categoryId is being changed, verify it exists
    if (categoryId && categoryId !== existingProduct.categoryId) {
      const categoryExists = await prisma.productCategory.findUnique({
        where: { id: categoryId }
      });

      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          message: 'Invalid category ID'
        });
      }
    }

    // Update product
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(productCode && { productCode }),
        ...(categoryId && { categoryId }),
        ...(name && { name }),
        ...(warrantyYears && { warrantyYears: parseInt(warrantyYears) }),
        ...(policyNumber !== undefined && { policyNumber }),
        ...(description !== undefined && { description }),
        ...(status && { status })
      },
      include: {
        category: true
      }
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: product
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message
    });
  }
};

// Delete product
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            warrantyProducts: true,
            policies: true
          }
        }
      }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if product has warranties
    if (product._count.warrantyProducts > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete product. It has ${product._count.warrantyProducts} associated warranties. Please deactivate instead.`
      });
    }

    // Delete product (will cascade delete policies)
    await prisma.product.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: error.message
    });
  }
};

// Toggle product status
export const toggleProductStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const newStatus = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: { status: newStatus },
      include: {
        category: true
      }
    });

    res.json({
      success: true,
      message: `Product ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully`,
      data: updatedProduct
    });
  } catch (error) {
    console.error('Toggle product status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle product status',
      error: error.message
    });
  }
};

// Get product categories (Now fetches from DB)
export const getProductCategories = async (req, res) => {
  try {
    const categories = await prisma.productCategory.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { name: 'asc' }
    });

    // Map to simple array of names if needed for backward compatibility, 
    // but better to return full objects. 
    // The frontend expects an array of strings currently.
    // Let's return objects but also support legacy format if query param set?
    // Or just return objects and update frontend.

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
};

// Duplicate product
export const duplicateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Generate new product code
    const timestamp = Date.now().toString().slice(-6);
    const newProductCode = `${product.productCode}-COPY-${timestamp}`;

    const duplicatedProduct = await prisma.product.create({
      data: {
        productCode: newProductCode,
        categoryId: product.categoryId,
        name: `${product.name} (Copy)`,
        warrantyYears: product.warrantyYears,
        policyNumber: product.policyNumber,
        description: product.description,
        status: 'INACTIVE' // Set as inactive by default
      },
      include: {
        category: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product duplicated successfully',
      data: duplicatedProduct
    });
  } catch (error) {
    console.error('Duplicate product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to duplicate product',
      error: error.message
    });
  }
};
