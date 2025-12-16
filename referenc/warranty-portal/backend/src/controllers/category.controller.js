import prisma from '../config/database.js';

// Get all categories
export const getAllCategories = async (req, res) => {
    try {
        const { status, search } = req.query;

        const where = {};

        if (status && status !== 'all') {
            where.status = status;
        }

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } }
            ];
        }

        const categories = await prisma.productCategory.findMany({
            where,
            include: {
                _count: {
                    select: {
                        products: true
                    }
                }
            },
            orderBy: { name: 'asc' }
        });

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

// Get category by ID
export const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await prisma.productCategory.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        products: true
                    }
                }
            }
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            data: category
        });
    } catch (error) {
        console.error('Get category error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch category',
            error: error.message
        });
    }
};

// Create new category
export const createCategory = async (req, res) => {
    try {
        const { name, code, description, status } = req.body;

        // Validate required fields
        if (!name || !code) {
            return res.status(400).json({
                success: false,
                message: 'Name and code are required'
            });
        }

        // Check if code already exists
        const existingCode = await prisma.productCategory.findUnique({
            where: { code }
        });

        if (existingCode) {
            return res.status(400).json({
                success: false,
                message: 'Category code already exists'
            });
        }

        // Check if name already exists
        const existingName = await prisma.productCategory.findUnique({
            where: { name }
        });

        if (existingName) {
            return res.status(400).json({
                success: false,
                message: 'Category name already exists'
            });
        }

        const category = await prisma.productCategory.create({
            data: {
                name,
                code: code.toUpperCase(),
                description,
                status: status || 'ACTIVE'
            }
        });

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            data: category
        });
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create category',
            error: error.message
        });
    }
};

// Update category
export const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, code, description, status } = req.body;

        // Check if category exists
        const existingCategory = await prisma.productCategory.findUnique({
            where: { id }
        });

        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        // Check duplicates if changing name or code
        if (code && code !== existingCategory.code) {
            const codeExists = await prisma.productCategory.findUnique({
                where: { code }
            });
            if (codeExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Category code already exists'
                });
            }
        }

        if (name && name !== existingCategory.name) {
            const nameExists = await prisma.productCategory.findUnique({
                where: { name }
            });
            if (nameExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Category name already exists'
                });
            }
        }

        const category = await prisma.productCategory.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(code && { code: code.toUpperCase() }),
                ...(description !== undefined && { description }),
                ...(status && { status })
            }
        });

        res.json({
            success: true,
            message: 'Category updated successfully',
            data: category
        });
    } catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update category',
            error: error.message
        });
    }
};

// Delete category
export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if category exists and has products
        const category = await prisma.productCategory.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        products: true
                    }
                }
            }
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        if (category._count.products > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete category. It has ${category._count.products} associated products. Please deactivate instead.`
            });
        }

        await prisma.productCategory.delete({
            where: { id }
        });

        res.json({
            success: true,
            message: 'Category deleted successfully'
        });
    } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete category',
            error: error.message
        });
    }
};

// Toggle category status
export const toggleCategoryStatus = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await prisma.productCategory.findUnique({
            where: { id }
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        const newStatus = category.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

        const updatedCategory = await prisma.productCategory.update({
            where: { id },
            data: { status: newStatus }
        });

        res.json({
            success: true,
            message: `Category ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully`,
            data: updatedCategory
        });
    } catch (error) {
        console.error('Toggle category status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to toggle category status',
            error: error.message
        });
    }
};
