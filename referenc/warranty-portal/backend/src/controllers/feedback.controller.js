import prisma from '../config/database.js';

// Get all feedbacks with filters
export const getAllFeedbacks = async (req, res) => {
  try {
    const { status, category, rating, search } = req.query;

    const where = {};

    if (status && status !== 'all') {
      where.status = status.toUpperCase();
    }

    if (category && category !== 'all') {
      where.category = category.toUpperCase().replace(/ /g, '_');
    }

    if (rating) {
      where.rating = parseInt(rating);
    }

    if (search) {
      where.OR = [
        { feedbackNumber: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { mobileNumber: { contains: search } },
        { warrantyNumber: { contains: search, mode: 'insensitive' } }
      ];
    }

    const feedbacks = await prisma.feedback.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      },
      orderBy: { submittedDate: 'desc' }
    });

    res.json({
      success: true,
      data: feedbacks,
      count: feedbacks.length
    });
  } catch (error) {
    console.error('Get feedbacks error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedbacks',
      error: error.message
    });
  }
};

// Get single feedback by ID
export const getFeedbackById = async (req, res) => {
  try {
    const { id } = req.params;

    const feedback = await prisma.feedback.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    });

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    res.json({
      success: true,
      data: feedback
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback',
      error: error.message
    });
  }
};

// Create new feedback
export const createFeedback = async (req, res) => {
  try {
    const {
      customerName,
      mobileNumber,
      email,
      rating,
      category,
      feedbackText,
      warrantyId,
      warrantyNumber,
      userId
    } = req.body;

    // Validate required fields
    if (!customerName || !mobileNumber || !rating || !category || !feedbackText || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, mobile number, rating, category, feedback text, and user ID are required'
      });
    }

    // Validate rating (1-5)
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // Generate feedback number
    const feedbackCount = await prisma.feedback.count();
    const feedbackNumber = `FB-${String(feedbackCount + 1).padStart(6, '0')}`;

    const feedback = await prisma.feedback.create({
      data: {
        feedbackNumber,
        customerName,
        mobileNumber,
        email,
        rating,
        category: category.toUpperCase().replace(/ /g, '_'),
        feedbackText,
        warrantyId,
        warrantyNumber,
        userId,
        status: 'NEW'
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      data: feedback
    });
  } catch (error) {
    console.error('Create feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create feedback',
      error: error.message
    });
  }
};

// Update feedback (mark as reviewed, add response)
export const updateFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, response, reviewedBy } = req.body;

    const existingFeedback = await prisma.feedback.findUnique({
      where: { id }
    });

    if (!existingFeedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    const updateData = {};

    if (status) {
      updateData.status = status.toUpperCase();
      if (status.toUpperCase() === 'REVIEWED' || status.toUpperCase() === 'RESOLVED') {
        updateData.reviewedDate = new Date();
        if (reviewedBy) {
          updateData.reviewedBy = reviewedBy;
        }
      }
    }

    if (response !== undefined) {
      updateData.response = response;
    }

    const feedback = await prisma.feedback.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Feedback updated successfully',
      data: feedback
    });
  } catch (error) {
    console.error('Update feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update feedback',
      error: error.message
    });
  }
};

// Delete feedback
export const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    const existingFeedback = await prisma.feedback.findUnique({
      where: { id }
    });

    if (!existingFeedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    await prisma.feedback.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Feedback deleted successfully'
    });
  } catch (error) {
    console.error('Delete feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete feedback',
      error: error.message
    });
  }
};

// Get feedback statistics
export const getFeedbackStatistics = async (req, res) => {
  try {
    // Total feedbacks
    const totalFeedbacks = await prisma.feedback.count();

    // By status
    const newFeedbacks = await prisma.feedback.count({
      where: { status: 'NEW' }
    });

    const reviewedFeedbacks = await prisma.feedback.count({
      where: { status: 'REVIEWED' }
    });

    const resolvedFeedbacks = await prisma.feedback.count({
      where: { status: 'RESOLVED' }
    });

    // Average rating
    const avgRatingResult = await prisma.feedback.aggregate({
      _avg: {
        rating: true
      }
    });

    // By category
    const byCategory = await prisma.feedback.groupBy({
      by: ['category'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      }
    });

    // By rating
    const byRating = await prisma.feedback.groupBy({
      by: ['rating'],
      _count: {
        id: true
      },
      orderBy: {
        rating: 'desc'
      }
    });

    res.json({
      success: true,
      data: {
        total: totalFeedbacks,
        byStatus: {
          new: newFeedbacks,
          reviewed: reviewedFeedbacks,
          resolved: resolvedFeedbacks
        },
        averageRating: avgRatingResult._avg.rating || 0,
        byCategory: byCategory.map(item => ({
          category: item.category,
          count: item._count.id
        })),
        byRating: byRating.map(item => ({
          rating: item.rating,
          count: item._count.id
        }))
      }
    });
  } catch (error) {
    console.error('Get feedback statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback statistics',
      error: error.message
    });
  }
};
