import prisma from '../config/database.js';

// Get all activity logs with filtering
export const getLogs = async (req, res) => {
    try {
        const { entityType, changeType, userId, startDate, endDate, search } = req.query;

        // Build filter object
        const where = {};

        if (entityType && entityType !== 'all') {
            where.entityType = entityType;
        }

        if (changeType && changeType !== 'all') {
            where.changeType = changeType;
        }

        if (userId && userId !== 'all') {
            where.userId = userId;
        }

        if (startDate && endDate) {
            where.timestamp = {
                gte: new Date(startDate),
                lte: new Date(endDate)
            };
        }

        if (search) {
            where.OR = [
                { logNumber: { contains: search, mode: 'insensitive' } },
                { entityId: { contains: search, mode: 'insensitive' } },
                { actionTaken: { contains: search, mode: 'insensitive' } },
                { predictiveInsights: { contains: search, mode: 'insensitive' } }
            ];
        }

        const logs = await prisma.activityLog.findMany({
            where,
            orderBy: {
                timestamp: 'desc'
            },
            include: {
                user: {
                    select: {
                        name: true,
                        email: true,
                        role: true
                    }
                }
            },
            take: 100 // Limit to last 100 logs for performance, pagination can be added later
        });

        // Transform logs to match frontend expectation if needed
        // The frontend expects: logID, entityID, changeType, timestamp, userID, actionTaken, predictiveInsights
        const formattedLogs = logs.map(log => ({
            logID: log.logNumber,
            entityID: log.entityId,
            changeType: log.changeType,
            timestamp: log.timestamp,
            userID: log.user.name || log.user.email, // Display name or email as User ID
            actionTaken: log.actionTaken,
            predictiveInsights: log.predictiveInsights,
            entityType: log.entityType
        }));

        res.json({
            success: true,
            data: formattedLogs
        });
    } catch (error) {
        console.error('Get logs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch activity logs',
            error: error.message
        });
    }
};
